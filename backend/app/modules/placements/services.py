from typing import List, Optional
from uuid import UUID
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.modules.placements.models import PlacementJob, PlacementApplication
from app.modules.placements.schemas import (
    PlacementJobCreate,
    PlacementJobUpdate,
    PlacementApplicationCreate,
    PlacementApplicationStatusUpdate,
)
from app.modules.students.models import Student
from app.modules.auth.models import User

def get_jobs(db: Session, status: Optional[str] = None) -> List[PlacementJob]:
    q = db.query(PlacementJob)
    if status and status != "ALL":
        q = q.filter(PlacementJob.status == status)
    return q.order_by(PlacementJob.created_at.desc()).all()

def get_job(db: Session, job_id: UUID) -> Optional[PlacementJob]:
    return db.query(PlacementJob).filter(PlacementJob.id == job_id).first()

def create_job(db: Session, job_in: PlacementJobCreate, creator_id: Optional[UUID] = None) -> PlacementJob:
    job = PlacementJob(
        **job_in.model_dump(),
        created_by_id=creator_id,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return job

def update_job(db: Session, job_id: UUID, job_in: PlacementJobUpdate) -> PlacementJob:
    job = get_job(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    update_data = job_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(job, field, value)
    
    db.add(job)
    db.commit()
    db.refresh(job)
    return job

def delete_job(db: Session, job_id: UUID) -> bool:
    job = get_job(db, job_id)
    if not job:
        return False
    db.delete(job)
    db.commit()
    return True

# Student Applications
def apply_for_job(db: Session, app_in: PlacementApplicationCreate, user_id: UUID) -> PlacementApplication:
    job = get_job(db, app_in.job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Placement job not found")
    if job.status == "CLOSED":
        raise HTTPException(status_code=400, detail="This job opening is already closed")

    student = db.query(Student).filter(Student.user_id == user_id).first()
    if not student:
        raise HTTPException(status_code=403, detail="Student profile not found for this account")

    existing = db.query(PlacementApplication).filter(
        PlacementApplication.job_id == app_in.job_id,
        PlacementApplication.student_id == student.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already applied for this position")

    app_obj = PlacementApplication(
        job_id=app_in.job_id,
        student_id=student.id,
        student_name=student.name,
        student_email=student.email,
        student_phone=student.mobile_no,
        resume_url=app_in.resume_url,
        portfolio_url=app_in.portfolio_url,
        notes=app_in.notes,
        status="APPLIED"
    )
    db.add(app_obj)
    db.commit()
    db.refresh(app_obj)
    return app_obj

def get_student_applications(db: Session, user_id: UUID) -> List[PlacementApplication]:
    student = db.query(Student).filter(Student.user_id == user_id).first()
    if not student:
        return []
    return db.query(PlacementApplication).filter(
        PlacementApplication.student_id == student.id
    ).order_by(PlacementApplication.applied_at.desc()).all()

def get_job_applications(db: Session, job_id: Optional[UUID] = None) -> List[PlacementApplication]:
    q = db.query(PlacementApplication)
    if job_id:
        q = q.filter(PlacementApplication.job_id == job_id)
    return q.order_by(PlacementApplication.applied_at.desc()).all()

def update_application_status(
    db: Session,
    app_id: UUID,
    status_in: PlacementApplicationStatusUpdate
) -> PlacementApplication:
    app_obj = db.query(PlacementApplication).filter(PlacementApplication.id == app_id).first()
    if not app_obj:
        raise HTTPException(status_code=404, detail="Application not found")

    app_obj.status = status_in.status
    if status_in.interview_date is not None:
        app_obj.interview_date = status_in.interview_date
    if status_in.remarks is not None:
        app_obj.remarks = status_in.remarks

    db.add(app_obj)
    db.commit()
    db.refresh(app_obj)
    return app_obj
