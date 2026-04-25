"""
SHNN Launcher — starts the FastAPI backend server.

Usage:
    python run.py                     # Default: host=0.0.0.0, port=8000
    python run.py --port 9000         # Custom port
    python run.py --auto-heal         # Enable auto-apply for high-confidence repairs
"""

import argparse
import uvicorn
from backend import config


def main():
    parser = argparse.ArgumentParser(description="SHNN — Self-Healing Neural Network")
    parser.add_argument("--host", default=config.HOST, help="Server host")
    parser.add_argument("--port", type=int, default=config.PORT, help="Server port")
    parser.add_argument("--auto-heal", action="store_true", help="Auto-apply high-confidence repairs")
    parser.add_argument("--reload", action="store_true", help="Enable hot reload (dev mode)")
    args = parser.parse_args()

    if args.auto_heal:
        config.HEALING_AUTO_APPLY = True

    print(r"""
    ┌─────────────────────────────────────────────────┐
    │   ███████╗██╗  ██╗███╗   ██╗███╗   ██╗         │
    │   ██╔════╝██║  ██║████╗  ██║████╗  ██║         │
    │   ███████╗███████║██╔██╗ ██║██╔██╗ ██║         │
    │   ╚════██║██╔══██║██║╚██╗██║██║╚██╗██║         │
    │   ███████║██║  ██║██║ ╚████║██║ ╚████║         │
    │   ╚══════╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝  ╚═══╝         │
    │   Self-Healing Neural Network Dashboard         │
    │                                                 │
    │   Backend:  http://{host}:{port}               │
    │   Frontend: http://localhost:3000  (dev)        │
    │   Healing:  {mode}                              │
    └─────────────────────────────────────────────────┘
    """.format(
        host=args.host,
        port=args.port,
        mode="AUTO" if config.HEALING_AUTO_APPLY else "MANUAL",
    ))

    uvicorn.run(
        "backend.server:app",
        host=args.host,
        port=args.port,
        reload=args.reload,
        log_level="info",
    )


if __name__ == "__main__":
    main()
