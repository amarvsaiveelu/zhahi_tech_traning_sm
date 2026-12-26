from datetime import datetime
from typing import List, Optional
from uuid import UUID
from pymongo.database import Database
from fastapi import HTTPException

from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.placements.models import PlacementJob, PlacementApplication
from app.modules.placements.schemas import (
    PlacementJobCreate,
    PlacementJobUpdate,
    PlacementApplicationCreate,
    PlacementApplicationStatusUpdate,
)


def get_jobs(db: Database, status: Optional[str] = None) -> List[PlacementJob]:
    q: dict = {}
    if status and status != "ALL":
        q["status"] = status
    return clean_docs(list(db["placement_jobs"].find(q).sort("created_at", -1)))


def get_job(db: Database, job_id: UUID) -> Optional[PlacementJob]:
    return clean_doc(db["placement_jobs"].find_one({"id": str(job_id)}))


def create_job(db: Database, job_in: PlacementJobCreate, creator_id: Optional[UUID] = None) -> PlacementJob:
    now = datetime.utcnow()
    doc = to_mongo(job_in.model_dump())
    doc["id"] = new_id()
    doc["created_by_id"] = str(creator_id) if creator_id else None
    doc["created_at"] = now
    doc["updated_at"] = now
    db["placement_jobs"].insert_one(doc)
    return clean_doc(doc)


def update_job(db: Database, job_id: UUID, job_in: PlacementJobUpdate) -> PlacementJob:
    jid = str(job_id)
    job = get_job(db, jid)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    update_data = to_mongo(job_in.model_dump(exclude_unset=True))
    update_data["updated_at"] = datetime.utcnow()
    db["placement_jobs"].update_one({"id": jid}, {"$set": update_data})
    return get_job(db, jid)


def delete_job(db: Database, job_id: UUID) -> bool:
    jid = str(job_id)
    res = db["placement_jobs"].delete_one({"id": jid})
    if res.deleted_count == 0:
        return False
    db["placement_applications"].delete_many({"job_id": jid})
    return True


def apply_for_job(db: Database, app_in: PlacementApplicationCreate, user_id: UUID) -> PlacementApplication:
    jid = str(app_in.job_id)
    job = get_job(db, jid)
    if not job:
        raise HTTPException(status_code=404, detail="Placement job not found")
    if job.get("status") == "CLOSED":
        raise HTTPException(status_code=400, detail="This job opening is already closed")

    student = clean_doc(db["students"].find_one({"user_id": str(user_id)}))
    if not student:
        raise HTTPException(status_code=403, detail="Student profile not found for this account")

    sid = str(student["id"])
    existing = db["placement_applications"].find_one({"job_id": jid, "student_id": sid})
    if existing:
        raise HTTPException(status_code=400, detail="You have already applied for this position")

    doc = {
        "id": new_id(),
        "job_id": jid,
        "student_id": sid,
        "student_name": student.get("name"),
        "student_email": student.get("email"),
        "student_phone": student.get("mobile_no"),
        "resume_url": app_in.resume_url,
        "portfolio_url": app_in.portfolio_url,
        "notes": app_in.notes,
        "status": "APPLIED",
        "interview_date": None,
        "remarks": None,
        "applied_at": datetime.utcnow(),
    }
    db["placement_applications"].insert_one(doc)
    return clean_doc(doc)


def get_student_applications(db: Database, user_id: UUID) -> List[PlacementApplication]:
    student = clean_doc(db["students"].find_one({"user_id": str(user_id)}))
    if not student:
        return []
    return clean_docs(list(
        db["placement_applications"].find({"student_id": str(student["id"])}).sort("applied_at", -1)
    ))


def get_job_applications(db: Database, job_id: Optional[UUID] = None) -> List[PlacementApplication]:
    q: dict = {}
    if job_id:
        q["job_id"] = str(job_id)
    return clean_docs(list(db["placement_applications"].find(q).sort("applied_at", -1)))


def update_application_status(
    db: Database,
    app_id: UUID,
    status_in: PlacementApplicationStatusUpdate,
) -> PlacementApplication:
    aid = str(app_id)
    app_obj = clean_doc(db["placement_applications"].find_one({"id": aid}))
    if not app_obj:
        raise HTTPException(status_code=404, detail="Application not found")

    updates: dict = {"status": status_in.status}
    if status_in.interview_date is not None:
        updates["interview_date"] = status_in.interview_date
    if status_in.remarks is not None:
        updates["remarks"] = status_in.remarks

    db["placement_applications"].update_one({"id": aid}, {"$set": updates})
    return clean_doc(db["placement_applications"].find_one({"id": aid}))
