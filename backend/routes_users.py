from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/", response_model=List[schemas.UserWithProfile])
def get_all_users(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    """Return all users except the current logged-in user."""
    users = db.query(models.User).filter(models.User.id != current_user.id).all()
    return users


@router.get("/{user_id}", response_model=schemas.UserWithProfile)
def get_user_by_id(
    user_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/profile/update", response_model=schemas.UserProfileResponse)
def update_profile(
    profile_data: schemas.UpdateProfile,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(models.UserProfile).filter(
        models.UserProfile.user_id == current_user.id
    ).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")

    if profile_data.user_bio is not None:
        profile.user_bio = profile_data.user_bio
    if profile_data.profile_picture_path is not None:
        profile.profile_picture_path = profile_data.profile_picture_path

    db.commit()
    db.refresh(profile)
    return profile
