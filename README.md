# 🧠 SHNN — Self-Healing Neural Network Agent

A full-stack AI system that **monitors neural network training in real-time**, automatically detects training faults (vanishing gradients, overfitting, divergence, etc.), and uses an **LLM-powered healing engine** (Claude API) to diagnose and apply repair patches — all visualized through an animated robot dashboard.

---

<img width="1918" height="966" alt="Screenshot 2026-04-25 182918" src="https://github.com/user-attachments/assets/be1f23cb-fd3b-4cd3-9380-731622791910" />


## ✨ Features

- 🔍 **Real-time Fault Detection** — monitors gradient norms, loss curves, activation sparsity, and validation gaps every epoch
- 🤖 **LLM Healing Engine** — uses Claude (Anthropic) to diagnose faults and select the best repair strategy; gracefully falls back to rule-based logic without an API key
- 🩹 **Auto or Manual Repair** — configurable auto-apply mode or human-in-the-loop approval/rejection of patches
- 📡 **WebSocket-driven Dashboard** — live metrics streaming from backend to a React frontend over WebSocket
- 🦾 **Animated Robot Visualizer** — a robot avatar maps faults to body parts (spine = vanishing gradient, power core = LR issue, etc.) with state animations
- 📊 **Training Control Panel** — start, stop, pause, resume training; inject faults manually for testing
- 🗂️ **Repair History** — full log of every diagnosed fault and applied patch with before/after metrics

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────┐
│                  React Frontend                  │
│  (Vite + React 18, WebSocket client, Charts)     │
└──────────────────┬──────────────────────────────┘
                   │  WebSocket (/ws)  +  REST API
┌──────────────────▼──────────────────────────────┐
│            FastAPI Backend (server.py)           │
│                                                  │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────┐ │
│  │  Training   │  │    Fault     │  │ Healing │ │
│  │   Engine    │→ │  Detection   │→ │ Engine  │ │
│  │ (PyTorch)   │  │  (detector)  │  │ (Claude)│ │
│  └─────────────┘  └──────────────┘  └─────────┘ │
│                                                  │
│  ┌──────────────────────────────────────────┐    │
│  │     WebSocket Connection Manager        │    │
│  └──────────────────────────────────────────┘    │
└─────────────────────────────────────────────────┘
```

**State machine:** `IDLE → MONITORING → FAULT/CRITICAL → HEALING → HEALED → MONITORING`

---

## 📁 Project Structure

```
Self-healing-neural-network-agent/
├── backend/
│   ├── server.py              # FastAPI app — REST + WebSocket orchestration
│   ├── config.py              # Env-based configuration with defaults
│   ├── fault_detection/
│   │   ├── detector.py        # Fault detection logic (thresholds + heuristics)
│   │   ├── health_score.py    # Composite health score (0–100)
│   │   └── types.py           # Enums: FaultType, Severity, RobotState, BodyPart
│   ├── healing/
│   │   ├── llm_engine.py      # Claude API diagnosis + rule-based fallback
│   │   ├── patches.py         # Patch templates per fault type
│   │   └── validator.py       # Post-repair validation (metrics before/after)
│   ├── training/
│   │   ├── engine.py          # PyTorch training loop with pause/resume/stop
│   │   ├── models.py          # Model registry (ResNet18, etc.)
│   │   └── datasets.py        # Dataset loaders (CIFAR-10, etc.)
│   └── websocket/
│       ├── manager.py         # WebSocket connection manager (broadcast/personal)
│       └── events.py          # EventType enum for WS message types
├── frontend/
│   ├── src/
│   │   ├── App.jsx            # Root component + WebSocket connection
│   │   ├── components/        # Dashboard panels, robot visualizer, charts
│   │   ├── hooks/             # Custom React hooks (useWebSocket, etc.)
│   │   ├── state/             # App state management
│   │   └── styles/            # CSS styles
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── bedrock-proxy/             # Optional AWS Bedrock proxy adapter
├── scripts/                   # Utility/setup scripts
├── run.py                     # Unified launcher (backend + optional frontend)
├── requirements.txt           # Python dependencies
├── .env.example               # Environment variable template
└── shnn_dashboard.html        # Standalone static dashboard (no build needed)
```

---

## 🔧 Detected Fault Types

| Fault | Trigger Condition | Robot Part | Severity |
|-------|------------------|------------|----------|
| **Vanishing Gradient** | `gradient_norm < 0.01` | Spine + Legs | Warning |
| **Exploding Gradient** | `gradient_norm > 10.0` | Spine + Arms | Critical |
| **Overfitting** | `val_train_gap > 0.2` or stagnation | Head + Legs | Warning |
| **Divergence** | `loss_delta > 0.05` rising | Chest + Head | Critical |
| **Dead Neurons** | `activation_sparsity > 0.5` | Left Arm | Warning |
| **LR Issue** | `lr_stability > 0.7` | Power Core | Warning |

---

## 🩹 Healing Patches

Each fault type has pre-defined patch templates applied by the healing engine:

- **Vanishing Gradient** → Switch to residual connections / batch norm injection
- **Exploding Gradient** → Gradient clipping (aggressive threshold)
- **Overfitting** → Dropout + weight decay regularization
- **Divergence** → Emergency learning rate cut + optimizer reset
- **Dead Neurons** → Swap ReLU → LeakyReLU activation
- **LR Issue** → Apply cosine annealing / stable LR schedule

With `ANTHROPIC_API_KEY` set, Claude analyzes the last 10 epochs of metrics and picks + parameterizes the best patch. Without a key, the rule-based engine selects the default patch for each fault type.

---

## 🚀 Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+ (for frontend dev mode)
- PyTorch 2.0+ (CPU or CUDA)

### 1. Clone & Install

```bash
git clone https://github.com/kunal202426/Self-healing-neural-network-agent.git
cd Self-healing-neural-network-agent

