import os
import time
import uuid
import shutil

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from pymongo.database import Database
from typing import Optional
from uuid import UUID

from app.db.database import clean_docs, get_db
from app.core.compression import store_compressed_upload
from app.modules.auth.models import User
from app.api.dependencies import get_current_user
from app.modules.placements import schemas, services

router = APIRouter()

UPLOADS_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))),
    "uploads"
)
os.makedirs(UPLOADS_DIR, exist_ok=True)


@router.post("/upload-logo")
async def upload_company_logo(
    file: UploadFile = File(...),
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    allowed_exts = {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"}
    ext = os.path.splitext(file.filename or "logo")[1].lower() or ".png"
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(allowed_exts)}"
        )
    content = await file.read()
    saved = store_compressed_upload(
        db=db,
        content=content,
        original_filename=file.filename or f"logo{ext}",
        target_dir=UPLOADS_DIR,
        filename_prefix="company_logo",
        url_prefix="http://localhost:8000/uploads",
        content_type=file.content_type,
        category="placement_logo",
        uploaded_by_id=str(current_user.id),
    )
    return {
        "file_url": saved["file_url"],
        "filename": saved["filename"],
        "original_size": saved["original_size"],
        "compressed_size": saved["compressed_size"],
        "saved_percent": saved["saved_percent"],
        "compression_method": saved["compression_method"],
        "message": "Company logo auto-compressed and uploaded successfully",
    }


def _check_not_intern(user: User):
    if user.role and user.role.name == "Intern":
        raise HTTPException(
            status_code=403,
            detail="Placement Support is not available for Intern accounts."
        )


def _is_hr_or_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin", "HR") or "*" in (user.role.permissions or []) or "manage:placements" in (user.role.permissions or [])


