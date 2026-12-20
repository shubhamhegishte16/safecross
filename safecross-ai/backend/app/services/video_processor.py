"""Video processing pipeline using OpenCV, YOLO11n, and RiskEngine."""

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Set
import uuid

import cv2
import numpy as np

from app.config import EVIDENCE_DIR, FRAME_SKIP, RESIZE_WIDTH
from app.services.detector import Detection, detector_service
from app.services.risk_engine import RiskEngine, format_timestamp


@dataclass
class RecordedRiskEvent:
    timestamp: str
    risk_level: str
    involved_objects: str
    risk_description: str
    confidence: float
    evidence_path: str


@dataclass
class VideoAnalysisOutput:
    total_frames_processed: int
    total_people: int
    total_motorcycles: int
    total_bicycles: int
    total_cars: int
    total_vehicles: int
    events: List[RecordedRiskEvent]
    annotated_video_path: Optional[str] = None


def _draw_evidence_frame(
    frame: np.ndarray,
    detections: List[Detection],
    risk_level: str,
    involved_objects: str,
    timestamp_str: str,
) -> np.ndarray:
    """Draw bounding boxes, labels, confidence scores, and risk banner on an evidence frame."""
    annotated = frame.copy()

    color_map = {
        "Person": (70, 130, 84),       # Greenish in BGR
        "Bicycle": (99, 131, 84),
        "Motorcycle": (54, 155, 214),  # Amber
        "Car": (125, 146, 120),
        "Bus": (82, 91, 199),
        "Truck": (82, 91, 199),
    }

    for det in detections:
        x1, y1, x2, y2 = [int(v) for v in det.bbox]
        color = color_map.get(det.label, (70, 92, 49))
        cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)
        tag = f"{det.label}"
        if det.track_id is not None:
            tag += f" #{det.track_id}"
        tag += f" {det.confidence:.2f}"
        cv2.putText(
            annotated,
            tag,
            (x1, max(18, y1 - 6)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.48,
            color,
            2,
            cv2.LINE_AA,
        )

    banner_color = (82, 91, 199) if risk_level == "HIGH" else (54, 155, 214)
    if risk_level == "LOW":
        banner_color = (99, 131, 84)

    cv2.rectangle(annotated, (0, 0), (annotated.shape[1], 34), banner_color, -1)
    banner_text = f"SafeCross AI | {risk_level} RISK | {involved_objects} | {timestamp_str}"
    cv2.putText(
        annotated,
        banner_text,
        (10, 23),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        (255, 255, 255),
        2,
        cv2.LINE_AA,
    )
    return annotated


def process_video_file(video_path: Path) -> VideoAnalysisOutput:
    """Process an uploaded video with OpenCV + YOLO11n + RiskEngine."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise ValueError("Unable to open video file. The file may be corrupted or unsupported.")

    try:
        fps = cap.get(cv2.CAP_PROP_FPS)
        if not fps or fps <= 0 or fps > 120:
            fps = 25.0

        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        # Adapt frame_skip so very long videos remain fast on CPU (cap ~150 sampled frames)
        effective_skip = max(1, FRAME_SKIP)
        if total_frames > 0 and (total_frames / effective_skip) > 150:
            effective_skip = max(effective_skip, total_frames // 150)

        detector_service.reset_tracker()
        risk_engine = None
        video_writer = None
        video_filename = f"an_{uuid.uuid4().hex[:12]}.webm"
        video_file = EVIDENCE_DIR / video_filename
        annotated_video_api_path: Optional[str] = None
        out_fps = max(2.0, min(30.0, fps / effective_skip))

        frames_processed = 0
        frame_idx = 0

        # Track unique IDs per class; fallback to max single-frame count if tracker IDs are absent
        unique_ids: Dict[str, Set[int]] = {
            "Person": set(),
            "Motorcycle": set(),
            "Bicycle": set(),
            "Car": set(),
            "Bus": set(),
            "Truck": set(),
        }
        max_untracked: Dict[str, int] = {k: 0 for k in unique_ids}
        recorded_events: List[RecordedRiskEvent] = []

        while True:
            ret, frame = cap.read()
            if not ret:
                break

            if frame_idx % effective_skip != 0:
                frame_idx += 1
                continue

            h, w = frame.shape[:2]
            if w <= 0 or h <= 0:
                frame_idx += 1
                continue

            if w > RESIZE_WIDTH:
                scale = RESIZE_WIDTH / float(w)
                new_h = max(1, int(h * scale))
                frame = cv2.resize(frame, (RESIZE_WIDTH, new_h), interpolation=cv2.INTER_AREA)
                h, w = frame.shape[:2]

            if risk_engine is None:
                risk_engine = RiskEngine(frame_width=w, frame_height=h)
                video_writer = cv2.VideoWriter(
                    str(video_file),
                    cv2.VideoWriter_fourcc(*"VP80"),
                    out_fps,
                    (w, h),
                )
                if video_writer.isOpened():
                    annotated_video_api_path = f"/api/evidence/{video_filename}"
                else:
                    video_writer.release()
                    video_writer = None

            current_time_sec = frame_idx / fps
            detections = detector_service.detect_frame(frame, conf_threshold=0.30, use_tracking=True)
            frames_processed += 1

            frame_counts: Dict[str, int] = {k: 0 for k in unique_ids}
            for det in detections:
                frame_counts[det.label] = frame_counts.get(det.label, 0) + 1
                if det.track_id is not None:
                    unique_ids[det.label].add(det.track_id)

            for k, cnt in frame_counts.items():
                if cnt > max_untracked[k]:
                    max_untracked[k] = cnt

            frame_events = risk_engine.evaluate_frame(detections, current_time_sec)
            frame_risk_level = "LOW"
            frame_involved = "Monitoring"
            if frame_events:
                # Pick highest severity on this frame for the live video banner
                priority = {"HIGH": 3, "MEDIUM": 2, "LOW": 1}
                top_ev = max(frame_events, key=lambda e: priority.get(e.risk_level, 0))
                frame_risk_level = top_ev.risk_level
                frame_involved = top_ev.involved_objects

            annotated_frame = _draw_evidence_frame(
                frame,
                detections,
                frame_risk_level,
                frame_involved,
                format_timestamp(current_time_sec),
            )
            if video_writer is not None:
                video_writer.write(annotated_frame)

            for ev in frame_events:
                evidence_filename = f"ev_{uuid.uuid4().hex[:12]}.jpg"
                evidence_file = EVIDENCE_DIR / evidence_filename
                cv2.imwrite(str(evidence_file), annotated_frame, [cv2.IMWRITE_JPEG_QUALITY, 85])
                recorded_events.append(
                    RecordedRiskEvent(
                        timestamp=ev.timestamp_str,
                        risk_level=ev.risk_level,
                        involved_objects=ev.involved_objects,
                        risk_description=ev.risk_description,
                        confidence=ev.confidence,
                        evidence_path=f"/api/evidence/{evidence_filename}",
                    )
                )

            frame_idx += 1

        if frames_processed == 0:
            raise ValueError("Video contains no readable frames.")

        def _final_count(label: str) -> int:
            return len(unique_ids[label]) if unique_ids[label] else max_untracked[label]

        total_people = _final_count("Person")
        total_motorcycles = _final_count("Motorcycle")
        total_bicycles = _final_count("Bicycle")
        total_cars = _final_count("Car")
        total_buses = _final_count("Bus")
        total_trucks = _final_count("Truck")
        total_vehicles = total_motorcycles + total_cars + total_buses + total_trucks

        return VideoAnalysisOutput(
            total_frames_processed=frames_processed,
            total_people=total_people,
            total_motorcycles=total_motorcycles,
            total_bicycles=total_bicycles,
            total_cars=total_cars,
            total_vehicles=total_vehicles,
            events=recorded_events,
            annotated_video_path=annotated_video_api_path,
        )
    finally:
        if video_writer is not None:
            video_writer.release()
        cap.release()
