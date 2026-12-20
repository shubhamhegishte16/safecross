"""Automated API, persistence, integration, and security tests for SafeCross AI."""

import io
from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def _create_valid_mp4(path: Path, frames: int = 12) -> Path:
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    writer = cv2.VideoWriter(str(path), fourcc, 10.0, (320, 240))
    for i in range(frames):
        frame = np.full((240, 320, 3), 235, dtype=np.uint8)
        cv2.rectangle(frame, (20 + i * 10, 100), (80 + i * 10, 180), (60, 90, 60), -1)
        writer.write(frame)
    writer.release()
    return path


def test_health_and_database_init(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["model_loaded"] is True


def test_dashboard_endpoint(client: TestClient):
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    body = res.json()
    assert "summary" in body
    assert "recent_analyses" in body
    assert "recent_events" in body


def test_reject_invalid_extension(client: TestClient):
    res = client.post(
        "/api/analyze",
        files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
    )
    assert res.status_code == 400
    assert "Unsupported file extension" in res.json()["detail"]


def test_reject_invalid_mime_type(client: TestClient):
    res = client.post(
        "/api/analyze",
        files={"file": ("fake.mp4", b"plain text", "text/plain")},
    )
    assert res.status_code == 400
    assert "Invalid MIME type" in res.json()["detail"]


def test_reject_empty_file(client: TestClient):
    res = client.post(
        "/api/analyze",
        files={"file": ("empty.mp4", b"", "video/mp4")},
    )
    assert res.status_code == 400
    assert "empty" in res.json()["detail"].lower()


def test_reject_malformed_video(client: TestClient):
    res = client.post(
        "/api/analyze",
        files={"file": ("corrupt.mp4", b"not-a-real-mp4-stream-123456", "video/mp4")},
    )
    assert res.status_code == 400


def test_reject_missing_file_field(client: TestClient):
    res = client.post("/api/analyze")
    assert res.status_code == 422


def test_security_sql_injection_and_missing_records(client: TestClient):
    sqli = client.get("/api/events?risk_level=HIGH' OR '1'='1")
    assert sqli.status_code == 400

    sqli_id = client.get("/api/analyses/1 OR 1=1")
    assert sqli_id.status_code == 422

    assert client.get("/api/analyses/999999").status_code == 404
    assert client.get("/api/events/999999").status_code == 404
    assert client.get("/api/reports/999999").status_code == 404
    assert client.delete("/api/analyses/999999").status_code == 404


def test_security_evidence_path_traversal(client: TestClient):
    res = client.get("/api/evidence/..%2F..%2Fconfig.py")
    assert res.status_code in {400, 404}
    res2 = client.get("/api/evidence/evil.txt")
    assert res2.status_code == 400


def test_security_cors_policy(client: TestClient):
    ok = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.options(
        "/api/health",
        headers={
            "Origin": "http://evil.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert blocked.headers.get("access-control-allow-origin") != "http://evil.example.com"


def test_real_video_upload_xss_filename_persistence_and_delete(client: TestClient, tmp_path: Path):
    vid = _create_valid_mp4(tmp_path / "test_clip.mp4")
    with open(vid, "rb") as f:
        res = client.post(
            "/api/analyze",
            files={"file": ("../../<script>alert(1)</script>.mp4", f, "video/mp4")},
        )
    assert res.status_code == 201
    data = res.json()
    analysis_id = data["id"]

    # Filename must be sanitized (no path traversal, no raw <script>)
    assert ".." not in data["original_filename"]
    assert "<script>" not in data["original_filename"]
    assert data["processing_status"] == "completed"
    assert data["total_frames_processed"] >= 1
    assert data["annotated_video_path"] is not None

    # Verify annotated WebM video is served cleanly
    vid_res = client.get(data["annotated_video_path"])
    assert vid_res.status_code == 200
    assert vid_res.headers["content-type"].startswith("video/webm")

    # Verify persistence via GET
    fetched = client.get(f"/api/analyses/{analysis_id}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == analysis_id

    # Verify report generation
    report = client.get(f"/api/reports/{analysis_id}")
    assert report.status_code == 200
    assert "disclaimer" in report.json()

    # Clean up
    deleted = client.delete(f"/api/analyses/{analysis_id}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True
    assert client.get(f"/api/analyses/{analysis_id}").status_code == 404
