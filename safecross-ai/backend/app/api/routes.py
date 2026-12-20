"""FastAPI route handlers for SafeCross AI."""

from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional

from fastapi import APIRouter, File, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse

from app.config import EVIDENCE_DIR, UPLOAD_DIR, YOLO_MODEL_PATH
from app.database.db import db_session
from app.schemas.models import (
    AnalysisDetailResponse,
    AnalysisResponse,
    DashboardResponse,
    DashboardSummary,
    DeleteResponse,
    HealthResponse,
    ReportResponse,
    RiskEventResponse,
)
from app.services.detector import detector_service
from app.services.video_processor import process_video_file
from app.utils.security import save_validated_upload, validate_evidence_filename

router = APIRouter(prefix="/api", tags=["SafeCross AI"])


def _row_to_analysis(row) -> AnalysisResponse:
    return AnalysisResponse(
        id=row["id"],
        original_filename=row["original_filename"],
        upload_timestamp=row["upload_timestamp"],
        processing_status=row["processing_status"],
        total_frames_processed=row["total_frames_processed"],
        total_people=row["total_people"],
        total_motorcycles=row["total_motorcycles"],
        total_bicycles=row["total_bicycles"],
        total_cars=row["total_cars"],
        total_vehicles=row["total_vehicles"],
        total_risk_events=row["total_risk_events"],
        annotated_video_path=row["annotated_video_path"],
    )


