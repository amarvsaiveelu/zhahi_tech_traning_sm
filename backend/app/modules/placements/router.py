import os
import time
import uuid
import shutil

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.db.database import get_db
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
    current_user: User = Depends(get_current_user),
):
    """
    Upload a company logo image for a placement job posting.
    Returns the hosted URL of the uploaded logo.
    Allowed formats: png, jpg, jpeg, svg, webp
    """
    allowed_exts = {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"}
    ext = os.path.splitext(file.filename or "logo")[1].lower() or ".png"
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(allowed_exts)}"
        )
    safe_filename = f"company_logo_{int(time.time())}_{uuid.uuid4().hex[:8]}{ext}"
    target_path = os.path.join(UPLOADS_DIR, safe_filename)
    with open(target_path, "wb") as buf:
        shutil.copyfileobj(file.file, buf)
    return {
        "file_url": f"http://localhost:8000/uploads/{safe_filename}",
        "filename": safe_filename,
        "message": "Company logo uploaded successfully",
    }

def _check_not_intern(user: User):
    """Enforce strict restriction: Interns must NEVER access placement support."""
    if user.role and user.role.name == "Intern":
        raise HTTPException(
            status_code=403,
            detail="Placement Support is not available for Intern accounts."
        )

def _is_hr_or_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin", "HR") or "*" in (user.role.permissions or []) or "manage:placements" in (user.role.permissions or [])


# ─────────────────────────────────────────────────────────────
# 1. Placement Job Postings (Public to authorized portals)
# ─────────────────────────────────────────────────────────────

