from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from typing import List
from datetime import datetime, timezone
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/messages", tags=["Messages"])


@router.post("/send", response_model=schemas.MessageOut, status_code=status.HTTP_201_CREATED)
def send_message(
    msg_data: schemas.MessageCreate,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Send a message to a specific receiver_id."""
    if msg_data.receiver_id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot send message to yourself"
        )

    # Verify receiver exists
    receiver = db.query(models.User).filter(models.User.id == msg_data.receiver_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")

    message = models.Message(
        sender_id=current_user.id,
        receiver_id=msg_data.receiver_id,
        content=msg_data.content,
        timestamp=datetime.now(timezone.utc)
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


@router.get("/conversation/{friend_id}", response_model=List[schemas.MessageOut])
def get_conversation(
    friend_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Fetch all messages exchanged between current user and a specific friend, ordered by time."""
    # Verify friend exists
    friend = db.query(models.User).filter(models.User.id == friend_id).first()
    if not friend:
        raise HTTPException(status_code=404, detail="User not found")

    messages = db.query(models.Message).filter(
        or_(
            and_(
                models.Message.sender_id == current_user.id,
                models.Message.receiver_id == friend_id
            ),
            and_(
                models.Message.sender_id == friend_id,
                models.Message.receiver_id == current_user.id
            )
        )
    ).order_by(models.Message.timestamp.asc()).all()

    return messages


@router.get("/unread-counts")
def get_unread_counts(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """
    Returns a dict of { sender_id: unread_count } for all unread messages
    received by the current user. Only includes senders with count > 0.
    """
    unread_msgs = db.query(models.Message).filter(
        models.Message.receiver_id == current_user.id,
        models.Message.is_read == False
    ).all()

    counts: dict[int, int] = {}
    for msg in unread_msgs:
        counts[msg.sender_id] = counts.get(msg.sender_id, 0) + 1

    return {"counts": counts}


@router.post("/read/{sender_id}", status_code=status.HTTP_200_OK)
def mark_as_read(
    sender_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """
    Mark all messages from sender_id → current_user as read.
    Called when the user opens a conversation.
    """
    db.query(models.Message).filter(
        models.Message.sender_id == sender_id,
        models.Message.receiver_id == current_user.id,
        models.Message.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"status": "ok", "marked_read_from": sender_id}

