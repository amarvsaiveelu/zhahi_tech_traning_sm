from typing import List
from datetime import datetime
from pymongo.database import Database
from fastapi import HTTPException

from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.students.models_leave import StudentLeave
from app.modules.students.schemas_leave import StudentLeaveCreate


def request_leave(db: Database, leave_in: StudentLeaveCreate) -> StudentLeave:
    sid = str(leave_in.student_id)
    student = clean_doc(db["students"].find_one({"id": sid}))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if leave_in.end_date < leave_in.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")

    leave_doc = to_mongo({
        "id": new_id(),
        "student_id": sid,
        "start_date": leave_in.start_date,
        "end_date": leave_in.end_date,
        "reason": leave_in.reason,
        "status": "Pending",
        "approved_by": None,
        "created_at": datetime.utcnow(),
    })
    db["student_leaves"].insert_one(leave_doc)

    from app.modules.notifications.services import create_notification
    from app.modules.notifications.schemas import NotificationCreate
    admin_roles = list(db["roles"].find({"name": {"$in": ["SuperAdmin", "Admin"]}}))
    admin_role_ids = [r["id"] for r in admin_roles]
    admins = list(db["users"].find({"role_id": {"$in": admin_role_ids}, "is_active": True})) if admin_role_ids else []
    student_name = student.get("name") or "Unknown"
    for admin in admins:
        create_notification(db, NotificationCreate(
            user_id=admin["id"],
            title="Leave Request",
            message=f"{student_name} requested leave from {leave_doc['start_date']} to {leave_doc['end_date']}",
            type="leave",
            related_id=leave_doc["id"],
        ))

    return clean_doc(leave_doc)


def get_student_leaves(db: Database, student_id) -> List[dict]:
    leaves = clean_docs(list(
        db["student_leaves"].find({"student_id": str(student_id)}).sort("created_at", -1)
    ))
    result = []
    for l in leaves:
        student = clean_doc(db["students"].find_one({"id": str(l["student_id"])}))
        result.append({
            "id": str(l["id"]),
            "student_id": str(l["student_id"]),
            "student_name": student["name"] if student else "Unknown",
            "start_date": str(l["start_date"]),
            "end_date": str(l["end_date"]),
            "reason": l["reason"],
            "status": l["status"],
            "approved_by": str(l["approved_by"]) if l.get("approved_by") else None,
            "created_at": str(l["created_at"]) if l.get("created_at") else None,
        })
    return result


def get_pending_leaves(db: Database) -> List[dict]:
    leaves = clean_docs(list(
        db["student_leaves"].find({"status": "Pending"}).sort("created_at", -1)
    ))
    result = []
    for l in leaves:
        student = clean_doc(db["students"].find_one({"id": str(l["student_id"])}))
        result.append({
            "id": str(l["id"]),
            "student_id": str(l["student_id"]),
            "student_name": student["name"] if student else "Unknown",
            "start_date": str(l["start_date"]),
            "end_date": str(l["end_date"]),
            "reason": l["reason"],
            "status": l["status"],
            "created_at": str(l["created_at"]) if l.get("created_at") else None,
        })
    return result


def approve_leave(db: Database, leave_id, approved_by) -> StudentLeave:
    lid = str(leave_id)
    leave = clean_doc(db["student_leaves"].find_one({"id": lid}))
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave["status"] != "Pending":
        raise HTTPException(status_code=400, detail="Leave already processed")
    db["student_leaves"].update_one(
        {"id": lid},
        {"$set": {"status": "Approved", "approved_by": str(approved_by)}},
    )
    return clean_doc(db["student_leaves"].find_one({"id": lid}))


def reject_leave(db: Database, leave_id) -> StudentLeave:
    lid = str(leave_id)
    leave = clean_doc(db["student_leaves"].find_one({"id": lid}))
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave["status"] != "Pending":
        raise HTTPException(status_code=400, detail="Leave already processed")
    db["student_leaves"].update_one(
        {"id": lid},
        {"$set": {"status": "Rejected"}},
    )
    return clean_doc(db["student_leaves"].find_one({"id": lid}))
