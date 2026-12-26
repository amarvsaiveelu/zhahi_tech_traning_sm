from typing import List, Optional
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.batches.models import Batch
from app.modules.batches.schemas import BatchCreate, BatchUpdate
from app.modules.students.models import Student


def get_batches(db: Database, skip: int = 0, limit: int = 100) -> List[Batch]:
    return clean_docs(list(db["batches"].find().skip(skip).limit(limit)))


def get_batch(db: Database, batch_id) -> Optional[Batch]:
    return clean_doc(db["batches"].find_one({"id": str(batch_id)}))


def create_batch(db: Database, batch_in: BatchCreate) -> Batch:
    doc = to_mongo(batch_in.model_dump())
    doc["id"] = new_id()
    doc["student_ids"] = []
    db["batches"].insert_one(doc)
    return clean_doc(doc)


def update_batch(db: Database, db_batch: Batch, batch_in: BatchUpdate) -> Batch:
    update_data = to_mongo(batch_in.model_dump(exclude_unset=True))
    if update_data:
        db["batches"].update_one({"id": str(db_batch["id"])}, {"$set": update_data})
    return get_batch(db, db_batch["id"])


def delete_batch(db: Database, batch_id) -> bool:
    bid = str(batch_id)
    batch = get_batch(db, bid)
    if not batch:
        return False

    db["interns"].update_many({"batch_id": bid}, {"$set": {"batch_id": None}})
    db["attendance"].delete_many({"batch_id": bid})
    db["batch_schedules"].delete_many({"batch_id": bid})
    db["batch_daily_reports"].delete_many({"batch_id": bid})
    db["course_materials"].update_many({"batch_id": bid}, {"$set": {"batch_id": None}})
    db["student_assignments"].update_many({"batch_id": bid}, {"$set": {"batch_id": None}})
    db["student_assessments"].update_many({"batch_id": bid}, {"$set": {"batch_id": None}})

    db["batches"].delete_one({"id": bid})
    return True


def enroll_students(db: Database, batch_id, student_ids: List) -> Optional[Batch]:
    bid = str(batch_id)
    batch = get_batch(db, bid)
    if not batch:
        return None
    str_ids = [str(sid) for sid in student_ids]
    valid_students = list(db["students"].find({"id": {"$in": str_ids}}, {"id": 1}))
    valid_ids = [str(s["id"]) for s in valid_students]
    db["batches"].update_one({"id": bid}, {"$set": {"student_ids": valid_ids}})
    return get_batch(db, bid)


def get_batch_students(db: Database, batch_id) -> List[Student]:
    batch = get_batch(db, batch_id)
    if not batch:
        return []
    student_ids = [str(s) for s in (batch.get("student_ids") or [])]
    if not student_ids:
        return []
    students = clean_docs(list(db["students"].find({"id": {"$in": student_ids}})))
    user_ids = [str(st["user_id"]) for st in students if st.get("user_id")]
    user_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}
    for st in students:
        st["user"] = user_map.get(str(st.get("user_id")))
    return students
