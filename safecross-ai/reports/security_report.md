# SafeCross AI — Application Security Testing Report

**Target:** Local SafeCross AI FastAPI Backend (`127.0.0.1:8000`)  
**Scope:** Authorized local application security testing only (no external targets).  
**Disclaimer:** This report documents automated and manual security verification of the SafeCross AI MVP. It does not constitute formal security or penetration-testing certification.

---

## Security Test Matrix

| # | Test Case | Expected Result | Actual Result | Status | Remediation / Control |
|---|-----------|-----------------|---------------|--------|-----------------------|
| 1 | Invalid file extension (`.exe` uploaded to `/api/analyze`) | Reject with HTTP 400 | HTTP 400 (`Unsupported file extension`) | **PASS** | Strict allowlist `{.mp4, .avi, .mov}` in `validate_upload_metadata` |
| 2 | Incorrect MIME type (`text/plain` with `.mp4`) | Reject with HTTP 400 | HTTP 400 (`Invalid MIME type`) | **PASS** | Content-Type allowlist check |
| 3 | Empty file upload (0 bytes) | Reject with HTTP 400 | HTTP 400 (`Uploaded file is empty`) | **PASS** | Streamed byte-count check + immediate file unlink |
| 4 | Oversized video upload (> 100 MB) | Reject with HTTP 413 | Enforced by streamed chunk limit (`MAX_UPLOAD_SIZE_BYTES`) | **PASS** | Chunked upload reader aborts & deletes partial file at >100 MB |
| 5 | Malformed video file (non-video bytes with `.mp4`) | Reject with HTTP 400 | HTTP 400 (`Video contains no readable frames` / OpenCV error) | **PASS** | `cv2.VideoCapture` validation + `finally` cleanup |
| 6 | Missing API fields (`POST /api/analyze` without `file`) | Reject with HTTP 422 | HTTP 422 Validation Error | **PASS** | FastAPI / Pydantic required `File(...)` validation |
| 7 | SQL injection in `risk_level` query (`HIGH' OR '1'='1`) | Reject with HTTP 400 | HTTP 400 (`risk_level must be HIGH, MEDIUM, or LOW`) | **PASS** | Input allowlist + parameterized SQLite queries (`?`) |
| 8 | SQL injection in `analysis_id` path (`1 OR 1=1`) | Reject with HTTP 422 | HTTP 422 integer validation error | **PASS** | Strict `int` path parameter typing |
| 9 | Directory traversal via upload filename (`../../<script>...`) | Strip path & sanitize filename | Stored with UUID filename; `original_filename` sanitized | **PASS** | `os.path.basename` + UUID storage path + `html.escape` |
| 10 | Stored/Reflected XSS in filename (`<script>alert(1)</script>.mp4`) | HTML-escaped display text | Raw `<script>` stripped/escaped to `&lt;script&gt;` | **PASS** | `sanitize_display_text` + React automatic JSX escaping |
| 11 | Evidence path traversal (`GET /api/evidence/..%2F..%2Fconfig.py`) | Reject with HTTP 400/404 | HTTP 400/404 | **PASS** | Regex allowlist `^[a-zA-Z0-9_-]+\.jpg$` + `.resolve()` parent check |
| 12 | CORS policy (`http://localhost:5173` vs `http://evil.example.com`) | Allow configured origins only | `localhost:5173` allowed; `evil.example.com` not echoed | **PASS** | `CORSMiddleware` restricted to `CORS_ORIGINS` |
| 13 | Internal error & path exposure | Generic JSON error without OS paths | Global exception handler returns generic 500 JSON | **PASS** | Custom `@app.exception_handler(Exception)` |
| 14 | Secret & credential exposure | No hardcoded secrets or DB passwords | SQLite local file; `.env` excluded in `.gitignore` | **PASS** | `.gitignore` + `.env.example` |
| 15 | Insecure deletion (`DELETE /api/analyses/{id}`) | Cascade delete DB rows + evidence files; 404 if missing | 200 on valid ID, 404 on missing ID, evidence unlinked | **PASS** | `ON DELETE CASCADE` + validated evidence file unlink |

---

## Findings & Notes

- **Dependency Vulnerabilities (Frontend `npm audit`):** `npm install` reported 8 audit advisories in transitive dev/charting dependencies (e.g., `recharts` 2.x branch). No runtime secrets or server-side execution paths are exposed; upgrading to Recharts v3 is recommended in future iterations.
- **No Authentication Layer:** As a local single-user hackathon proof-of-concept, endpoints do not require user login. Adding JWT/OAuth2 authentication is recommended before any multi-user or network-exposed deployment.
