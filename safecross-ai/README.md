# SafeCross AI

**Tagline:** See the Risk. Prevent the Accident.  
**Category:** AI-Powered Road Safety Intelligence System  
**Hackathon:** Road Safety Innovation Challenge and Hackathon 2027 — IIT Madras  
**Theme:** Protecting Two-Wheeler Riders and Pedestrians  

> **Disclaimer:** SafeCross AI is an experimental proof-of-concept road safety monitoring tool. It is **not** a certified accident prediction or collision prevention system.

---

## 1. Project Overview

SafeCross AI is a full-stack computer vision platform that analyses recorded road and intersection footage locally to detect vulnerable road users (pedestrians, bicyclists, motorcyclists) and motor vehicles (cars, buses, trucks), evaluate heuristic proximity and movement-conflict indicators, and surface actionable safety insights.

## 2. Problem Statement

Pedestrians and two-wheeler riders are among the most vulnerable road users in India. Busy intersections, unsafe crossings, unpredictable vehicle movements, and mixed-traffic conditions create high-risk near-miss interactions that conventional traffic-counting systems fail to capture.

## 3. Proposed Solution

SafeCross AI processes uploaded road footage locally using **Ultralytics YOLO11n** and **OpenCV**, tracks road users across sampled frames, computes explainable heuristic risk scores (`LOW`, `MEDIUM`, `HIGH`), saves annotated evidence frames, and persists all analyses and events in **SQLite** for interactive exploration.

## 4. Features

- **100% Local AI Inference:** Runs on CPU using pretrained YOLO11n COCO weights—no paid cloud APIs required.
- **Vulnerable Road User Focus:** Detects `Person`, `Bicycle`, `Motorcycle`, `Car`, `Bus`, and `Truck`.
- **Explainable Heuristic Risk Engine:** Evaluates normalized bounding-box proximity, closing velocity, approximate uncalibrated Time-to-Collision (TTC), and temporal persistence with cooldown smoothing.
- **Annotated Evidence Frames:** Automatically saves JPEG snapshots with bounding boxes, track IDs, confidence scores, and risk banners.
- **Multilingual UI:** Full interface translation in **English**, **Hindi (हिन्दी)**, and **Tamil (தமிழ்)** persisted in `localStorage`.
- **Warm Cream Design System:** Responsive desktop, tablet, and mobile layouts built with React, Vite, Tailwind CSS, and Recharts.
- **Security Hardened:** Strict extension/MIME/size/header validation, UUID upload filenames, XSS sanitization, parameterized SQLite queries, path-traversal protection, and restricted CORS.

## 5. Architecture

```text
React + Vite + Tailwind (Frontend :5173)
        │  REST / JSON / Multipart Upload
        ▼
FastAPI + Uvicorn (Backend :8000)
  ├── Security & Upload Validator
  ├── OpenCV Frame Sampler (CPU-optimized)
  ├── Ultralytics YOLO11n + ByteTrack
  ├── Heuristic Risk Assessment Engine
  └── SQLite (safecross.db) + Evidence JPEGs
```

## 6. Technology Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Lucide React, Recharts
- **Backend:** Python, FastAPI, Uvicorn, Pydantic, OpenCV
- **AI / CV:** Ultralytics YOLO11n (pretrained COCO weights), ByteTrack
- **Database:** SQLite (`sqlite3`)

## 7. Installation Instructions (Windows PowerShell)

### Backend Setup

```powershell
cd safecross-ai\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Frontend Setup

```powershell
cd safecross-ai\frontend
npm install
```

## 8. Frontend Startup Command (Windows PowerShell)

```powershell
cd safecross-ai\frontend
npm run dev
```

Frontend runs at: `http://127.0.0.1:5173`

## 9. Backend Startup Command (Windows PowerShell)

```powershell
cd safecross-ai\backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

Backend API runs at: `http://127.0.0.1:8000` (OpenAPI docs at `http://127.0.0.1:8000/docs`).

## 10. Database Explanation

SQLite (`safecross.db`) is automatically initialized on backend startup using Python's built-in `sqlite3` module with `PRAGMA foreign_keys = ON`.

