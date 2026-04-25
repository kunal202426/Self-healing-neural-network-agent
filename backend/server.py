"""
SHNN API Server — FastAPI application with WebSocket support.
Orchestrates training, fault detection, healing, and real-time dashboard updates.
"""

import asyncio
import json
import threading
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel

from backend import config
from backend.training.engine import TrainingEngine, TrainingConfig
from backend.fault_detection.detector import detect_fault
from backend.fault_detection.health_score import compute_health_score
from backend.fault_detection.types import (
    FaultEvent, FaultType, RobotState, TrainingMetrics, RepairResult, FAULT_BODY_MAP,
)
from backend.healing.llm_engine import HealingEngine
from backend.healing.validator import validate_repair
from backend.websocket.manager import ConnectionManager
from backend.websocket.events import EventType


# ── Global State ───────────────────────────────────────
ws_manager = ConnectionManager()
training_engine: Optional[TrainingEngine] = None
healing_engine = HealingEngine()
robot_state = RobotState.IDLE
current_fault: Optional[FaultEvent] = None
pending_patch = None  # Awaiting human approval
event_loop: Optional[asyncio.AbstractEventLoop] = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    global event_loop
    event_loop = asyncio.get_event_loop()
    print("=" * 60)
    print("  SHNN — Self-Healing Neural Network Dashboard")
    print(f"  Server: http://{config.HOST}:{config.PORT}")
    print(f"  Healing mode: {healing_engine.mode}")
    print("=" * 60)
    yield
    # Shutdown
    if training_engine and training_engine.is_running:
        training_engine.stop()


app = FastAPI(
    title="SHNN — Self-Healing Neural Network",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS for dev mode (frontend on :3000, backend on :8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Pydantic Models ───────────────────────────────────

class TrainingRequest(BaseModel):
    model_name: str = config.DEFAULT_MODEL
    dataset_name: str = config.DEFAULT_DATASET
    epochs: int = config.DEFAULT_EPOCHS
    batch_size: int = config.DEFAULT_BATCH_SIZE
    lr: float = config.DEFAULT_LR
    optimizer: str = "adam"


class StatusResponse(BaseModel):
    state: str
    is_training: bool
    healing_mode: str
    current_epoch: int
    total_epochs: int
    health_score: int
    fault: Optional[dict] = None
    model_name: str = ""


# ── REST Endpoints ────────────────────────────────────

@app.get("/api/status")
async def get_status() -> StatusResponse:
    return StatusResponse(
        state=robot_state.value,
        is_training=training_engine.is_running if training_engine else False,
        healing_mode=healing_engine.mode,
        current_epoch=training_engine.current_epoch if training_engine else 0,
        total_epochs=training_engine.cfg.epochs if training_engine else 0,
        health_score=compute_health_score(training_engine.metrics_history[-1])
            if training_engine and training_engine.metrics_history else 100,
        fault=current_fault.to_dict() if current_fault else None,
        model_name=training_engine.model_name if training_engine else "",
    )


@app.get("/api/repair-history")
async def get_repair_history():
    return {"history": [r.to_dict() for r in healing_engine.repair_history]}


# ── WebSocket Endpoint ────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await ws_manager.connect(websocket)

    # Send current status on connect
    status = await get_status()
    await ws_manager.send_personal(websocket, EventType.STATE_CHANGE, {
        "state": robot_state.value,
        "health": status.health_score,
    })

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            event_type = data.get("type", "")
            event_data = data.get("data", {})

            if event_type == "ping":
                await websocket.send_text(json.dumps({"type": "pong", "data": {}}))
                continue
            elif event_type == EventType.START_TRAINING.value:
                await handle_start_training(event_data)
            elif event_type == EventType.STOP_TRAINING.value:
                await handle_stop_training()
            elif event_type == EventType.PAUSE_TRAINING.value:
                if training_engine:
                    training_engine.pause()
            elif event_type == EventType.RESUME_TRAINING.value:
                if training_engine:
                    training_engine.resume()
            elif event_type == EventType.ACCEPT_REPAIR.value:
                await handle_accept_repair()
            elif event_type == EventType.REJECT_REPAIR.value:
                await handle_reject_repair()
            elif event_type == EventType.INJECT_FAULT.value:
                await handle_inject_fault(event_data)

    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception as e:
        print(f"[WS Error] {e}")
        await ws_manager.disconnect(websocket)


# ── Event Handlers ────────────────────────────────────

async def handle_start_training(data: dict):
    global training_engine, robot_state

    cfg = TrainingConfig(
        model_name=data.get("model_name", config.DEFAULT_MODEL),
        dataset_name=data.get("dataset_name", config.DEFAULT_DATASET),
        epochs=data.get("epochs", config.DEFAULT_EPOCHS),
        batch_size=data.get("batch_size", config.DEFAULT_BATCH_SIZE),
        lr=data.get("lr", config.DEFAULT_LR),
        optimizer_type=data.get("optimizer", "adam"),
    )

    training_engine = TrainingEngine(cfg)
    training_engine.setup()

    # Set up callbacks that bridge sync training thread → async WebSocket
    def on_epoch_end(metrics: TrainingMetrics):
        if event_loop:
            asyncio.run_coroutine_threadsafe(
                process_epoch(metrics), event_loop
            )

    def on_training_done():
        if event_loop:
            asyncio.run_coroutine_threadsafe(
                _broadcast_training_done(), event_loop
            )

    training_engine.set_callbacks(on_epoch_end=on_epoch_end, on_training_done=on_training_done)

    robot_state = RobotState.MONITORING
    await ws_manager.broadcast(EventType.TRAINING_STARTED, {
        "model_name": cfg.model_name,
        "dataset": cfg.dataset_name,
        "epochs": cfg.epochs,
        "lr": cfg.lr,
    })
    await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})

    # Run training in background thread
    thread = threading.Thread(target=training_engine.train_loop, daemon=True)
    thread.start()


