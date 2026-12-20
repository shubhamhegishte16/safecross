"""YOLO11n object detection and ByteTrack tracking service."""

from dataclasses import dataclass
from typing import Dict, List, Optional, Tuple
import threading

import numpy as np

from app.config import YOLO_MODEL_PATH

# COCO class IDs required by SafeCross AI
COCO_CLASS_MAP: Dict[int, str] = {
    0: "Person",
    1: "Bicycle",
    2: "Car",
    3: "Motorcycle",
    5: "Bus",
    7: "Truck",
}
TARGET_CLASS_IDS = list(COCO_CLASS_MAP.keys())


@dataclass
class Detection:
    """Single detected road user in a frame."""

    track_id: Optional[int]
    class_id: int
    label: str
    confidence: float
    bbox: Tuple[float, float, float, float]  # (x1, y1, x2, y2)
    center: Tuple[float, float]
    width: float
    height: float


class YOLODetector:
    """Wrapper around Ultralytics YOLO11n with CPU inference and graceful error handling."""

    def __init__(self, model_path: str = YOLO_MODEL_PATH) -> None:
        self.model_path = model_path
        self.model = None
        self.loaded = False
        self.error_message: Optional[str] = None
        self._lock = threading.Lock()
        self._load_model()

    def _load_model(self) -> None:
        """Load YOLO11n pretrained weights on CPU."""
        try:
            from ultralytics import YOLO

            self.model = YOLO(self.model_path)
            # Perform a lightweight warmup/check on CPU
            dummy = np.zeros((64, 64, 3), dtype=np.uint8)
            self.model.predict(dummy, device="cpu", verbose=False)
            self.loaded = True
            self.error_message = None
        except Exception as exc:
            self.model = None
            self.loaded = False
            self.error_message = f"Failed to load YOLO11n model: {exc}"

    def ensure_loaded(self) -> bool:
        """Retry loading if model was not loaded previously."""
        if self.loaded and self.model is not None:
            return True
        with self._lock:
            if not self.loaded:
                self._load_model()
        return self.loaded

    def reset_tracker(self) -> None:
        """Reset Ultralytics predictor/tracker state between videos."""
        with self._lock:
            if self.model is not None:
                self.model.predictor = None

    def detect_frame(
        self, frame: np.ndarray, conf_threshold: float = 0.30, use_tracking: bool = True
    ) -> List[Detection]:
        """Run YOLO11n detection (and ByteTrack tracking when enabled) on a single frame."""
        if not self.ensure_loaded() or self.model is None:
            raise RuntimeError(self.error_message or "YOLO11n model is not available.")

        with self._lock:
            try:
                if use_tracking:
                    results = self.model.track(
                        frame,
                        persist=True,
                        tracker="bytetrack.yaml",
                        classes=TARGET_CLASS_IDS,
                        conf=conf_threshold,
                        device="cpu",
                        verbose=False,
                    )
                else:
                    results = self.model.predict(
                        frame,
                        classes=TARGET_CLASS_IDS,
                        conf=conf_threshold,
                        device="cpu",
                        verbose=False,
                    )
            except Exception:
                # Fallback to stateless predict if ByteTrack fails on an edge-case frame
                results = self.model.predict(
                    frame,
                    classes=TARGET_CLASS_IDS,
                    conf=conf_threshold,
                    device="cpu",
                    verbose=False,
                )

        detections: List[Detection] = []
        if not results:
            return detections

        result = results[0]
        boxes = getattr(result, "boxes", None)
        if boxes is None or len(boxes) == 0:
            return detections

        xyxy_list = boxes.xyxy.cpu().numpy()
        cls_list = boxes.cls.cpu().numpy()
        conf_list = boxes.conf.cpu().numpy()
        id_list = boxes.id.cpu().numpy() if boxes.id is not None else [None] * len(xyxy_list)

        for xyxy, cls_id_raw, conf_raw, track_raw in zip(xyxy_list, cls_list, conf_list, id_list):
            cls_id = int(cls_id_raw)
            label = COCO_CLASS_MAP.get(cls_id)
            if not label:
                continue
            x1, y1, x2, y2 = float(xyxy[0]), float(xyxy[1]), float(xyxy[2]), float(xyxy[3])
            w = max(1.0, x2 - x1)
            h = max(1.0, y2 - y1)
            cx = (x1 + x2) / 2.0
            cy = (y1 + y2) / 2.0
            track_id = int(track_raw) if track_raw is not None else None
            detections.append(
                Detection(
                    track_id=track_id,
                    class_id=cls_id,
                    label=label,
                    confidence=float(conf_raw),
                    bbox=(x1, y1, x2, y2),
                    center=(cx, cy),
                    width=w,
                    height=h,
                )
            )

        return detections


detector_service = YOLODetector()
