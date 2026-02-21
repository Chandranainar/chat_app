"""
WebSocket connection manager for real-time messaging.
Maintains a registry of online user connections keyed by user_id.
"""
from typing import Dict
from fastapi import WebSocket
import json


class ConnectionManager:
    def __init__(self):
        # Maps user_id → active WebSocket connection
        self.active_connections: Dict[int, WebSocket] = {}

    async def connect(self, user_id: int, websocket: WebSocket):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        print(f"[WS] User {user_id} connected. Online: {list(self.active_connections.keys())}")

    def disconnect(self, user_id: int):
        self.active_connections.pop(user_id, None)
        print(f"[WS] User {user_id} disconnected. Online: {list(self.active_connections.keys())}")

    def is_online(self, user_id: int) -> bool:
        return user_id in self.active_connections

    async def send_to_user(self, user_id: int, message: dict):
        """Push a JSON message to a specific user if they are online."""
        ws = self.active_connections.get(user_id)
        if ws:
            try:
                await ws.send_text(json.dumps(message))
            except Exception as e:
                print(f"[WS] Error sending to user {user_id}: {e}")
                self.disconnect(user_id)

    def get_online_users(self):
        return list(self.active_connections.keys())


# Singleton instance shared across the app
manager = ConnectionManager()
