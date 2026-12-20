"""Unit tests for the SafeCross AI heuristic RiskEngine."""

from app.services.detector import Detection
from app.services.risk_engine import RiskEngine


def _det(track_id: int, label: str, x1: float, y1: float, x2: float, y2: float, conf: float = 0.9) -> Detection:
    return Detection(
        track_id=track_id,
        class_id=0 if label == "Person" else 3,
        label=label,
        confidence=conf,
        bbox=(x1, y1, x2, y2),
        center=((x1 + x2) / 2.0, (y1 + y2) / 2.0),
        width=max(1.0, x2 - x1),
        height=max(1.0, y2 - y1),
    )


def test_risk_engine_flags_converging_vru_and_motorcycle():
    engine = RiskEngine(frame_width=640, frame_height=360)

    # Frame 1 at t=0.0s: Person and Motorcycle approaching
    d1_f1 = _det(1, "Person", 280, 150, 310, 230)
    d2_f1 = _det(2, "Motorcycle", 340, 160, 410, 230)
    events_f1 = engine.evaluate_frame([d1_f1, d2_f1], 0.0)
    assert events_f1 == []  # Temporal smoothing requires persistence

    # Frame 2 at t=0.2s: Very close & converging
    d1_f2 = _det(1, "Person", 295, 150, 325, 230)
    d2_f2 = _det(2, "Motorcycle", 326, 160, 396, 230)
    events_f2 = engine.evaluate_frame([d1_f2, d2_f2], 0.2)

    assert len(events_f2) == 1
    ev = events_f2[0]
    assert ev.risk_level in {"HIGH", "MEDIUM"}
    assert "Person" in ev.involved_objects
    assert "Motorcycle" in ev.involved_objects
    assert "Heuristic" in ev.risk_description or "proximity" in ev.risk_description.lower()


def test_risk_engine_ignores_distant_objects():
    engine = RiskEngine(frame_width=640, frame_height=360)

    for idx in range(4):
        t = idx * 0.2
        p = _det(10, "Person", 20, 150, 50, 230)
        c = _det(20, "Car", 500, 150, 610, 240)
        events = engine.evaluate_frame([p, c], t)
        assert events == []
