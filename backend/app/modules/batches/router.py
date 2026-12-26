import re
import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database
from typing import List
from fastapi.responses import StreamingResponse
from app.db.database import clean_doc, clean_docs, get_db, get_next_sequence, new_id
from app.modules.batches import schemas, services
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions, require_roles
from app.modules.staff import services_attendance

router = APIRouter()

DEFAULT_VENUES = ["Zhahi", "LD", "MR"]


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


def _is_admin_or_hr(user: User) -> bool:
    if _is_admin(user):
        return True
    return bool(user.role and user.role.name == "HR")


def _ensure_default_venues(db: Database) -> None:
    if db["venues"].count_documents({}) == 0:
        for name in DEFAULT_VENUES:
            db["venues"].insert_one({
                "id": get_next_sequence(db, "venues"),
                "name": name,
                "is_active": True,
                "created_at": datetime.utcnow(),
            })


@router.get("/venues", response_model=List[schemas.VenueOut])
def list_venues(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _ensure_default_venues(db)
    return clean_docs(list(db["venues"].find({"is_active": True}).sort("id", 1)))


@router.post("/venues", response_model=schemas.VenueOut)
def create_venue(
    *,
    db: Database = Depends(get_db),
    venue_in: schemas.VenueCreate,
    current_user: User = Depends(require_roles(["Admin", "HR"])),
):
    _ensure_default_venues(db)
    name = (venue_in.name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Venue name is required")
    existing = clean_doc(db["venues"].find_one({"name": {"$regex": f"^{re.escape(name)}$", "$options": "i"}}))
    if existing:
        if not existing.get("is_active", True):
            db["venues"].update_one({"id": existing["id"]}, {"$set": {"is_active": True, "name": name}})
            return clean_doc(db["venues"].find_one({"id": existing["id"]}))
        raise HTTPException(status_code=400, detail=f"Venue '{existing.name}' already exists")
    venue_doc = {
        "id": get_next_sequence(db, "venues"),
        "name": name,
        "is_active": True,
        "created_at": datetime.utcnow(),
    }
    db["venues"].insert_one(venue_doc)
    return clean_doc(venue_doc)


@router.put("/venues/{venue_id}", response_model=schemas.VenueOut)
def update_venue(
    *,
    db: Database = Depends(get_db),
    venue_id: int,
    venue_in: schemas.VenueUpdate,
    current_user: User = Depends(require_roles(["Admin", "HR"])),
):
    venue = clean_doc(db["venues"].find_one({"id": venue_id}))
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    name = (venue_in.name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Venue name is required")
    duplicate = clean_doc(db["venues"].find_one({
        "name": {"$regex": f"^{re.escape(name)}$", "$options": "i"},
        "id": {"$ne": venue_id},
    }))
    if duplicate:
        raise HTTPException(status_code=400, detail=f"Venue '{duplicate.name}' already exists")
    db["venues"].update_one({"id": venue_id}, {"$set": {"name": name}})
    return clean_doc(db["venues"].find_one({"id": venue_id}))


@router.delete("/venues/{venue_id}")
def delete_venue(
    *,
    db: Database = Depends(get_db),
    venue_id: int,
    current_user: User = Depends(require_roles(["Admin", "HR"])),
):
    venue = clean_doc(db["venues"].find_one({"id": venue_id}))
    if not venue:
        raise HTTPException(status_code=404, detail="Venue not found")
    active_count = db["venues"].count_documents({"is_active": True})
    if active_count <= 1 and venue.get("is_active", True):
        raise HTTPException(status_code=400, detail="At least one active venue must remain")
    db["venues"].delete_one({"id": venue_id})
    return {"message": "Venue deleted"}


@router.get("/")
def read_batches(db: Database = Depends(get_db), current_user: User = Depends(get_current_user)):
    if _is_admin_or_hr(current_user):
        batch_list = clean_docs(list(db["batches"].find()))
    else:
        staff = db["staff"].find_one({"user_id": str(current_user.id)})
        if not staff:
            return []
        batch_list = clean_docs(list(db["batches"].find({"staff_id": str(staff["id"])})))

    courses_map = {c["id"]: c for c in clean_docs(list(db["courses"].find()))}
    staff_map = {str(s["id"]): s for s in clean_docs(list(db["staff"].find()))}
    users_map = {str(u["id"]): u for u in clean_docs(list(db["users"].find()))}

    result = []
    for b in batch_list:
        bid = str(b.id)
        sids = [str(sid) for sid in (b.get("student_ids") or [])]
        st_docs = clean_docs(list(db["students"].find({"id": {"$in": sids}}))) if sids else []
        students = []
        for s in st_docs:
            u = users_map.get(str(s.get("user_id")))
            students.append({
                "id": str(s.id),
                "name": s.get("name") or (f"{u.first_name} {u.last_name}" if u else "Unknown"),
            })

        trainer_name = ""
        st_rec = staff_map.get(str(b.get("staff_id"))) if b.get("staff_id") else None
        if st_rec:
            u = users_map.get(str(st_rec.get("user_id")))
            if u:
                trainer_name = f"{u.first_name} {u.last_name}"

        interns = clean_docs(list(db["interns"].find({"batch_id": bid})))
        intern_list = [
            {"id": str(i.id), "name": i.name, "mode": i.get("mode") or "Training mode"}
            for i in interns
        ]

        course = courses_map.get(b.get("course_id"))
        result.append({
            "id": bid,
            "name": b.name,
            "course_id": b.course_id,
            "staff_id": str(b.staff_id) if b.get("staff_id") else None,
            "start_date": str(b.start_date),
            "end_date": str(b.end_date),
            "max_students": b.get("max_students", 30),
            "is_active": b.get("is_active", True),
            "course": {"id": course.id, "name": course.name} if course else None,
            "trainer": trainer_name,
            "student_count": len(students),
            "students": students,
            "intern_count": len(intern_list),
            "interns": intern_list,
        })
    return result


@router.post("/", response_model=schemas.Batch)
def create_batch(
    *,
    db: Database = Depends(get_db),
    batch_in: schemas.BatchCreate,
    current_user: User = Depends(get_current_user)
):
    return services.create_batch(db, batch_in=batch_in)


@router.put("/{id}", response_model=schemas.Batch)
def update_batch(
    *,
    db: Database = Depends(get_db),
    id: uuid.UUID,
    batch_in: schemas.BatchUpdate,
    current_user: User = Depends(get_current_user)
):
    db_batch = services.get_batch(db, batch_id=id)
    if not db_batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return services.update_batch(db, db_batch=db_batch, batch_in=batch_in)


@router.delete("/{id}")
def delete_batch(
    *,
    db: Database = Depends(get_db),
    id: uuid.UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services.delete_batch(db, batch_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"message": "Batch deleted"}


@router.post("/{id}/enroll")
def enroll_students(
    *,
    db: Database = Depends(get_db),
    id: uuid.UUID,
    body: schemas.EnrollStudents,
    current_user: User = Depends(get_current_user)
):
    batch = services.get_batch(db, batch_id=id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    if not _is_admin_or_hr(current_user):
        staff = db["staff"].find_one({"user_id": str(current_user.id)})
        if not staff or str(batch.get("staff_id")) != str(staff["id"]):
            raise HTTPException(status_code=403, detail="Not authorized to modify this batch")
    services.enroll_students(db, batch_id=id, student_ids=body.student_ids)
    return {"message": f"Enrolled {len(body.student_ids)} students"}


@router.post("/{id}/assign")
def assign_to_batch(
    *,
    db: Database = Depends(get_db),
    id: uuid.UUID,
    body: dict,
    current_user: User = Depends(get_current_user)
):
    batch = services.get_batch(db, batch_id=id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    if not _is_admin_or_hr(current_user):
        staff = db["staff"].find_one({"user_id": str(current_user.id)})
        if not staff or str(batch.get("staff_id")) != str(staff["id"]):
            raise HTTPException(status_code=403, detail="Not authorized to modify this batch")

    student_ids = body.get("student_ids") or []
    intern_ids = body.get("intern_ids") or []
    venue = (body.get("venue") or "").strip() or None

    bid = str(batch.id)
    existing_student_ids = [str(s) for s in (batch.get("student_ids") or [])]
    existing_set = set(existing_student_ids)
    s_count = 0
    for sid_str in student_ids:
        try:
            sid = str(uuid.UUID(str(sid_str)))
        except ValueError:
            continue
        student = db["students"].find_one({"id": sid})
        if student:
            db["students"].update_one({"id": sid}, {"$set": {"batch": batch.name}})
            if sid not in existing_set:
                existing_student_ids.append(sid)
                existing_set.add(sid)
            if student.get("user_id"):
                db["notifications"].insert_one({
                    "id": new_id(),
                    "user_id": str(student["user_id"]),
                    "title": f"Batch Assigned: {batch.name}",
                    "message": f"You have been assigned to batch '{batch.name}'." + (f" Venue: {venue}." if venue else ""),
                    "type": "batch_assignment",
                    "related_id": bid,
                    "is_read": False,
                    "created_at": datetime.utcnow(),
                })
            s_count += 1

    db["batches"].update_one({"id": bid}, {"$set": {"student_ids": existing_student_ids}})

    i_count = 0
    for iid_str in intern_ids:
        try:
            iid = str(uuid.UUID(str(iid_str)))
        except ValueError:
            continue
        intern = db["interns"].find_one({"id": iid})
        if intern:
            updates = {"batch_id": bid}
            if venue:
                updates["venue"] = venue
            db["interns"].update_one({"id": iid}, {"$set": updates})
            if intern.get("user_id"):
                db["notifications"].insert_one({
                    "id": new_id(),
                    "user_id": str(intern["user_id"]),
                    "title": f"Batch Assigned: {batch.name}",
                    "message": f"You have been assigned to batch '{batch.name}'" + (f" at Venue: {venue}." if venue else "."),
                    "type": "batch_assignment",
                    "related_id": bid,
                    "is_read": False,
                    "created_at": datetime.utcnow(),
                })
            i_count += 1

    return {
        "message": f"Assigned {s_count} student(s) and {i_count} intern(s) to {batch.name}" + (f" (Venue: {venue})" if venue else ""),
        "student_count": s_count,
        "intern_count": i_count,
        "batch_name": batch.name,
        "venue": venue,
    }


@router.get("/{id}/students")
def get_batch_students(
    *,
    db: Database = Depends(get_db),
    id: uuid.UUID,
    current_user: User = Depends(get_current_user)
):
    students = services.get_batch_students(db, batch_id=id)
    result = []
    for s in students:
        name = ""
        if s.get("user"):
            name = f"{s.user.first_name} {s.user.last_name}".strip()
        result.append({
            "id": str(s.id),
            "name": s.get("name") or name,
            "email": s.email,
            "mobile_no": s.mobile_no,
        })
    return result


@router.get("/{batch_id}/report")
def get_batch_report(
    *,
    db: Database = Depends(get_db),
    batch_id: uuid.UUID,
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_attendance.get_batch_monthly_report(db, batch_id=batch_id, year=year, month=month)


@router.get("/{batch_id}/report/download")
def download_batch_report(
    *,
    db: Database = Depends(get_db),
    batch_id: uuid.UUID,
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(require_permissions(["*"]))
):
    excel_bytes = services_attendance.generate_batch_excel(db, batch_id=batch_id, year=year, month=month)
    batch = services.get_batch(db, batch_id=batch_id)
    batch_name = batch.name if batch else "unknown"
    month_name = f"{year}-{month:02d}"
    return StreamingResponse(
        excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=batch_report_{batch_name}_{month_name}.xlsx"},
    )