@router.get("/jobs")
def list_placement_jobs(
    status: Optional[str] = Query(None, description="OPEN, CLOSED, UPCOMING, or ALL"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    jobs = services.get_jobs(db, status=status)
    results = []
    for j in jobs:
        results.append({
            "id": str(j.id),
            "company_name": j.company_name,
            "company_logo": j.company_logo,
            "company_logo_url": j.company_logo,
            "company_website": j.company_website,
            "company_location": j.company_location,
            "location": j.company_location,
            "company_description": j.company_description,
            "company_profile": j.company_description,
            "role_title": j.role_title,
            "job_type": j.job_type,
            "experience_level": j.experience_level,
            "salary_package": j.salary_package,
            "package_lpa": j.salary_package,
            "responsibilities": j.responsibilities,
            "skills_required": j.skills_required or [],
            "eligibility_criteria": j.eligibility_criteria,
            "application_link": j.application_link,
            "application_url": j.application_link,
            "contact_phone": j.contact_phone,
            "contact_email": j.contact_email,
            "contact_person": j.contact_person,
            "deadline": str(j.deadline) if j.deadline else None,
            "status": j.status,
            "applications_count": len(j.applications),
            "created_at": str(j.created_at),
        })
    return results


@router.get("/jobs/{job_id}")
def get_placement_job(
    job_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    j = services.get_job(db, job_id)
    if not j:
        raise HTTPException(status_code=404, detail="Job posting not found")
    return {
        "id": str(j.id),
        "company_name": j.company_name,
        "company_logo": j.company_logo,
        "company_website": j.company_website,
        "company_location": j.company_location,
        "company_description": j.company_description,
        "role_title": j.role_title,
        "job_type": j.job_type,
        "experience_level": j.experience_level,
        "salary_package": j.salary_package,
        "responsibilities": j.responsibilities,
        "skills_required": j.skills_required or [],
        "eligibility_criteria": j.eligibility_criteria,
        "application_link": j.application_link,
        "contact_phone": j.contact_phone,
        "contact_email": j.contact_email,
        "contact_person": j.contact_person,
        "deadline": str(j.deadline) if j.deadline else None,
        "status": j.status,
        "applications_count": len(j.applications),
        "created_at": str(j.created_at),
    }


@router.post("/jobs")
def create_placement_job(
    job_in: schemas.PlacementJobCreate,
    db: Session = Depends(get_db),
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
    db: Session = Depends(get_db),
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
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can delete placement jobs.")
    success = services.delete_job(db, job_id=job_id)
    if not success:
        raise HTTPException(status_code=404, detail="Job not found")
    return {"message": "Placement job deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 2. Student Applications
# ─────────────────────────────────────────────────────────────

@router.post("/apply")
def student_apply(
    app_in: schemas.PlacementApplicationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if current_user.role and current_user.role.name != "Student":
        raise HTTPException(status_code=403, detail="Only students can apply for placement jobs.")
    app_obj = services.apply_for_job(db, app_in=app_in, user_id=current_user.id)
    return {"message": "Application submitted successfully!", "id": str(app_obj.id)}


@router.get("/my-applications")
def get_my_applications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    apps = services.get_student_applications(db, user_id=current_user.id)
    return [
        {
            "id": str(a.id),
            "job_id": str(a.job_id),
            "job_title": a.job.role_title if a.job else "Unknown",
            "role_title": a.job.role_title if a.job else "Unknown",
            "company_name": a.job.company_name if a.job else "Unknown",
            "company_logo": a.job.company_logo if a.job else None,
            "company_logo_url": a.job.company_logo if a.job else None,
            "salary_package": a.job.salary_package if a.job else None,
            "package_lpa": a.job.salary_package if a.job else None,
            "status": a.status,
            "interview_date": str(a.interview_date) if a.interview_date else None,
            "interview_scheduled_at": str(a.interview_date) if a.interview_date else None,
            "remarks": a.remarks,
            "hr_notes": a.remarks,
            "applied_at": str(a.applied_at),
        }
        for a in apps
    ]


@router.get("/applications")
def list_job_applications(
    job_id: Optional[UUID] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not (_is_hr_or_admin(current_user) or (current_user.role and current_user.role.name == "Staff")):
        raise HTTPException(status_code=403, detail="Not authorized to view student applications.")
    apps = services.get_job_applications(db, job_id=job_id)
    return [
        {
            "id": str(a.id),
            "job_id": str(a.job_id),
            "job_title": a.job.role_title if a.job else "Unknown",
            "role_title": a.job.role_title if a.job else "Unknown",
            "company_name": a.job.company_name if a.job else "Unknown",
            "student_id": str(a.student_id),
            "student_name": a.student_name or (a.student.name if a.student else "Student"),
            "student_email": a.student_email or (a.student.email if a.student else ""),
            "student_phone": a.student_phone or (a.student.mobile_no if a.student else ""),
            "roll_number": a.student.roll_number if (a.student and hasattr(a.student, "roll_number")) else None,
            "resume_url": a.resume_url,
            "portfolio_url": a.portfolio_url,
            "notes": a.notes,
            "status": a.status,
            "interview_date": str(a.interview_date) if a.interview_date else None,
            "interview_scheduled_at": str(a.interview_date) if a.interview_date else None,
            "remarks": a.remarks,
            "hr_notes": a.remarks,
            "applied_at": str(a.applied_at),
        }
        for a in apps
    ]


@router.put("/applications/{app_id}/status")
def update_candidate_status(
    app_id: UUID,
    status_in: schemas.PlacementApplicationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    if not _is_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR and Admin can update applicant status.")
    app_obj = services.update_application_status(db, app_id=app_id, status_in=status_in)
    return {
        "message": f"Candidate status updated to {app_obj.status}",
        "id": str(app_obj.id),
        "status": app_obj.status
    }


@router.get("/stats")
def get_placement_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_not_intern(current_user)
    from app.modules.placements.models import PlacementJob, PlacementApplication
    total_jobs = db.query(PlacementJob).count()
    open_jobs = db.query(PlacementJob).filter(PlacementJob.status == "OPEN").count()
    total_applications = db.query(PlacementApplication).count()
    selected_students = db.query(PlacementApplication).filter(PlacementApplication.status == "SELECTED").count()
    interview_scheduled = db.query(PlacementApplication).filter(PlacementApplication.status == "INTERVIEW_SCHEDULED").count()
    
    return {
        "total_jobs": total_jobs,
        "open_jobs": open_jobs,
        "total_applications": total_applications,
        "selected_students": selected_students,
        "interview_scheduled": interview_scheduled
    }
