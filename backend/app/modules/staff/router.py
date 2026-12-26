import uuid, os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pymongo.database import Database
from typing import Any, List
from app.db.database import get_db
from app.core.compression import store_compressed_upload
from app.modules.staff import schemas, services
from app.modules.staff.models import Staff
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "uploads", "staff_profiles")
os.makedirs(UPLOAD_DIR, exist_ok=True)

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


@router.get("/me")
def read_my_profile(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get the current user's own staff profile."""
    s = services.get_staff_by_user_id(db, user_id=current_user.id)
    if not s:
        raise HTTPException(status_code=404, detail="Staff profile not found for this user")
    return {
        "id": str(s.id),
        "user_id": str(s.user_id) if s.user_id else None,
        "employee_id": s.employee_id,
        "department": s.department,
        "designation": s.designation,
        "qualification": s.qualification,
        "join_date": str(s.join_date) if s.join_date else None,
        "contact_number": s.contact_number,
        "profile_image": s.profile_image,
        "user": {
            "id": str(s.user.id) if s.user else None,
            "first_name": s.user.first_name if s.user else "",
            "last_name": s.user.last_name if s.user else "",
            "email": s.user.email if s.user else "",
        } if s.user else None,
    }


@router.get("/")
def read_staff(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get staff list — admin sees all, staff sees only self."""
    if not _is_admin(current_user):
        s = services.get_staff_by_user_id(db, user_id=current_user.id)
        if not s:
            return []
        staff_list = [s]
    else:
        staff_list = services.get_staff_list(db)
    result = []
    for s in staff_list:
        result.append({
            "id": str(s.id),
            "employee_id": s.employee_id,
            "department": s.department,
            "designation": s.designation,
            "qualification": s.qualification,
            "join_date": str(s.join_date) if s.join_date else None,
            "contact_number": s.contact_number,
            "profile_image": s.profile_image,
            "user": {
                "first_name": s.user.first_name if s.user else "",
                "last_name": s.user.last_name if s.user else "",
                "email": s.user.email if s.user else "",
            } if s.user else None,
        })
    return result


@router.get("/next-employee-id")
def next_employee_id(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return {"employee_id": services._generate_employee_id(db)}


@router.post("/", response_model=schemas.Staff)
def create_staff(
    *,
    db: Database = Depends(get_db),
    staff_in: schemas.StaffCreate,
    current_user: User = Depends(require_permissions(["*"]))
):
    return services.create_staff(db, staff_in=staff_in)


@router.get("/{id}")
def read_staff_detail(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(get_current_user)
):
    s = services.get_staff(db, staff_id=id)
    if not s:
        raise HTTPException(status_code=404, detail="Staff not found")
    if not _is_admin(current_user) and str(s.user_id) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized to view this profile")
    result = {
        "id": str(s.id),
        "user_id": str(s.user_id) if s.user_id else None,
        "employee_id": s.employee_id,
        "department": s.department,
        "designation": s.designation,
        "qualification": s.qualification,
        "join_date": str(s.join_date) if s.join_date else None,
        "contact_number": s.contact_number,
        "profile_image": s.profile_image,
        "user": {
            "id": str(s.user.id) if s.user else None,
            "first_name": s.user.first_name if s.user else "",
            "last_name": s.user.last_name if s.user else "",
            "email": s.user.email if s.user else "",
            "is_active": s.user.is_active if s.user else False,
        } if s.user else None,
    }
    return result


@router.put("/{id}")
def update_staff(
    *,
    db: Database = Depends(get_db),
    id: str,
    staff_in: schemas.StaffUpdate,
    current_user: User = Depends(require_permissions(["*"]))
):
    db_staff = services.get_staff(db, staff_id=id)
    if not db_staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    updated = services.update_staff(db, db_staff=db_staff, staff_in=staff_in)
    return {
        "id": str(updated.id),
        "employee_id": updated.employee_id,
        "department": updated.department,
        "designation": updated.designation,
        "qualification": updated.qualification,
        "join_date": str(updated.join_date) if updated.join_date else None,
        "contact_number": updated.contact_number,
        "profile_image": updated.profile_image,
        "user": {
            "first_name": updated.user.first_name if updated.user else "",
            "last_name": updated.user.last_name if updated.user else "",
            "email": updated.user.email if updated.user else "",
        } if updated.user else None,
    }


ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

@router.post("/{id}/upload-image")
def upload_staff_image(
    *,
    db: Database = Depends(get_db),
    id: str,
    file: UploadFile = File(...),
    current_user: User = Depends(require_permissions(["*"]))
):
    db_staff = services.get_staff(db, staff_id=id)
    if not db_staff:
        raise HTTPException(status_code=404, detail="Staff not found")

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"Invalid file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}")

    content = file.file.read()
    saved = store_compressed_upload(
        db=db,
        content=content,
        original_filename=file.filename or f"staff{ext}",
        target_dir=UPLOAD_DIR,
        filename_prefix="staff",
        url_prefix="/uploads/staff_profiles",
        content_type=file.content_type,
        category="staff_profile",
        uploaded_by_id=str(current_user.id),
        forced_filename=f"{uuid.uuid4()}{ext}",
    )

    profile_url = saved["file_url"]
    db["staff"].update_one({"id": str(db_staff.id)}, {"$set": {"profile_image": profile_url}})

    return {
        "profile_image": profile_url,
        "original_size": saved["original_size"],
        "compressed_size": saved["compressed_size"],
        "saved_percent": saved["saved_percent"],
        "compression_method": saved["compression_method"],
    }


@router.delete("/{id}/profile-image")
def remove_staff_image(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(require_permissions(["*"]))
):
    db_staff = services.get_staff(db, staff_id=id)
    if not db_staff:
        raise HTTPException(status_code=404, detail="Staff not found")

    if db_staff.profile_image:
        filename = os.path.basename(db_staff.profile_image)
        filepath = os.path.join(UPLOAD_DIR, filename)
        if os.path.isfile(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass
        db["staff"].update_one({"id": str(db_staff.id)}, {"$set": {"profile_image": None}})

    return {"profile_image": None, "message": "Profile photo removed"}


@router.delete("/{id}")
def delete_staff(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services.delete_staff(db, staff_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Staff not found")
    return {"message": "Staff deleted"}