def _row_to_event(row) -> RiskEventResponse:
    return RiskEventResponse(
        id=row["id"],
        analysis_id=row["analysis_id"],
        timestamp=row["timestamp"],
        risk_level=row["risk_level"],
        involved_objects=row["involved_objects"],
        risk_description=row["risk_description"],
        confidence=row["confidence"],
        evidence_path=row["evidence_path"],
    )


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Check backend, SQLite database, and YOLO11n model status."""
    db_status = "ok"
    try:
        with db_session() as conn:
            conn.execute("SELECT 1;")
    except Exception:
        db_status = "error"

    return HealthResponse(
        status="ok" if db_status == "ok" else "degraded",
        database=db_status,
        model_loaded=detector_service.loaded,
        model_name=YOLO_MODEL_PATH,
        model_error=detector_service.error_message,
    )


@router.get("/dashboard", response_model=DashboardResponse)
def get_dashboard() -> DashboardResponse:
    """Return aggregated dashboard metrics, recent analyses, and recent risk events."""
    with db_session() as conn:
        agg = conn.execute(
            """
            SELECT
                COUNT(*) AS total_videos,
                COALESCE(SUM(total_people), 0) AS total_people,
                COALESCE(SUM(total_motorcycles), 0) AS total_motorcycles,
                COALESCE(SUM(total_bicycles), 0) AS total_bicycles,
                COALESCE(SUM(total_vehicles), 0) AS total_vehicles,
                COALESCE(SUM(total_risk_events), 0) AS total_risks
            FROM analyses
            WHERE processing_status = 'completed';
            """
        ).fetchone()

        risk_counts = conn.execute(
            """
            SELECT
                SUM(CASE WHEN risk_level = 'HIGH' THEN 1 ELSE 0 END) AS high_cnt,
                SUM(CASE WHEN risk_level = 'MEDIUM' THEN 1 ELSE 0 END) AS med_cnt,
                SUM(CASE WHEN risk_level = 'LOW' THEN 1 ELSE 0 END) AS low_cnt
            FROM risk_events;
            """
        ).fetchone()

        recent_analyses_rows = conn.execute(
            "SELECT * FROM analyses ORDER BY id DESC LIMIT 10;"
        ).fetchall()

        recent_events_rows = conn.execute(
            "SELECT * FROM risk_events ORDER BY id DESC LIMIT 15;"
        ).fetchall()

    summary = DashboardSummary(
        total_videos_analysed=agg["total_videos"] or 0,
        total_pedestrians_detected=agg["total_people"] or 0,
        total_motorcycles_detected=agg["total_motorcycles"] or 0,
        total_bicycles_detected=agg["total_bicycles"] or 0,
        total_vehicles_detected=agg["total_vehicles"] or 0,
        total_risky_interactions=agg["total_risks"] or 0,
        high_risk_events=risk_counts["high_cnt"] or 0,
        medium_risk_events=risk_counts["med_cnt"] or 0,
        low_risk_events=risk_counts["low_cnt"] or 0,
    )

    return DashboardResponse(
        summary=summary,
        recent_analyses=[_row_to_analysis(r) for r in recent_analyses_rows],
        recent_events=[_row_to_event(r) for r in recent_events_rows],
    )


@router.post("/analyze", response_model=AnalysisDetailResponse, status_code=status.HTTP_201_CREATED)
async def analyze_video(file: UploadFile = File(...)) -> AnalysisDetailResponse:
    """Upload a road video, run YOLO11n + RiskEngine, persist results, and return analysis."""
    if not detector_service.ensure_loaded():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=detector_service.error_message or "YOLO11n model could not be loaded.",
        )

    temp_video_path, safe_original_name = await save_validated_upload(file, UPLOAD_DIR)
    upload_ts = datetime.now(timezone.utc).isoformat()

    try:
        output = process_video_file(temp_video_path)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while processing the video.",
        ) from exc
    finally:
        # Always clean up temporary uploaded video
        temp_video_path.unlink(missing_ok=True)

    with db_session() as conn:
        cursor = conn.execute(
            """
            INSERT INTO analyses (
                original_filename, upload_timestamp, processing_status,
                total_frames_processed, total_people, total_motorcycles,
                total_bicycles, total_cars, total_vehicles, total_risk_events,
                annotated_video_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                safe_original_name,
                upload_ts,
                "completed",
                output.total_frames_processed,
                output.total_people,
                output.total_motorcycles,
                output.total_bicycles,
                output.total_cars,
                output.total_vehicles,
                len(output.events),
                output.annotated_video_path,
            ),
        )
        analysis_id = cursor.lastrowid

        for ev in output.events:
            conn.execute(
                """
                INSERT INTO risk_events (
                    analysis_id, timestamp, risk_level, involved_objects,
                    risk_description, confidence, evidence_path
                ) VALUES (?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    analysis_id,
                    ev.timestamp,
                    ev.risk_level,
                    ev.involved_objects,
                    ev.risk_description,
                    ev.confidence,
                    ev.evidence_path,
                ),
            )

        analysis_row = conn.execute(
            "SELECT * FROM analyses WHERE id = ?;", (analysis_id,)
        ).fetchone()
        event_rows = conn.execute(
            "SELECT * FROM risk_events WHERE analysis_id = ? ORDER BY id ASC;", (analysis_id,)
        ).fetchall()

    base = _row_to_analysis(analysis_row)
    return AnalysisDetailResponse(
        **base.model_dump(),
        events=[_row_to_event(r) for r in event_rows],
    )


@router.get("/analyses", response_model=List[AnalysisResponse])
def list_analyses() -> List[AnalysisResponse]:
    """List all video analyses ordered by most recent."""
    with db_session() as conn:
        rows = conn.execute("SELECT * FROM analyses ORDER BY id DESC;").fetchall()
    return [_row_to_analysis(r) for r in rows]


@router.get("/analyses/{analysis_id}", response_model=AnalysisDetailResponse)
def get_analysis(analysis_id: int) -> AnalysisDetailResponse:
    """Retrieve a single analysis and its associated risk events."""
    with db_session() as conn:
        row = conn.execute("SELECT * FROM analyses WHERE id = ?;", (analysis_id,)).fetchone()
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Analysis {analysis_id} not found.",
            )
        event_rows = conn.execute(
            "SELECT * FROM risk_events WHERE analysis_id = ? ORDER BY id ASC;", (analysis_id,)
        ).fetchall()

    base = _row_to_analysis(row)
    return AnalysisDetailResponse(
        **base.model_dump(),
        events=[_row_to_event(r) for r in event_rows],
    )


@router.get("/events", response_model=List[RiskEventResponse])
def list_events(
    risk_level: Optional[str] = Query(default=None),
    analysis_id: Optional[int] = Query(default=None),
) -> List[RiskEventResponse]:
    """List risk events with optional filtering by risk_level and analysis_id."""
    query = "SELECT * FROM risk_events WHERE 1=1"
    params: list = []

    if risk_level:
        normalized = risk_level.upper().strip()
        if normalized not in {"HIGH", "MEDIUM", "LOW"}:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="risk_level must be HIGH, MEDIUM, or LOW.",
            )
        query += " AND risk_level = ?"
        params.append(normalized)

    if analysis_id is not None:
        query += " AND analysis_id = ?"
        params.append(analysis_id)

    query += " ORDER BY id DESC;"

    with db_session() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()
    return [_row_to_event(r) for r in rows]


@router.get("/events/{event_id}", response_model=RiskEventResponse)
def get_event(event_id: int) -> RiskEventResponse:
    """Retrieve a single risk event by ID."""
    with db_session() as conn:
        row = conn.execute("SELECT * FROM risk_events WHERE id = ?;", (event_id,)).fetchone()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Risk event {event_id} not found.",
        )
    return _row_to_event(row)


@router.get("/reports/{analysis_id}", response_model=ReportResponse)
def get_report(analysis_id: int) -> ReportResponse:
    """Generate a structured safety intelligence report for an analysis."""
    with db_session() as conn:
        row = conn.execute("SELECT * FROM analyses WHERE id = ?;", (analysis_id,)).fetchone()
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Analysis {analysis_id} not found.",
            )
        event_rows = conn.execute(
            "SELECT * FROM risk_events WHERE analysis_id = ? ORDER BY id ASC;", (analysis_id,)
        ).fetchall()

    analysis = _row_to_analysis(row)
    events = [_row_to_event(r) for r in event_rows]
    breakdown = {
        "HIGH": sum(1 for e in events if e.risk_level == "HIGH"),
        "MEDIUM": sum(1 for e in events if e.risk_level == "MEDIUM"),
        "LOW": sum(1 for e in events if e.risk_level == "LOW"),
    }

    recommendations: List[str] = []
    if breakdown["HIGH"] > 0:
        recommendations.append(
            "High-proximity converging interactions detected: review pedestrian crossing visibility, signal timing, and speed-calming measures."
        )
    if analysis.total_motorcycles > 0 and analysis.total_people > 0:
        recommendations.append(
            "Mixed pedestrian and two-wheeler traffic observed: consider dedicated two-wheeler lane markings and raised crosswalks."
        )
    if not recommendations:
        recommendations.append(
            "No severe proximity conflicts flagged in sampled frames. Continue periodic monitoring across peak-hour footage."
        )

    return ReportResponse(
        report_title=f"SafeCross AI Safety Report — {analysis.original_filename}",
        generated_at=datetime.now(timezone.utc).isoformat(),
        disclaimer=(
            "Proof-of-concept heuristic screening report. Pixel proximity and uncalibrated TTC "
            "are approximate indicators for human review, not certified collision predictions."
        ),
        analysis=analysis,
        risk_breakdown=breakdown,
        events=events,
        safety_recommendations=recommendations,
    )


@router.delete("/analyses/{analysis_id}", response_model=DeleteResponse)
def delete_analysis(analysis_id: int) -> DeleteResponse:
    """Delete an analysis, its risk events, and associated evidence images."""
    with db_session() as conn:
        row = conn.execute(
            "SELECT id, annotated_video_path FROM analyses WHERE id = ?;", (analysis_id,)
        ).fetchone()
        if row is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Analysis {analysis_id} not found.",
            )
        annotated_vid = row["annotated_video_path"]
        evidence_rows = conn.execute(
            "SELECT evidence_path FROM risk_events WHERE analysis_id = ?;", (analysis_id,)
        ).fetchall()
        conn.execute("DELETE FROM analyses WHERE id = ?;", (analysis_id,))

    # Clean up evidence files and annotated video safely
    paths_to_clean = [r["evidence_path"] for r in evidence_rows]
    if annotated_vid:
        paths_to_clean.append(annotated_vid)
    for ev_path in paths_to_clean:
        if ev_path and ev_path.startswith("/api/evidence/"):
            fname = ev_path.split("/api/evidence/")[-1]
            try:
                safe_fname = validate_evidence_filename(fname)
                (EVIDENCE_DIR / safe_fname).unlink(missing_ok=True)
            except HTTPException:
                pass

    return DeleteResponse(
        deleted=True,
        analysis_id=analysis_id,
        message=f"Analysis {analysis_id} and associated events deleted.",
    )


@router.get("/evidence/{filename}")
def get_evidence_image(filename: str) -> FileResponse:
    """Serve an annotated evidence JPEG or WebM video safely without allowing path traversal."""
    safe_name = validate_evidence_filename(filename)
    target = (EVIDENCE_DIR / safe_name).resolve()
    if target.parent != EVIDENCE_DIR.resolve() or not target.is_file():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Evidence media not found.",
        )
    media_type = "video/webm" if safe_name.endswith(".webm") else "image/jpeg"
    return FileResponse(path=str(target), media_type=media_type)
