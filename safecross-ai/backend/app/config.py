"""Application configuration for SafeCross AI backend."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = Path(os.getenv("SAFECROSS_DB_PATH", str(BASE_DIR / "safecross.db")))
UPLOAD_DIR = BASE_DIR / "uploads"
EVIDENCE_DIR = BASE_DIR / "evidence"

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)

CORS_ORIGINS_RAW = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
)
CORS_ORIGINS = [origin.strip() for origin in CORS_ORIGINS_RAW.split(",") if origin.strip()]

MAX_UPLOAD_SIZE_MB = int(os.getenv("MAX_UPLOAD_SIZE_MB", "100"))
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024

ALLOWED_EXTENSIONS = {".mp4", ".avi", ".mov"}
ALLOWED_MIME_TYPES = {
    "video/mp4",
    "video/x-msvideo",
    "video/avi",
    "video/quicktime",
    "application/octet-stream",  # Some browsers/clients send this for .avi/.mov
}

YOLO_MODEL_PATH = os.getenv("YOLO_MODEL_PATH", "yolo11n.pt")
FRAME_SKIP = int(os.getenv("FRAME_SKIP", "5"))
RESIZE_WIDTH = int(os.getenv("RESIZE_WIDTH", "640"))
