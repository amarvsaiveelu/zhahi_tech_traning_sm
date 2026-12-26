from typing import List, Optional
from datetime import date
from fastapi import HTTPException
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.staff.models import Staff
from app.modules.staff.schemas import StaffCreate, StaffUpdate
from app.modules.auth.services import get_or_create_role
from app.core.security import get_password_hash


def _attach_user(db: Database, staff_doc: Optional[Staff]) -> Optional[Staff]:
    if not staff_doc:
        return None
    uid = staff_doc.get("user_id")
    staff_doc["user"] = clean_doc(db["users"].find_one({"id": str(uid)})) if uid else None
    return staff_doc


def _attach_users(db: Database, docs: List[Staff]) -> List[Staff]:
    uids = [str(d["user_id"]) for d in docs if d.get("user_id")]
    user_map = {}
    if uids:
        for u in clean_docs(list(db["users"].find({"id": {"$in": uids}}))):
            user_map[str(u["id"])] = u
    for d in docs:
        d["user"] = user_map.get(str(d.get("user_id")))
    return docs


def get_staff_list(db: Database, skip: int = 0, limit: int = 100) -> List[Staff]:
    docs = clean_docs(list(db["staff"].find().skip(skip).limit(limit)))
    return _attach_users(db, docs)


def get_staff(db: Database, staff_id) -> Optional[Staff]:
    doc = clean_doc(db["staff"].find_one({"id": str(staff_id)}))
    return _attach_user(db, doc)


def get_staff_by_user_id(db: Database, user_id) -> Optional[Staff]:
    doc = clean_doc(db["staff"].find_one({"user_id": str(user_id)}))
    return _attach_user(db, doc)


def _generate_employee_id(db: Database) -> str:
    docs = list(db["staff"].find({}, {"employee_id": 1}))
    max_num = 0
    for d in docs:
        emp_id = d.get("employee_id") or ""
        if emp_id.startswith("EMP-"):
            try:
                max_num = max(max_num, int(emp_id.split("-")[1]))
            except (IndexError, ValueError):
                pass
    num = max(max_num + 1, len(docs) + 1)
    return f"EMP-{num:03d}"


def create_staff(db: Database, staff_in: StaffCreate) -> Staff:
    existing = db["users"].find_one({"email": staff_in.email})
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"User with email '{staff_in.email}' already exists.",
        )

    employee_id = staff_in.employee_id.strip() if staff_in.employee_id else ""
    if not employee_id:
        employee_id = _generate_employee_id(db)

    staff_role = get_or_create_role(
        db,
        "Staff",
        permissions=["manage:students", "manage:batches", "mark:attendance", "read:courses"],
    )

    user_doc = {
        "id": new_id(),
        "email": staff_in.email,
        "hashed_password": get_password_hash(staff_in.password),
        "first_name": staff_in.first_name,
        "last_name": staff_in.last_name,
        "role_id": staff_role["id"],
        "is_active": True,
    }
    db["users"].insert_one(user_doc)

    staff_doc = to_mongo({
        "id": new_id(),
        "user_id": user_doc["id"],
        "employee_id": employee_id,
        "department": staff_in.department,
        "designation": staff_in.designation,
        "qualification": staff_in.qualification,
        "join_date": staff_in.join_date or date.today(),
        "contact_number": staff_in.contact_number,
        "profile_image": None,
    })
    db["staff"].insert_one(staff_doc)
    return _attach_user(db, clean_doc(staff_doc))


def update_staff(db: Database, db_staff: Staff, staff_in: StaffUpdate) -> Staff:
    update_data = staff_in.model_dump(exclude_unset=True)

    user_fields = {"first_name", "last_name", "email"}
    user_updates = {k: v for k, v in update_data.items() if k in user_fields}
    staff_updates = {k: v for k, v in update_data.items() if k not in user_fields}

    if staff_updates:
        db["staff"].update_one({"id": str(db_staff["id"])}, {"$set": to_mongo(staff_updates)})

    if user_updates and db_staff.get("user_id"):
        uid = str(db_staff["user_id"])
        if "email" in user_updates:
            existing = db["users"].find_one({"email": user_updates["email"], "id": {"$ne": uid}})
            if existing:
                raise HTTPException(status_code=400, detail=f"Email '{user_updates['email']}' already in use")
        db["users"].update_one({"id": uid}, {"$set": user_updates})

    return get_staff(db, db_staff["id"])


def delete_staff(db: Database, staff_id) -> bool:
    staff = get_staff(db, staff_id)
    if not staff:
        return False

    sid = str(staff["id"])
    db["batches"].update_many({"staff_id": sid}, {"$set": {"staff_id": None}})
    db["interns"].update_many({"mentor_id": sid}, {"$set": {"mentor_id": None}})
    db["course_materials"].update_many({"uploaded_by_id": sid}, {"$set": {"uploaded_by_id": None}})
    db["student_assignments"].update_many({"created_by_id": sid}, {"$set": {"created_by_id": None}})
    db["staff_attendance"].delete_many({"staff_id": sid})
    db["staff_preferences"].delete_many({"staff_id": sid})
    db["tasks"].delete_many({"assigned_to_id": sid})

    if staff.get("user_id"):
        db["users"].update_one({"id": str(staff["user_id"])}, {"$set": {"is_active": False}})

    db["staff"].delete_one({"id": sid})
    return True
