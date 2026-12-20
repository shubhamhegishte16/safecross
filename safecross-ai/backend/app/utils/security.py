"""Security utilities for upload validation, path safety, and text sanitization."""

import html
import os
import re
import uuid
from pathlib import Path
from typing import Tuple

from fastapi import HTTPException, UploadFile, status

from app.config import ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES, MAX_UPLOAD_SIZE_MB

SAFE_EVIDENCE_FILENAME_RE = re.compile(r"^[a-zA-Z0-9_-]+\.(jpg|webm)$")


def sanitize_display_text(value: str, max_length: int = 180) -> str:
    """Sanitize user-controlled text to prevent XSS and control character injection."""
    if not value:
        return "untitled_video.mp4"
    # Strip directory paths first
    base = os.path.basename(value.replace("\\", "/"))
    # Remove null bytes and control characters
    cleaned = re.sub(r"[\x00-\x1f\x7f]", "", base)
    # Escape HTML special characters
    escaped = html.escape(cleaned, quote=True)
    return escaped[:max_length] or "untitled_video.mp4"


def validate_upload_metadata(file: UploadFile) -> Tuple[str, str]:
    """Validate uploaded filename, extension, and MIME type."""
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No video file provided.",
        )

    sanitized_name = sanitize_display_text(file.filename)
    ext = Path(sanitized_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file extension '{ext}'. Allowed formats: MP4, AVI, MOV.",
        )

    content_type = (file.content_type or "").lower().split(";")[0].strip()
    if content_type and content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid MIME type '{content_type}'. Please upload a valid video file.",
        )

    return sanitized_name, ext


async def save_validated_upload(file: UploadFile, upload_dir: Path) -> Tuple[Path, str]:
    """Stream uploaded file to a safe UUID path while enforcing empty and size limits."""
    sanitized_name, ext = validate_upload_metadata(file)
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    dest_path = (upload_dir / safe_filename).resolve()

    if dest_path.parent != upload_dir.resolve():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload destination.",
        )

    total_bytes = 0
    chunk_size = 1024 * 1024  # 1 MB chunks
    try:
        with open(dest_path, "wb") as buffer:
            while True:
                chunk = await file.read(chunk_size)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > MAX_UPLOAD_SIZE_BYTES:
                    buffer.close()
                    dest_path.unlink(missing_ok=True)
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"File exceeds maximum allowed size of {MAX_UPLOAD_SIZE_MB} MB.",
                    )
                buffer.write(chunk)
    except HTTPException:
        raise
    except Exception as exc:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to store uploaded file safely.",
        ) from exc

    if total_bytes == 0:
        dest_path.unlink(missing_ok=True)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    return dest_path, sanitized_name


def validate_evidence_filename(filename: str) -> str:
    """Validate evidence image filename against strict allowlist to prevent path traversal."""
    if not SAFE_EVIDENCE_FILENAME_RE.match(filename):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid evidence file identifier.",
        )
    return filename
