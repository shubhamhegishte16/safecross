"""FastAPI application entry point for SafeCross AI."""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import router as api_router
from app.config import CORS_ORIGINS
from app.database.db import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite database on startup."""
    init_db()
    yield


app = FastAPI(
    title="SafeCross AI API",
    description="AI-Powered Road Safety Intelligence System (Proof of Concept)",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_request: Request, _exc: Exception) -> JSONResponse:
    """Return safe generic error messages without leaking internal server paths."""
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred."},
    )


app.include_router(api_router)
