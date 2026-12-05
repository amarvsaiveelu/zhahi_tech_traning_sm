from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.api.dependencies import require_permissions
from app.core.security import get_password_hash
from app.db.database import get_db
from app.modules.auth.models import Role, User

router = APIRouter()


class HRCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str


class HRUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    is_active: Optional[bool] = None


class HRResponse(BaseModel):
    id: uuid.UUID
    first_name: str
    last_name: str
    email: str
    is_active: bool

    class Config:
        from_attributes = True


def _get_or_create_hr_role(db: Session) -> Role:
    hr_role = db.query(Role).filter(Role.name == "HR").first()
    if not hr_role:
        hr_role = Role(name="HR", permissions=["manage:placements", "manage:recordings"])
        db.add(hr_role)
        db.commit()
        db.refresh(hr_role)
    return hr_role


def _get_hr_user_or_404(db: Session, user_id: str) -> User:
    try:
        uid = uuid.UUID(user_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid HR user ID")
    user = db.query(User).join(Role).filter(User.id == uid, Role.name == "HR").first()
    if not user:
        raise HTTPException(status_code=404, detail="HR user not found")
    return user


@router.get("/", response_model=List[HRResponse])
def list_hr_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_permissions(["*"])),
):
    """Admin-only: list all HR accounts."""
    return (
        db.query(User)
        .join(Role)
        .filter(Role.name == "HR")
        .order_by(User.first_name, User.last_name)
        .all()
    )


@router.post("/", response_model=HRResponse)
def create_hr_user(
    *,
    db: Session = Depends(get_db),
    hr_in: HRCreate,
    current_user: User = Depends(require_permissions(["*"])),
):
    """Admin-only: create a new HR user account."""
    if len(hr_in.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    existing = db.query(User).filter(User.email == hr_in.email).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"User with email '{hr_in.email}' already exists.")

    hr_role = _get_or_create_hr_role(db)
    user_obj = User(
        email=hr_in.email,
        hashed_password=get_password_hash(hr_in.password),
        first_name=hr_in.first_name.strip(),
        last_name=hr_in.last_name.strip(),
        role_id=hr_role.id,
        is_active=True,
    )
    db.add(user_obj)
    db.commit()
    db.refresh(user_obj)
    return user_obj


@router.put("/{user_id}", response_model=HRResponse)
def update_hr_user(
    *,
    db: Session = Depends(get_db),
    user_id: str,
    hr_in: HRUpdate,
    current_user: User = Depends(require_permissions(["*"])),
):
    """Admin-only: update an existing HR user account."""
    user = _get_hr_user_or_404(db, user_id)

    if hr_in.email is not None and hr_in.email != user.email:
        existing = db.query(User).filter(User.email == hr_in.email, User.id != user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail=f"Email '{hr_in.email}' already in use")
        user.email = hr_in.email

    if hr_in.first_name is not None:
        user.first_name = hr_in.first_name.strip()
    if hr_in.last_name is not None:
        user.last_name = hr_in.last_name.strip()
    if hr_in.is_active is not None:
        user.is_active = hr_in.is_active
    if hr_in.password:
        if len(hr_in.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        user.hashed_password = get_password_hash(hr_in.password)

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.delete("/{user_id}")
def delete_hr_user(
    *,
    db: Session = Depends(get_db),
    user_id: str,
    current_user: User = Depends(require_permissions(["*"])),
):
    """Admin-only: delete an HR user account and disassociate dependent records."""
    user = _get_hr_user_or_404(db, user_id)

    from app.modules.notifications.models import Notification
    from app.modules.placements.models import PlacementJob
    from app.modules.recordings.models import VideoRecording, VideoSubscriptionRequest

    db.query(Notification).filter(Notification.user_id == user.id).delete()
    db.query(PlacementJob).filter(PlacementJob.created_by_id == user.id).update({PlacementJob.created_by_id: None})
    db.query(VideoRecording).filter(VideoRecording.uploaded_by_id == user.id).update({VideoRecording.uploaded_by_id: None})
    db.query(VideoSubscriptionRequest).filter(VideoSubscriptionRequest.user_id == user.id).delete()

    db.delete(user)
    db.commit()
    return {"message": "HR account deleted"}
