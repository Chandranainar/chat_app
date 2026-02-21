from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Depends, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import datetime, timezone
import json

from database import engine, get_db
import models
from auth import create_access_token, SECRET_KEY, ALGORITHM
from jose import JWTError, jwt
from websocket_manager import manager
import routes_auth, routes_users, routes_messages

# Create all tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="ChatApp API",
    description="Real-time chat application with WebSocket support",
    version="1.0.0"
)

# CORS — allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(routes_auth.router)
app.include_router(routes_users.router)
app.include_router(routes_messages.router)


@app.get("/")
def root():
    return {"message": "ChatApp API is running 🚀", "docs": "/docs"}


@app.get("/online-users")
def online_users():
    return {"online_user_ids": manager.get_online_users()}


# ──── WebSocket Endpoint ──────────────────────────────────────────────────────

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    user_id: int,
    token: str = Query(...),
    db: Session = Depends(get_db)
):
    """
    WebSocket endpoint. Client connects with:
      ws://localhost:8000/ws/{user_id}?token=<JWT>

    Message format from client (JSON):
      { "receiver_id": 2, "content": "Hello!" }

    Message pushed to receiver (JSON):
      { "type": "new_message", "msg_id": ..., "sender_id": ..., "receiver_id": ..., "content": ..., "timestamp": ... }
    """
    # Authenticate the WebSocket connection
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        token_user_id = int(payload.get("sub"))
        if token_user_id != user_id:
            await websocket.close(code=1008)
            return
    except JWTError:
        await websocket.close(code=1008)
        return

    # Verify user exists
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        await websocket.close(code=1008)
        return

    await manager.connect(user_id, websocket)
    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)

            receiver_id = data.get("receiver_id")
            content = data.get("content", "").strip()

            if not receiver_id or not content:
                continue

            # Persist message to DB
            msg = models.Message(
                sender_id=user_id,
                receiver_id=receiver_id,
                content=content,
                timestamp=datetime.now(timezone.utc)
            )
            db.add(msg)
            db.commit()
            db.refresh(msg)

            payload_out = {
                "type": "new_message",
                "msg_id": msg.msg_id,
                "sender_id": msg.sender_id,
                "receiver_id": msg.receiver_id,
                "content": msg.content,
                "timestamp": msg.timestamp.isoformat()
            }

            # Push to receiver if online
            await manager.send_to_user(receiver_id, payload_out)
            # Also echo back to sender for confirmation
            await manager.send_to_user(user_id, payload_out)

    except WebSocketDisconnect:
        manager.disconnect(user_id)
    except Exception as e:
        print(f"[WS] Unexpected error for user {user_id}: {e}")
        manager.disconnect(user_id)
