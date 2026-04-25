"""
WebSocket event types — serializable messages sent between backend and frontend.
"""

from enum import Enum
from typing import Any


class EventType(str, Enum):
    # Server → Client
    METRICS_UPDATE = "metrics_update"
    FAULT_DETECTED = "fault_detected"
    HEALING_STARTED = "healing_started"
    HEALING_PROGRESS = "healing_progress"
    HEALING_COMPLETE = "healing_complete"
    HEALING_FAILED = "healing_failed"
    STATE_CHANGE = "state_change"
    TRAINING_STARTED = "training_started"
    TRAINING_DONE = "training_done"
    DIAGNOSIS = "diagnosis"

    # Client → Server
    START_TRAINING = "start_training"
    STOP_TRAINING = "stop_training"
    PAUSE_TRAINING = "pause_training"
    RESUME_TRAINING = "resume_training"
    ACCEPT_REPAIR = "accept_repair"
    REJECT_REPAIR = "reject_repair"
    REQUEST_STATUS = "request_status"
    INJECT_FAULT = "inject_fault"  # For testing


def make_event(event_type: EventType, data: dict[str, Any] | None = None) -> dict:
    """Create a serializable WebSocket event."""
    return {
        "type": event_type.value,
        "data": data or {},
    }
