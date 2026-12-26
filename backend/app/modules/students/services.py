import re
import secrets
from typing import List, Optional
from fastapi import HTTPException
from pymongo.database import Database

from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.students.models import Student
from app.modules.students.schemas import StudentCreate, StudentUpdate
from app.modules.auth.services import get_or_create_role
from app.core.security import get_password_hash


def _calc_pending_fees(total_fees: float, paid_fees: float) -> float:
    return max(total_fees - paid_fees, 0.0)


def _attach_user_with_role(db: Database, docs: List[Student]) -> List[Student]:
    uids = [str(d["user_id"]) for d in docs if d.get("user_id")]
    user_map = {}
    if uids:
        users = clean_docs(list(db["users"].find({"id": {"$in": uids}})))
        role_ids = {u.get("role_id") for u in users if u.get("role_id") is not None}
        role_map = {}
        if role_ids:
            for r in clean_docs(list(db["roles"].find({"id": {"$in": list(role_ids)}}))):
                role_map[r["id"]] = r
        for u in users:
            u["role"] = role_map.get(u.get("role_id"))
            user_map[str(u["id"])] = u
    for d in docs:
        d["user"] = user_map.get(str(d.get("user_id")))
    return docs


def get_student(db: Database, student_id: str) -> Optional[Student]:
    doc = clean_doc(db["students"].find_one({"id": str(student_id)}))
    if not doc:
        return None
    return _attach_user_with_role(db, [doc])[0]


def get_students(db: Database, search: Optional[str] = None, skip: int = 0, limit: int = 100) -> List[Student]:
    query = {}
    if search:
        regex = {"$regex": re.escape(search.strip()), "$options": "i"}
        matching_users = list(db["users"].find({"email": regex}, {"id": 1}))
        matching_uids = [str(u["id"]) for u in matching_users]
        or_clauses = [
            {"name": regex},
            {"mobile_no": regex},
            {"email": regex},
            {"course_name": regex},
            {"batch": regex},
            {"mode": regex},
        ]
        if matching_uids:
            or_clauses.append({"user_id": {"$in": matching_uids}})
        query = {"$or": or_clauses}

    docs = clean_docs(list(db["students"].find(query).skip(skip).limit(limit)))
    return _attach_user_with_role(db, docs)


def get_students_by_status(db: Database, status: str, skip: int = 0, limit: int = 100) -> List[Student]:
    docs = clean_docs(list(db["students"].find({"status": status}).skip(skip).limit(limit)))
    return _attach_user_with_role(db, docs)


def create_student(db: Database, student_in: StudentCreate) -> Student:
    if db["users"].find_one({"email": student_in.email}):
        raise HTTPException(status_code=400, detail="Email already registered")

    try:
        student_role = get_or_create_role(db, "Student", permissions=["read:self"])

        user_doc = {
            "id": new_id(),
            "email": student_in.email,
            "hashed_password": get_password_hash(secrets.token_urlsafe(24)),
            "first_name": student_in.name,
            "last_name": "",
            "role_id": student_role["id"],
            "is_active": True,
        }
        db["users"].insert_one(user_doc)

        total = student_in.total_fees or 0.0
        paid = student_in.paid_fees or 0.0
        pending = _calc_pending_fees(total, paid)

        student_doc = to_mongo({
            "id": new_id(),
            "user_id": user_doc["id"],
            "name": student_in.name,
            "date_of_birth": student_in.date_of_birth,
            "mobile_no": student_in.mobile_no,
            "email": student_in.email,
            "institute_name": student_in.institute_name,
            "work_experience": student_in.work_experience,
            "qualification": student_in.qualification,
            "year_of_completion": student_in.year_of_completion,
            "address": student_in.address,
            "joining_date": student_in.joining_date,
            "batch": student_in.batch,
            "mode": student_in.mode,
            "course_name": student_in.course_name,
            "time": student_in.time,
            "duration": student_in.duration,
            "actual_start_month": student_in.actual_start_month,
            "actual_end_month": student_in.actual_end_month,
            "github_url": student_in.github_url,
            "linkedin_url": student_in.linkedin_url,
            "project_count": student_in.project_count or 0,
            "english": student_in.english,
            "certificate_no": student_in.certificate_no,
            "issue_date": student_in.issue_date,
            "collected_date": student_in.collected_date,
            "proof": student_in.proof or {},
            "status": student_in.status or "Current",
            "payment_type": student_in.payment_type or "monthly",
            "total_fees": total,
            "paid_fees": paid,
            "pending_fees": pending,
            "is_certificate_approved": False,
            "resource_access_status": "LOCKED",
        })
        db["students"].insert_one(student_doc)

        from app.modules.notifications.services import notify_admins
        notify_admins(
            db,
            title="🎓 New Student Enrolled",
            message=f"{student_in.name} has been enrolled in {student_in.course_name or 'a course'}",
            notif_type="enrollment",
            related_id=student_doc["id"],
        )

        return get_student(db, student_doc["id"])
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database transaction failed: {str(e)}")


def update_student(db: Database, db_student: Student, student_in: StudentUpdate) -> Student:
    update_data = student_in.model_dump(exclude_unset=True)
    sid = str(db_student["id"])
    uid = str(db_student["user_id"]) if db_student.get("user_id") else None

    if "email" in update_data and uid:
        new_email = update_data["email"]
        existing_user = db["users"].find_one({"email": new_email, "id": {"$ne": uid}})
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")

    user_updates = {}
    if "name" in update_data:
        user_updates["first_name"] = update_data["name"]
        user_updates["last_name"] = ""
    if "email" in update_data:
        user_updates["email"] = update_data["email"]
    if user_updates and uid:
        db["users"].update_one({"id": uid}, {"$set": user_updates})

    total = update_data.get("total_fees", db_student.get("total_fees")) or 0.0
    paid = update_data.get("paid_fees", db_student.get("paid_fees")) or 0.0
    update_data["pending_fees"] = _calc_pending_fees(total, paid)

    db["students"].update_one({"id": sid}, {"$set": to_mongo(update_data)})
    return get_student(db, sid)


def delete_student(db: Database, student_id: str) -> bool:
    db_student = get_student(db, student_id)
    if not db_student:
        return False

    sid = str(db_student["id"])
    db["fee_payments"].delete_many({"student_id": sid})
    db["student_leaves"].delete_many({"student_id": sid})
    db["batches"].update_many({"student_ids": sid}, {"$pull": {"student_ids": sid}})
    db["attendance"].delete_many({"student_id": sid})
    db["student_assignment_submissions"].delete_many({"student_id": sid})
    db["student_projects"].delete_many({"student_id": sid})
    db["student_assessment_results"].delete_many({"student_id": sid})

    if db_student.get("user_id"):
        db["users"].update_one({"id": str(db_student["user_id"])}, {"$set": {"is_active": False}})

    db["students"].delete_one({"id": sid})
    return True