# Install Python dependencies
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Optional — enables LLM-powered healing (Claude API)
ANTHROPIC_API_KEY=sk-ant-...

# Server
HOST=0.0.0.0
PORT=8000

# Training defaults
DEFAULT_MODEL=resnet18
DEFAULT_DATASET=cifar10
DEFAULT_EPOCHS=100
DEFAULT_BATCH_SIZE=64
DEFAULT_LR=0.001

# Healing
HEALING_AUTO_APPLY=false
HEALING_CONFIDENCE_THRESHOLD=0.75
```

> 💡 `ANTHROPIC_API_KEY` is **optional**. Without it, the system uses rule-based fault diagnosis automatically.

### 3. Build Frontend (Optional)

```bash
cd frontend
npm install
npm run build
cd ..
```

> Skip this step if using the standalone `shnn_dashboard.html` file.

### 4. Run

```bash
# Unified launcher
python run.py

# Or directly with uvicorn
uvicorn backend.server:app --host 0.0.0.0 --port 8000 --reload
```

Open **http://localhost:8000** in your browser.

### Quick Start (No Build) — Standalone Dashboard

Open `shnn_dashboard.html` directly in your browser. This static file connects to the backend WebSocket at `ws://localhost:8000/ws` and requires no frontend build step.

---

## 🖥️ Dashboard Usage

1. **Configure Training** — select model (ResNet18), dataset (CIFAR-10), epochs, batch size, learning rate, and optimizer
2. **Start Training** — click Start; the robot enters `MONITORING` state and live metrics stream in
3. **Watch for Faults** — when a fault is detected, the robot animates the affected body part and a diagnosis panel appears
4. **Accept or Reject Repair** — review the LLM diagnosis and patch preview, then Accept (applies patch and resumes) or Reject (escalates to Critical)
5. **Inject Faults Manually** — use the fault injection panel to test any fault type without waiting for it to occur naturally
6. **Repair History** — view all past repairs with before/after metrics comparison

---

## ⚙️ Configuration Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `ANTHROPIC_API_KEY` | _(empty)_ | Claude API key; enables LLM healing mode |
| `HOST` | `0.0.0.0` | Server bind host |
| `PORT` | `8000` | Server port |
| `DEFAULT_MODEL` | `resnet18` | Model architecture |
| `DEFAULT_DATASET` | `cifar10` | Training dataset |
| `DEFAULT_EPOCHS` | `100` | Training epochs |
| `DEFAULT_BATCH_SIZE` | `64` | Batch size |
| `DEFAULT_LR` | `0.001` | Initial learning rate |
| `HEALING_AUTO_APPLY` | `false` | Auto-apply patches above confidence threshold |
| `HEALING_CONFIDENCE_THRESHOLD` | `0.75` | Minimum LLM confidence to auto-apply |

---

## 🔌 API Reference

### REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/status` | Current robot state, training progress, health score |
| `GET` | `/api/repair-history` | Full log of all repair attempts |

### WebSocket (`ws://localhost:8000/ws`)

**Client → Server events:**

| Event | Description |
|-------|-------------|
| `start_training` | Begin training with config payload |
| `stop_training` | Stop and reset training |
| `pause_training` | Pause training loop |
| `resume_training` | Resume paused training |
| `accept_repair` | Apply the pending patch |
| `reject_repair` | Reject patch; escalate to Critical |
| `inject_fault` | Inject a simulated fault for testing |

**Server → Client events:**

| Event | Description |
|-------|-------------|
| `state_change` | Robot state transition with health score |
| `training_started` | Training began with config echo |
| `metrics_update` | Per-epoch metrics (loss, accuracy, gradients, health) |
| `fault_detected` | Fault type, severity, affected body parts, metrics snapshot |
| `diagnosis` | LLM/rule-based diagnosis text, confidence, patch preview |
| `healing_started` | Patch application started |
| `healing_progress` | 0–100% progress during patch application |
| `healing_complete` | Repair succeeded with before/after metrics |
| `healing_failed` | Repair failed; reason included |
| `training_done` | All epochs completed |

---

## 🧩 Tech Stack

**Backend**
- [FastAPI](https://fastapi.tiangolo.com/) — async REST + WebSocket server
- [PyTorch](https://pytorch.org/) — neural network training engine
- [Anthropic Claude](https://www.anthropic.com/) — LLM-powered fault diagnosis
- [Uvicorn](https://www.uvicorn.org/) — ASGI server
- [Pydantic](https://docs.pydantic.dev/) — data validation

**Frontend**
- [React 18](https://react.dev/) — UI framework
- [Vite 5](https://vitejs.dev/) — build tool and dev server
- Native WebSocket API — real-time communication

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'feat: add your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source. See [LICENSE](LICENSE) for details.

---

<div align="center">
  Built with ❤️ · PyTorch + FastAPI + React + Claude AI
</div>
