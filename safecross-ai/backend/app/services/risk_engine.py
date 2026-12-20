"""Explainable heuristic-based road safety risk assessment engine.

IMPORTANT METHODOLOGY NOTES:
- Pixel distance in 2D video frames is NOT actual physical distance.
- Perspective distortion affects apparent proximity and speed.
- Approximate Time-to-Collision (TTC) without camera calibration is an estimate only.
- Proximity between a pedestrian/two-wheeler and a vehicle does not automatically mean collision.
- Heuristic risk levels (LOW, MEDIUM, HIGH) are screening indicators for human review,
  not validated accident probabilities.
"""

from dataclasses import dataclass
import math
from typing import Dict, List, Optional, Tuple

from app.services.detector import Detection

VULNERABLE_USERS = {"Person", "Bicycle", "Motorcycle"}
MOTOR_VEHICLES = {"Motorcycle", "Car", "Bus", "Truck"}


@dataclass
class TrackState:
    """Stores previous position and velocity for a tracked object."""

    last_center: Tuple[float, float]
    last_time_sec: float
    velocity: Tuple[float, float] = (0.0, 0.0)  # pixels per second


@dataclass
class RiskAssessmentResult:
    """Represents a detected interaction event."""

    timestamp_sec: float
    timestamp_str: str
    risk_level: str  # HIGH, MEDIUM, LOW
    involved_objects: str
    risk_description: str
    confidence: float
    pair_bboxes: Tuple[Tuple[float, float, float, float], Tuple[float, float, float, float]]


