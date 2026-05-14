# Self-Healing Neural Network Agent

A full-stack ML monitoring system that watches neural network training, detects failure patterns and applies recovery strategies through an automated healing loop.

The project is built around a simple idea: model training should not only report metrics, it should also react when training starts to fail.

<img width="1918" height="966" alt="Screenshot 2026-04-25 182918" src="https://github.com/user-attachments/assets/dbe9c876-671f-4cf7-ba45-e53b934c9438" />

---

## Overview

This system monitors a training loop in real time and looks for signals such as gradient instability, divergence, overfitting and dead activations.

When a fault is detected, the backend diagnoses the issue and proposes a repair strategy. Depending on configuration, the system can either apply the repair automatically or wait for manual approval.

The frontend visualizes the training state through dashboards, live metrics and a robot-based health representation.

---

## Core Architecture

### Training Engine
Responsible for:
- running the PyTorch training loop
- tracking loss, accuracy and gradients
- exposing pause, resume and stop controls
- streaming metrics after each epoch

### Fault Detection Layer
Analyzes training metrics to detect:
- vanishing gradients
- exploding gradients
- overfitting
- divergence
- dead neurons
- learning-rate instability

### Healing Engine
Maps detected faults to repair strategies.

Examples:
- gradient clipping for exploding gradients
- regularization for overfitting
- learning-rate reduction for divergence
- activation replacement for dead neurons

The system supports LLM-assisted diagnosis, but also includes rule-based fallback logic so it can run without an API key.

### WebSocket Layer
Streams training updates, fault events and repair status to the frontend in real time.

### Dashboard
Provides:
- live training metrics
- robot health state
- fault timeline
- repair history
- manual fault injection controls

---

## State Flow

```text
IDLE
  -> MONITORING
  -> FAULT_DETECTED
  -> DIAGNOSING
  -> HEALING
  -> VALIDATING
  -> MONITORING
```

This flow makes the system behave like a closed-loop controller for model training.

---

## Faults and Recovery Strategies

| Fault | Signal | Possible Repair |
|------|--------|-----------------|
| Vanishing Gradient | very low gradient norm | residual connections / normalization |
| Exploding Gradient | unstable high gradients | gradient clipping |
| Overfitting | train-val gap increases | dropout / weight decay |
| Divergence | loss rises sharply | learning-rate reduction |
| Dead Neurons | high activation sparsity | activation replacement |
| LR Instability | unstable optimization path | scheduler adjustment |

---

## Running Locally

### Backend
```bash
pip install -r requirements.txt
python run.py
```

Or:

```bash
uvicorn backend.server:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

The standalone dashboard can also be opened directly from `shnn_dashboard.html`.

---

## Configuration

Create a `.env` file from `.env.example`.

Important settings:

```env
ANTHROPIC_API_KEY=
DEFAULT_MODEL=resnet18
DEFAULT_DATASET=cifar10
DEFAULT_EPOCHS=100
DEFAULT_BATCH_SIZE=64
DEFAULT_LR=0.001
HEALING_AUTO_APPLY=false
```

The API key is optional. Without it, the system uses deterministic repair logic.

---

## API and Events

The backend exposes REST endpoints for status and repair history, while the main training loop communicates through WebSockets.

Common WebSocket events include:
- `start_training`
- `pause_training`
- `resume_training`
- `inject_fault`
- `fault_detected`
- `diagnosis`
- `healing_complete`

---

## Design Notes

The project treats model training as an observable system rather than a black box.

Instead of only showing final accuracy, it tracks the internal training health and tries to recover from known instability patterns. This makes it useful for learning about model debugging, automated monitoring and adaptive ML pipelines.

---

## Limitations

- repair strategies are heuristic-driven
- validation is based on short-term metric changes
- not a replacement for full ML experimentation workflows
- large models may require more robust monitoring and resource handling

---

## Future Improvements

- stronger validation after repair
- experiment tracking integration
- better model registry support
- richer fault simulation
- long-term performance comparison before and after healing
- multi-run analysis dashboard

---

## License

MIT © Kunal Mathur
