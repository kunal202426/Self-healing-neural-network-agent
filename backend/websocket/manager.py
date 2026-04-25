"""
WebSocket Connection Manager — handles multiple client connections
and broadcasts events from the training/healing engines.
"""

import json
import asyncio
from typing import Any
from fastapi import WebSocket
from backend.websocket.events import EventType, make_event


class ConnectionManager:
    """Manages WebSocket connections and broadcasts events."""

    def __init__(self):
        self.active_connections: list[WebSocket] = []
        self._lock = asyncio.Lock()

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        async with self._lock:
            self.active_connections.append(websocket)
        print(f"[WS] Client connected. Total: {len(self.active_connections)}")

    async def disconnect(self, websocket: WebSocket):
        async with self._lock:
            if websocket in self.active_connections:
                self.active_connections.remove(websocket)
        print(f"[WS] Client disconnected. Total: {len(self.active_connections)}")

    async def broadcast(self, event_type: EventType, data: dict[str, Any] | None = None):
        """Send an event to all connected clients."""
        message = json.dumps(make_event(event_type, data))
        disconnected = []

        async with self._lock:
            connections = list(self.active_connections)

        for connection in connections:
            try:
                await connection.send_text(message)
            except Exception:
                disconnected.append(connection)

        # Clean up dead connections
        if disconnected:
            async with self._lock:
                for conn in disconnected:
                    if conn in self.active_connections:
                        self.active_connections.remove(conn)

    async def send_personal(self, websocket: WebSocket, event_type: EventType, data: dict[str, Any] | None = None):
        """Send an event to a specific client."""
        message = json.dumps(make_event(event_type, data))
        try:
            await websocket.send_text(message)
        except Exception:
            await self.disconnect(websocket)

    @property
    def client_count(self) -> int:
        return len(self.active_connections)
