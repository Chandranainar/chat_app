from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


# ──── Auth Schemas ────────────────────────────────────────────────────────────

class UserSignup(BaseModel):
    username: str
    user_email: str
    password: str


class UserLogin(BaseModel):
    user_email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    user_id: Optional[int] = None


# ──── User Schemas ─────────────────────────────────────────────────────────────

class UserBase(BaseModel):
    id: int
    username: str
    user_email: str

    class Config:
        from_attributes = True


class UserProfileResponse(BaseModel):
    pid: int
    user_id: int
    profile_picture_path: Optional[str] = ""
    user_bio: Optional[str] = ""

    class Config:
        from_attributes = True


class UserWithProfile(BaseModel):
    id: int
    username: str
    user_email: str
    profile: Optional[UserProfileResponse] = None

    class Config:
        from_attributes = True


class UpdateProfile(BaseModel):
    user_bio: Optional[str] = None
    profile_picture_path: Optional[str] = None


# ──── Message Schemas ──────────────────────────────────────────────────────────

class MessageCreate(BaseModel):
    receiver_id: int
    content: str


class MessageResponse(BaseModel):
    msg_id: int
    sender_id: int
    receiver_id: int
    content: str
    timestamp: datetime
    sender: UserBase
    receiver: UserBase

    class Config:
        from_attributes = True


class MessageOut(BaseModel):
    msg_id: int
    sender_id: int
    receiver_id: int
    content: str
    timestamp: datetime

    class Config:
        from_attributes = True