def format_timestamp(seconds: float) -> str:
    """Format seconds as MM:SS.d."""
    mins = int(seconds // 60)
    secs = seconds % 60
    return f"{mins:02d}:{secs:04.1f}"


def _bbox_edge_distance(
    b1: Tuple[float, float, float, float], b2: Tuple[float, float, float, float]
) -> float:
    """Compute minimum Euclidean distance between two axis-aligned bounding boxes (0 if overlapping)."""
    x1_a, y1_a, x2_a, y2_a = b1
    x1_b, y1_b, x2_b, y2_b = b2

    dx = max(0.0, max(x1_a - x2_b, x1_b - x2_a))
    dy = max(0.0, max(y1_a - y2_b, y1_b - y2_a))
    return math.hypot(dx, dy)


class RiskEngine:
    """Evaluates frame-by-frame interactions with temporal smoothing and cooldown."""

    def __init__(self, frame_width: int, frame_height: int) -> None:
        self.frame_width = max(1, frame_width)
        self.frame_height = max(1, frame_height)
        self.frame_diag = math.hypot(self.frame_width, self.frame_height)
        self.tracks: Dict[int, TrackState] = {}
        self.pair_persistence: Dict[Tuple[int, int], int] = {}
        self.last_alert_time: Dict[str, float] = {}

    def update_tracks(self, detections: List[Detection], current_time_sec: float) -> None:
        """Update velocity estimates for tracked objects."""
        for det in detections:
            if det.track_id is None:
                continue
            prev = self.tracks.get(det.track_id)
            if prev is not None:
                dt = max(0.05, current_time_sec - prev.last_time_sec)
                vx = (det.center[0] - prev.last_center[0]) / dt
                vy = (det.center[1] - prev.last_center[1]) / dt
                # Smooth velocity with EMA
                svx = 0.6 * vx + 0.4 * prev.velocity[0]
                svy = 0.6 * vy + 0.4 * prev.velocity[1]
                self.tracks[det.track_id] = TrackState(
                    last_center=det.center,
                    last_time_sec=current_time_sec,
                    velocity=(svx, svy),
                )
            else:
                self.tracks[det.track_id] = TrackState(
                    last_center=det.center,
                    last_time_sec=current_time_sec,
                )

    def evaluate_frame(
        self, detections: List[Detection], current_time_sec: float
    ) -> List[RiskAssessmentResult]:
        """Evaluate pairwise VRU-vehicle interactions in the current frame."""
        self.update_tracks(detections, current_time_sec)
        events: List[RiskAssessmentResult] = []
        active_pairs = set()

        n = len(detections)
        for i in range(n):
            for j in range(i + 1, n):
                d1, d2 = detections[i], detections[j]
                if not self._is_relevant_pair(d1.label, d2.label):
                    continue

                # Order so VRU is first when possible
                if d1.label not in VULNERABLE_USERS and d2.label in VULNERABLE_USERS:
                    vru, veh = d2, d1
                else:
                    vru, veh = d1, d2

                pair_key = self._make_pair_key(vru, veh, i, j)
                active_pairs.add(pair_key)

                edge_dist = _bbox_edge_distance(vru.bbox, veh.bbox)
                norm_dist = edge_dist / self.frame_diag
                scale_ref = max(vru.height, veh.height, 24.0)
                relative_gap = edge_dist / scale_ref

                closing_speed, approx_ttc = self._estimate_closing_and_ttc(vru, veh, edge_dist)

                # Determine raw interaction severity
                is_close = norm_dist < 0.08 or relative_gap < 0.85
                is_very_close = norm_dist < 0.035 or relative_gap < 0.35
                is_converging = closing_speed > 18.0

                if not (is_close or (norm_dist < 0.14 and is_converging)):
                    continue

                self.pair_persistence[pair_key] = self.pair_persistence.get(pair_key, 0) + 1
                persistence = self.pair_persistence[pair_key]

                # Temporal smoothing: require >= 2 sampled frames unless very close + converging
                if persistence < 2 and not (is_very_close and is_converging):
                    continue

                # Cooldown per object-class pair / track pair to avoid duplicate spam
                cooldown_key = (
                    f"{vru.track_id or vru.label}-{veh.track_id or veh.label}"
                )
                last_t = self.last_alert_time.get(cooldown_key, -999.0)
                if current_time_sec - last_t < 2.5:
                    continue

                if is_very_close and (is_converging or (approx_ttc is not None and approx_ttc < 2.0)):
                    risk_level = "HIGH"
                elif is_very_close or (is_close and is_converging):
                    risk_level = "MEDIUM"
                else:
                    risk_level = "LOW"

                # Only record MEDIUM and HIGH by default, plus occasional LOW if persistent
                if risk_level == "LOW" and persistence < 3:
                    continue

                self.last_alert_time[cooldown_key] = current_time_sec
                involved = f"{vru.label}, {veh.label}"
                avg_conf = round((vru.confidence + veh.confidence) / 2.0, 3)

                ttc_note = (
                    f" Estimated uncalibrated TTC ~{approx_ttc:.1f}s."
                    if approx_ttc is not None
                    else ""
                )
                if risk_level == "HIGH":
                    desc = (
                        f"Close converging interaction between {vru.label.lower()} and "
                        f"{veh.label.lower()} (relative gap {relative_gap:.2f}x object height)."
                        f"{ttc_note} Heuristic indicator requiring human review."
                    )
                elif risk_level == "MEDIUM":
                    desc = (
                        f"Potentially unsafe proximity between {vru.label.lower()} and "
                        f"{veh.label.lower()} (normalized pixel distance {norm_dist:.3f})."
                        f"{ttc_note} Monitor crossing or lane-sharing behavior."
                    )
                else:
                    desc = (
                        f"Sustained nearby presence of {vru.label.lower()} and "
                        f"{veh.label.lower()} without strong convergence."
                    )

                events.append(
                    RiskAssessmentResult(
                        timestamp_sec=current_time_sec,
                        timestamp_str=format_timestamp(current_time_sec),
                        risk_level=risk_level,
                        involved_objects=involved,
                        risk_description=desc,
                        confidence=avg_conf,
                        pair_bboxes=(vru.bbox, veh.bbox),
                    )
                )

        # Decay persistence for inactive pairs
        stale = [k for k in self.pair_persistence if k not in active_pairs]
        for k in stale:
            self.pair_persistence.pop(k, None)

        return events

    @staticmethod
    def _is_relevant_pair(label_a: str, label_b: str) -> bool:
        """Check if pair involves at least one VRU and one motor vehicle (or two VRUs incl. motorcycle)."""
        a_vru, b_vru = label_a in VULNERABLE_USERS, label_b in VULNERABLE_USERS
        a_veh, b_veh = label_a in MOTOR_VEHICLES, label_b in MOTOR_VEHICLES
        if (a_vru and b_veh) or (b_vru and a_veh):
            return True
        return False

    @staticmethod
    def _make_pair_key(vru: Detection, veh: Detection, i: int, j: int) -> Tuple[int, int]:
        id_a = vru.track_id if vru.track_id is not None else -(i + 1)
        id_b = veh.track_id if veh.track_id is not None else -(j + 1000)
        return (min(id_a, id_b), max(id_a, id_b))

    def _estimate_closing_and_ttc(
        self, d1: Detection, d2: Detection, edge_dist: float
    ) -> Tuple[float, Optional[float]]:
        """Estimate pixel closing speed and approximate uncalibrated TTC."""
        t1 = self.tracks.get(d1.track_id) if d1.track_id is not None else None
        t2 = self.tracks.get(d2.track_id) if d2.track_id is not None else None
        if t1 is None or t2 is None:
            return 0.0, None

        dx = d2.center[0] - d1.center[0]
        dy = d2.center[1] - d1.center[1]
        center_dist = math.hypot(dx, dy)
        if center_dist < 1e-3:
            return 0.0, 0.5

        ux, uy = dx / center_dist, dy / center_dist
        # Relative velocity of d1 toward d2
        rvx = t1.velocity[0] - t2.velocity[0]
        rvy = t1.velocity[1] - t2.velocity[1]
        closing_speed = rvx * ux + rvy * uy

        if closing_speed > 12.0:
            ttc = max(0.2, min(15.0, edge_dist / closing_speed))
            return closing_speed, ttc
        return max(0.0, closing_speed), None
