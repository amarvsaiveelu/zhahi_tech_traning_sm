from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pymongo.database import Database
from datetime import timedelta
from typing import List

from app.db.database import get_db
from app.core.config import settings
from app.core import security
from app.modules.auth import models, schemas, services
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()

@router.post("/login", response_model=schemas.Token)
def login_access_token(
    db: Database = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()
):
    """
    OAuth2 compatible token login, get an access token for future requests
    """
    user = services.authenticate_user(
        db, email=form_data.username, password=form_data.password
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect email or password",
        )
    elif not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Inactive user"
        )
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    return {
        "access_token": security.create_access_token(
            user.id, expires_delta=access_token_expires
        ),
        "token_type": "bearer",
    }

@router.get("/me", response_model=schemas.User)
def read_current_user(
    db: Database = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """
    Get current user.
    """
    from app.modules.admissions.models import get_admission_photo_url

    user_data = schemas.User.model_validate(current_user)
    user_data.photo_url = get_admission_photo_url(
        db, user_id=current_user.id, email=current_user.email
    )
    return user_data

@router.post("/users", response_model=schemas.User)
def create_user(
    *,
    db: Database = Depends(get_db),
    user_in: schemas.UserCreate,
    current_user: models.User = Depends(require_permissions(["*"])),
):
    """
    Create new user (Admin only).
    """
    user = services.get_user_by_email(db, email=user_in.email)
    if user:
        raise HTTPException(
            status_code=400,
            detail="The user with this username already exists in the system.",
        )
    user = services.create_user(db, user_in=user_in)
    return user

@router.get("/users", response_model=List[schemas.User])
def read_users(
    db: Database = Depends(get_db),
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(require_permissions(["*"])),
):
    """
    Retrieve users (Admin only).
    """
    return services.get_users(db, skip=skip, limit=limit)


@router.post("/change-password")
def change_password(
    data: dict,
    db: Database = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Change current user's password.
    """
    current_password = data.get("current_password")
    new_password = data.get("new_password")
    if not current_password or not new_password:
        raise HTTPException(status_code=400, detail="Current and new password are required")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters")
    
    if not security.verify_password(current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    db["users"].update_one(
        {"id": str(current_user.id)},
        {"$set": {"hashed_password": security.get_password_hash(new_password)}},
    )
    return {"message": "Password updated successfully"}

