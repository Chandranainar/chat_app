from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models, schemas, auth

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/signup", response_model=schemas.Token, status_code=status.HTTP_201_CREATED)
def signup(user_data: schemas.UserSignup, db: Session = Depends(get_db)):
    # Check if email already exists
    existing = db.query(models.User).filter(
        models.User.user_email == user_data.user_email
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )

    # Create user
    hashed_pw = auth.hash_password(user_data.password)
    new_user = models.User(
        username=user_data.username,
        user_email=user_data.user_email,
        password=hashed_pw
    )
    db.add(new_user)
    db.flush()  # get the new_user.id without committing

    # Auto-create user profile
    profile = models.UserProfile(
        user_id=new_user.id,
        profile_picture_path="",
        user_bio=""
    )
    db.add(profile)
    db.commit()
    db.refresh(new_user)

    # Generate token
    token = auth.create_access_token(data={"sub": str(new_user.id)})
    return {"access_token": token, "token_type": "bearer"}


@router.post("/login", response_model=schemas.Token)
def login(credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(
        models.User.user_email == credentials.user_email
    ).first()

    if not user or not auth.verify_password(credentials.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    token = auth.create_access_token(data={"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer"}


@router.get("/me", response_model=schemas.UserWithProfile)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user