async def handle_stop_training():
    global robot_state
    if training_engine:
        training_engine.stop()
        robot_state = RobotState.IDLE
        await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})


async def process_epoch(metrics: TrainingMetrics):
    """Called after each training epoch — detect faults and broadcast metrics."""
    global robot_state, current_fault, pending_patch

    health = compute_health_score(metrics)

    # Broadcast metrics
    await ws_manager.broadcast(EventType.METRICS_UPDATE, {
        **metrics.to_dict(),
        "health": health,
    })

    # Skip fault detection during healing
    if robot_state in (RobotState.HEALING, RobotState.HEALED):
        return

    # ── Fault Detection ───────────────────────────────
    fault = detect_fault(metrics)

    if fault:
        current_fault = fault
        severity_state = RobotState.CRITICAL if fault.severity.value == "critical" else RobotState.FAULT
        robot_state = severity_state

        await ws_manager.broadcast(EventType.FAULT_DETECTED, fault.to_dict())
        await ws_manager.broadcast(EventType.STATE_CHANGE, {
            "state": robot_state.value,
            "fault_type": fault.fault_type.value,
            "affected_parts": [p.value for p in fault.affected_parts],
            "health": health,
        })

        # ── Auto-diagnose ────────────────────────────
        training_engine.pause()

        patch, diagnosis, confidence = await healing_engine.diagnose_and_patch(
            fault, training_engine.metrics_history,
        )
        pending_patch = patch

        await ws_manager.broadcast(EventType.DIAGNOSIS, {
            "fault_type": fault.fault_type.value,
            "diagnosis": diagnosis,
            "confidence": confidence,
            "patch_name": patch.name,
            "patch_code": patch.code_preview,
            "patch_description": patch.description,
        })

        # Auto-apply if configured
        if config.HEALING_AUTO_APPLY and confidence >= config.HEALING_CONFIDENCE_THRESHOLD:
            await handle_accept_repair()

    elif robot_state in (RobotState.FAULT, RobotState.CRITICAL):
        # Fault cleared naturally
        robot_state = RobotState.MONITORING
        current_fault = None
        await ws_manager.broadcast(EventType.STATE_CHANGE, {
            "state": robot_state.value, "health": health,
        })