- **`analyses`**: Stores `id`, `original_filename`, `upload_timestamp`, `processing_status`, `total_frames_processed`, `total_people`, `total_motorcycles`, `total_bicycles`, `total_cars`, `total_vehicles`, `total_risk_events`.
- **`risk_events`**: Stores `id`, `analysis_id` (foreign key with `ON DELETE CASCADE`), `timestamp`, `risk_level`, `involved_objects`, `risk_description`, `confidence`, `evidence_path`.

## 11. YOLO Model Configuration

- Uses `YOLO("yolo11n.pt")` on CPU (`device="cpu"`).
- Ultralytics downloads `yolo11n.pt` automatically on first load if absent.
- Weights are excluded from git via `.gitignore`.
- **Licensing:** Ultralytics YOLO11 is licensed under AGPL-3.0 for open-source use (commercial licensing available separately from Ultralytics).

## 12. API Documentation

- `GET /api/health` — Backend, SQLite, and YOLO11n status
- `GET /api/dashboard` — Aggregated KPIs, recent analyses, recent events
- `POST /api/analyze` — Multipart video upload (`.mp4`, `.avi`, `.mov`, max 100 MB)
- `GET /api/analyses` — List all analyses
- `GET /api/analyses/{analysis_id}` — Single analysis with risk events
- `GET /api/events` — Filterable risk events (`?risk_level=HIGH&analysis_id=1`)
- `GET /api/events/{event_id}` — Single risk event
- `GET /api/reports/{analysis_id}` — Structured JSON safety report
- `DELETE /api/analyses/{analysis_id}` — Delete analysis, events, and evidence files
- `GET /api/evidence/{filename}` — Serve annotated evidence JPEG safely

## 13. Sample Usage

1. Start the backend and frontend servers.
2. Open `http://127.0.0.1:5173`.
3. Click **Start Analysing** or navigate to **Video Analysis**.
4. Upload an `.mp4`, `.avi`, or `.mov` road clip and click **Start Analysis**.
5. Inspect detected road users, flagged risk events, evidence frames, and download the JSON report.

## 14. Risk Assessment Methodology

- **LOW:** Sustained nearby presence without strong convergence.
- **MEDIUM:** Potentially unsafe proximity or converging movement interaction.
- **HIGH:** Very close bounding-box proximity combined with converging motion / low approximate TTC, flagged for human review.
- **Temporal Smoothing:** Requires persistence across multiple sampled frames and applies a 2.5-second cooldown per interacting pair to reduce duplicate alerts.

## 15. Testing Instructions

### Backend & Security Tests (Windows PowerShell)

```powershell
cd safecross-ai\backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Tests & Build (Windows PowerShell)

```powershell
cd safecross-ai\frontend
npm test
npm run build
```

## 16. Security Considerations

- Strict extension (`.mp4`, `.avi`, `.mov`), MIME type, empty-file, and 100 MB size validation.
- UUID-generated temporary upload filenames with automatic cleanup after processing.
- HTML-escaped display filenames to prevent stored/reflected XSS.
- Parameterized SQL queries across all endpoints.
- Strict regex allowlist on `/api/evidence/{filename}` to block path traversal.
- Restricted CORS origins and sanitized error responses (no internal stack traces or OS paths).

## 17. Known Limitations

- 2D pixel distance is not physical distance; perspective distortion affects measurements.
- Approximate TTC without camera homography calibration is a rough screening heuristic only.
- False positives may occur when foreground/background objects visually overlap.
- False negatives may occur in low light, heavy occlusion, or due to CPU frame skipping.

## 18. Future Scope

- Camera homography calibration for real-world metric distances and speeds.
- Low-light / night-time enhancement and edge-device (Jetson/Raspberry Pi) deployment.
- Multi-camera intersection stitching and municipal traffic dashboard integration.

## 19. Credits and Licensing

Built for the **Road Safety Innovation Challenge and Hackathon 2027 — IIT Madras**.  
Powered by Ultralytics YOLO11n, FastAPI, OpenCV, React, and Tailwind CSS.
