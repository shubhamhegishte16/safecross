"""Pydantic schemas for SafeCross AI API responses."""

from typing import List, Optional
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: str
    database: str
    model_loaded: bool
    model_name: str
    model_error: Optional[str] = None


class RiskEventResponse(BaseModel):
    id: int
    analysis_id: int
    timestamp: str
    risk_level: str
    involved_objects: str
    risk_description: str
    confidence: float
    evidence_path: Optional[str] = None


class AnalysisResponse(BaseModel):
    id: int
    original_filename: str
    upload_timestamp: str
    processing_status: str
    total_frames_processed: int
    total_people: int
    total_motorcycles: int
    total_bicycles: int
    total_cars: int
    total_vehicles: int
    total_risk_events: int
    annotated_video_path: Optional[str] = None


class AnalysisDetailResponse(AnalysisResponse):
    events: List[RiskEventResponse] = Field(default_factory=list)


class DashboardSummary(BaseModel):
    total_videos_analysed: int
    total_pedestrians_detected: int
    total_motorcycles_detected: int
    total_bicycles_detected: int
    total_vehicles_detected: int
    total_risky_interactions: int
    high_risk_events: int
    medium_risk_events: int
    low_risk_events: int


class DashboardResponse(BaseModel):
    summary: DashboardSummary
    recent_analyses: List[AnalysisResponse]
    recent_events: List[RiskEventResponse]


class ReportResponse(BaseModel):
    report_title: str
    generated_at: str
    disclaimer: str
    analysis: AnalysisResponse
    risk_breakdown: dict
    events: List[RiskEventResponse]
    safety_recommendations: List[str]


class DeleteResponse(BaseModel):
    deleted: bool
    analysis_id: int
    message: str
