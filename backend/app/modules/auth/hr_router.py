from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, EmailStr
from pymongo.database import Database

from app.api.dependencies import require_permissions
from app.core.security import get_password_hash
from app.db.database import clean_doc, clean_docs, get_db, new_id
from app.modules.auth.models import Role, User
from app.modules.auth.services import get_or_create_role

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


def _get_or_create_hr_role(db: Database) -> Role:
    return get_or_create_role(db, "HR", permissions=["manage:placements", "manage:recordings"])


def _get_hr_user_or_404(db: Database, user_id: str) -> User:
    try:
        uid = str(uuid.UUID(user_id))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid HR user ID")
    hr_role = _get_or_create_hr_role(db)
    user = clean_doc(db["users"].find_one({"id": uid, "role_id": hr_role["id"]}))
    if not user:
        raise HTTPException(status_code=404, detail="HR user not found")
    return user


@router.get("/", response_model=List[HRResponse])
def list_hr_users(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_permissions(["*"])),
):
    hr_role = _get_or_create_hr_role(db)
    return clean_docs(list(
        db["users"].find({"role_id": hr_role["id"]}).sort([("first_name", 1), ("last_name", 1)])
    ))


@router.post("/", response_model=HRResponse)
def create_hr_user(
    *,
    db: Database = Depends(get_db),
    hr_in: HRCreate,
    current_user: User = Depends(require_permissions(["*"])),
):
    if len(hr_in.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    existing = db["users"].find_one({"email": hr_in.email})
    if existing:
        raise HTTPException(status_code=400, detail=f"User with email '{hr_in.email}' already exists.")

    hr_role = _get_or_create_hr_role(db)
    user_doc = {
        "id": new_id(),
        "email": hr_in.email,
        "hashed_password": get_password_hash(hr_in.password),
        "first_name": hr_in.first_name.strip(),
        "last_name": hr_in.last_name.strip(),
        "role_id": hr_role["id"],
        "is_active": True,
    }
    db["users"].insert_one(user_doc)
    return clean_doc(user_doc)


@router.put("/{user_id}", response_model=HRResponse)
def update_hr_user(
    *,
    db: Database = Depends(get_db),
    user_id: str,
    hr_in: HRUpdate,
    current_user: User = Depends(require_permissions(["*"])),
):
    user = _get_hr_user_or_404(db, user_id)
    uid = str(user["id"])

    updates: dict = {}
    if hr_in.email is not None and hr_in.email != user["email"]:
        existing = db["users"].find_one({"email": hr_in.email, "id": {"$ne": uid}})
        if existing:
            raise HTTPException(status_code=400, detail=f"Email '{hr_in.email}' already in use")
        updates["email"] = hr_in.email

    if hr_in.first_name is not None:
        updates["first_name"] = hr_in.first_name.strip()
    if hr_in.last_name is not None:
        updates["last_name"] = hr_in.last_name.strip()
    if hr_in.is_active is not None:
        updates["is_active"] = hr_in.is_active
    if hr_in.password:
        if len(hr_in.password) < 6:
            raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
        updates["hashed_password"] = get_password_hash(hr_in.password)

    if updates:
        db["users"].update_one({"id": uid}, {"$set": updates})
    return clean_doc(db["users"].find_one({"id": uid}))


@router.delete("/{user_id}")
def delete_hr_user(
    *,
    db: Database = Depends(get_db),
    user_id: str,
    current_user: User = Depends(require_permissions(["*"])),
):
    user = _get_hr_user_or_404(db, user_id)
    uid = str(user["id"])

    db["notifications"].delete_many({"user_id": uid})
    db["placement_jobs"].update_many({"created_by_id": uid}, {"$set": {"created_by_id": None}})
    db["course_recordings"].update_many({"uploaded_by_id": uid}, {"$set": {"uploaded_by_id": None}})
    db["video_subscription_requests"].delete_many({"user_id": uid})

    db["users"].delete_one({"id": uid})
    return {"message": "HR account deleted"}