@router.get("/jobs")
def list_placement_jobs(
    status: Optional[str] = Query(None, description="OPEN, CLOSED, UPCOMING, or ALL"),
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    jobs = services.get_jobs(db, status=status)
    app_counts = {}
    for row in db["placement_applications"].aggregate([{"$group": {"_id": "$job_id", "count": {"$sum": 1}}}]):
        app_counts[str(row["_id"])] = row["count"]

    results = []
    for j in jobs:
        jid = str(j.id)
        results.append({
            "id": jid,
            "company_name": j.company_name,
            "company_logo": j.get("company_logo"),
            "company_logo_url": j.get("company_logo"),
            "company_website": j.get("company_website"),
            "company_location": j.get("company_location"),
            "location": j.get("company_location"),
            "company_description": j.get("company_description"),
            "company_profile": j.get("company_description"),
            "role_title": j.role_title,
            "job_type": j.get("job_type", "Full-time"),
            "experience_level": j.get("experience_level", "Fresher (0-1 Year)"),
            "salary_package": j.get("salary_package"),
            "package_lpa": j.get("salary_package"),
            "responsibilities": j.get("responsibilities"),
            "skills_required": j.get("skills_required") or [],
            "eligibility_criteria": j.get("eligibility_criteria"),
            "application_link": j.get("application_link"),
            "application_url": j.get("application_link"),
            "contact_phone": j.get("contact_phone"),
            "contact_email": j.get("contact_email"),
            "contact_person": j.get("contact_person"),
            "deadline": str(j["deadline"]) if j.get("deadline") else None,
            "status": j.get("status", "OPEN"),
            "applications_count": app_counts.get(jid, 0),
            "created_at": str(j.get("created_at")),
        })
    return results


@router.get("/jobs/{job_id}")
def get_placement_job(
    job_id: UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    j = services.get_job(db, job_id)
    if not j:
        raise HTTPException(status_code=404, detail="Job posting not found")
    jid = str(j.id)
    app_count = db["placement_applications"].count_documents({"job_id": jid})
    return {
        "id": jid,
        "company_name": j.company_name,
        "company_logo": j.get("company_logo"),
        "company_website": j.get("company_website"),
        "company_location": j.get("company_location"),
        "company_description": j.get("company_description"),
        "role_title": j.role_title,
        "job_type": j.get("job_type", "Full-time"),
        "experience_level": j.get("experience_level", "Fresher (0-1 Year)"),
        "salary_package": j.get("salary_package"),
        "responsibilities": j.get("responsibilities"),
        "skills_required": j.get("skills_required") or [],
        "eligibility_criteria": j.get("eligibility_criteria"),
        "application_link": j.get("application_link"),
        "contact_phone": j.get("contact_phone"),
        "contact_email": j.get("contact_email"),
        "contact_person": j.get("contact_person"),
        "deadline": str(j["deadline"]) if j.get("deadline") else None,
        "status": j.get("status", "OPEN"),
        "applications_count": app_count,
        "created_at": str(j.get("created_at")),
    }


@router.post("/jobs")
def create_placement_job(
    job_in: schemas.PlacementJobCreate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can post placement jobs.")
    job = services.create_job(db, job_in=job_in, creator_id=current_user.id)
    return {"message": "Placement job posted successfully!", "id": str(job.id)}


@router.put("/jobs/{job_id}")
def update_placement_job(
    job_id: UUID,
    job_in: schemas.PlacementJobUpdate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can update placement jobs.")
    job = services.update_job(db, job_id=job_id, job_in=job_in)
    return {"message": "Placement job updated successfully!", "id": str(job.id)}


@router.delete("/jobs/{job_id}")
def delete_placement_job(
    job_id: UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can delete placement jobs.")
    success = services.delete_job(db, job_id=job_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"message": "Placement job deleted successfully"}


@router.post("/apply")
def student_apply(
    app_in: schemas.PlacementApplicationCreate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if current_user.role and current_user.role.name != "Student":
        raise HTTPException(status_code=403, detail="Only students can apply for placement jobs.")
    app_obj = services.apply_for_job(db, app_in=app_in, user_id=current_user.id)
    return {"message": "Application submitted successfully!", "id": str(app_obj.id)}


@router.get("/my-applications")
def get_my_applications(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    apps = services.get_student_applications(db, user_id=current_user.id)
    jobs_map = {str(j["id"]): j for j in clean_docs(list(db["placement_jobs"].find()))}
    return [
        {
            "id": str(a.id),
            "job_id": str(a.job_id),
            "job_title": jobs_map[str(a.job_id)].role_title if str(a.job_id) in jobs_map else "Unknown",
            "role_title": jobs_map[str(a.job_id)].role_title if str(a.job_id) in jobs_map else "Unknown",
            "company_name": jobs_map[str(a.job_id)].company_name if str(a.job_id) in jobs_map else "Unknown",
            "company_logo": jobs_map[str(a.job_id)].get("company_logo") if str(a.job_id) in jobs_map else None,
            "company_logo_url": jobs_map[str(a.job_id)].get("company_logo") if str(a.job_id) in jobs_map else None,
            "salary_package": jobs_map[str(a.job_id)].get("salary_package") if str(a.job_id) in jobs_map else None,
            "package_lpa": jobs_map[str(a.job_id)].get("salary_package") if str(a.job_id) in jobs_map else None,
            "status": a.status,
            "interview_date": str(a["interview_date"]) if a.get("interview_date") else None,
            "interview_scheduled_at": str(a["interview_date"]) if a.get("interview_date") else None,
            "remarks": a.get("remarks"),
            "hr_notes": a.get("remarks"),
            "applied_at": str(a.get("applied_at")),
        }
        for a in apps
    ]


@router.get("/applications")
def list_job_applications(
    job_id: Optional[UUID] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not (_is_hr_or_admin(current_user) or (current_user.role and current_user.role.name == "Staff")):
        raise HTTPException(status_code=403, detail="Not authorized to view student applications.")
    apps = services.get_job_applications(db, job_id=job_id)
    jobs_map = {str(j["id"]): j for j in clean_docs(list(db["placement_jobs"].find()))}
    students_map = {str(s["id"]): s for s in clean_docs(list(db["students"].find()))}
    return [
        {
            "id": str(a.id),
            "job_id": str(a.job_id),
            "job_title": jobs_map[str(a.job_id)].role_title if str(a.job_id) in jobs_map else "Unknown",
            "role_title": jobs_map[str(a.job_id)].role_title if str(a.job_id) in jobs_map else "Unknown",
            "company_name": jobs_map[str(a.job_id)].company_name if str(a.job_id) in jobs_map else "Unknown",
            "student_id": str(a.student_id),
            "student_name": a.get("student_name") or (students_map[str(a.student_id)].name if str(a.student_id) in students_map else "Student"),
            "student_email": a.get("student_email") or (students_map[str(a.student_id)].email if str(a.student_id) in students_map else ""),
            "student_phone": a.get("student_phone") or (students_map[str(a.student_id)].mobile_no if str(a.student_id) in students_map else ""),
            "roll_number": students_map[str(a.student_id)].get("roll_number") if str(a.student_id) in students_map else None,
            "resume_url": a.get("resume_url"),
            "portfolio_url": a.get("portfolio_url"),
            "notes": a.get("notes"),
            "status": a.status,
            "interview_date": str(a["interview_date"]) if a.get("interview_date") else None,
            "interview_scheduled_at": str(a["interview_date"]) if a.get("interview_date") else None,
            "remarks": a.get("remarks"),
            "hr_notes": a.get("remarks"),
            "applied_at": str(a.get("applied_at")),
        }
        for a in apps
    ]


@router.put("/applications/{app_id}/status")
def update_candidate_status(
    app_id: UUID,
    status_in: schemas.PlacementApplicationStatusUpdate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can update applicant status.")
    app_obj = services.update_application_status(db, app_id=app_id, status_in=status_in)
    return {
        "message": f"Candidate status updated to {app_obj.status}",
        "id": str(app_obj.id),
        "status": app_obj.status,
    }


@router.get("/stats")
def get_placement_stats(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    return {
        "total_jobs": db["placement_jobs"].count_documents({}),
        "open_jobs": db["placement_jobs"].count_documents({"status": "OPEN"}),
        "total_applications": db["placement_applications"].count_documents({}),
        "selected_students": db["placement_applications"].count_documents({"status": "SELECTED"}),
        "interview_scheduled": db["placement_applications"].count_documents({"status": "INTERVIEW_SCHEDULED"}),
    }