async def handle_accept_repair():
    """Apply the pending repair patch."""
    global robot_state, current_fault, pending_patch

    if not pending_patch or not training_engine or not current_fault:
        return

    patch = pending_patch
    fault = current_fault

    robot_state = RobotState.HEALING
    await ws_manager.broadcast(EventType.HEALING_STARTED, {
        "fault_type": fault.fault_type.value,
        "patch_name": patch.name,
    })
    await ws_manager.broadcast(EventType.STATE_CHANGE, {
        "state": robot_state.value,
        "fault_type": fault.fault_type.value,
    })

    # Capture metrics before repair
    metrics_before = training_engine.metrics_history[-1] if training_engine.metrics_history else None

    # ── Apply the patch ───────────────────────────────
    try:
        apply_fn = getattr(training_engine, patch.apply_fn_name)
        apply_fn(**patch.default_params)

        # Simulate progress updates
        for progress in range(0, 101, 10):
            await ws_manager.broadcast(EventType.HEALING_PROGRESS, {"progress": progress})
            await asyncio.sleep(0.15)

        # Resume training for a few epochs to validate
        training_engine.resume()
        await asyncio.sleep(3)  # Let a couple epochs run

        # Validate repair
        metrics_after = training_engine.metrics_history[-1] if training_engine.metrics_history else metrics_before
        success, reason = validate_repair(fault.fault_type, metrics_before, metrics_after)

        result = RepairResult(
            fault_type=fault.fault_type,
            epoch=fault.epoch,
            patch_description=patch.description,
            patch_code=patch.code_preview,
            success=success,
            confidence=fault.confidence,
            metrics_before=metrics_before,
            metrics_after=metrics_after,
        )
        healing_engine.record_result(result)

        if success:
            robot_state = RobotState.HEALED
            await ws_manager.broadcast(EventType.HEALING_COMPLETE, {
                "fault_type": fault.fault_type.value,
                "patch_name": patch.name,
                "reason": reason,
                "result": result.to_dict(),
            })
            await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})

            # Return to monitoring after healed animation
            await asyncio.sleep(2.5)
            robot_state = RobotState.MONITORING
            current_fault = None
            pending_patch = None
            await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})
        else:
            robot_state = RobotState.CRITICAL
            await ws_manager.broadcast(EventType.HEALING_FAILED, {
                "fault_type": fault.fault_type.value,
                "reason": reason,
            })
            await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})

    except Exception as e:
        print(f"[SHNN] Patch application failed: {e}")
        robot_state = RobotState.CRITICAL
        await ws_manager.broadcast(EventType.HEALING_FAILED, {
            "fault_type": fault.fault_type.value,
            "reason": str(e),
        })
        training_engine.resume()


async def handle_reject_repair():
    """Reject the pending repair — escalate to critical."""
    global robot_state, pending_patch

    pending_patch = None
    robot_state = RobotState.CRITICAL
    await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})

    # Resume training despite fault
    if training_engine:
        training_engine.resume()


async def handle_inject_fault(data: dict):
    """Test endpoint: inject a simulated fault for UI testing."""
    fault_type_str = data.get("fault_type", "vanishing_gradient")
    try:
        fault_type = FaultType(fault_type_str)
    except ValueError:
        return

    info = FAULT_BODY_MAP[fault_type]

    # Create a synthetic metrics snapshot
    fake_metrics = TrainingMetrics(
        epoch=training_engine.current_epoch if training_engine else 0,
        loss=2.5, val_loss=3.0, accuracy=0.45, val_accuracy=0.38,
        gradient_norm=0.001 if fault_type == FaultType.VANISHING_GRADIENT else 15.0,
        learning_rate=0.001, loss_delta=0.1, activation_sparsity=0.6,
        val_train_gap=0.3, lr_stability=0.8,
    )

    fault_event = FaultEvent(
        fault_type=fault_type,
        severity=info["severity"],
        affected_parts=info["parts"],
        animation=info["animation"],
        description=info["description"],
        metrics_snapshot=fake_metrics,
        epoch=fake_metrics.epoch,
        confidence=0.85,
    )

    await ws_manager.broadcast(EventType.FAULT_DETECTED, fault_event.to_dict())


async def _broadcast_training_done():
    global robot_state
    robot_state = RobotState.IDLE
    await ws_manager.broadcast(EventType.TRAINING_DONE, {})
    await ws_manager.broadcast(EventType.STATE_CHANGE, {"state": robot_state.value})


# ── Static Files (frontend) ──────────────────────────
# Serve the built React frontend from frontend/dist
import os
_server_dir = os.path.dirname(os.path.abspath(__file__))
_frontend_dist = os.path.normpath(os.path.join(_server_dir, "..", "frontend", "dist"))

if os.path.isdir(_frontend_dist):
    _assets_dir = os.path.join(_frontend_dist, "assets")
    if os.path.isdir(_assets_dir):
        app.mount("/assets", StaticFiles(directory=_assets_dir), name="assets")

    @app.get("/")
    async def serve_frontend():
        return FileResponse(os.path.join(_frontend_dist, "index.html"))

    # SPA catch-all: serve index.html for any non-API, non-WS route
    @app.get("/{full_path:path}")
    async def spa_fallback(full_path: str):
        file_path = os.path.join(_frontend_dist, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(_frontend_dist, "index.html"))
else:
    @app.get("/")
    async def no_frontend():
        return {"message": "Frontend not built. Run: cd frontend && npm install && npm run build"}
