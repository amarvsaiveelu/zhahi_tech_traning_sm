from typing import List
from pymongo.database import Database
from fastapi import HTTPException

from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.batches.models_schedule import BatchSchedule
from app.modules.batches.models import Batch
from app.modules.batches.schemas_schedule import BatchScheduleCreate, BatchScheduleUpdate

DAY_ORDER = {"Mon": 1, "Tue": 2, "Wed": 3, "Thu": 4, "Fri": 5, "Sat": 6, "Sun": 7}


def _get_batch(db: Database, batch_id) -> Batch:
    batch = clean_doc(db["batches"].find_one({"id": str(batch_id)}))
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


def create_schedule(db: Database, schedule_in: BatchScheduleCreate) -> BatchSchedule:
    _get_batch(db, schedule_in.batch_id)
    if schedule_in.staff_id:
        staff = db["staff"].find_one({"id": str(schedule_in.staff_id)})
        if not staff:
            raise HTTPException(status_code=404, detail="Staff not found")
    if schedule_in.end_time <= schedule_in.start_time:
        raise HTTPException(status_code=400, detail="End time must be after start time")

    doc = to_mongo(schedule_in.model_dump())
    doc["id"] = new_id()
    db["batch_schedules"].insert_one(doc)
    return clean_doc(doc)


def get_batch_schedule(db: Database, batch_id) -> List[dict]:
    bid = str(batch_id)
    _get_batch(db, bid)
    schedules = clean_docs(list(db["batch_schedules"].find({"batch_id": bid})))
    result = []
    for s in schedules:
        staff_name = ""
        if s.get("staff_id"):
            staff = clean_doc(db["staff"].find_one({"id": str(s["staff_id"])}))
            if staff and staff.get("user_id"):
                u = clean_doc(db["users"].find_one({"id": str(staff["user_id"])}))
                if u:
                    staff_name = f"{u.first_name} {u.last_name}"
        result.append({
            "id": str(s.id),
            "batch_id": str(s.batch_id),
            "day_of_week": s.day_of_week,
            "start_time": str(s.start_time),
            "end_time": str(s.end_time),
            "subject": s.subject,
            "staff_id": str(s.staff_id) if s.get("staff_id") else None,
            "staff_name": staff_name,
            "room": s.get("room"),
        })
    result.sort(key=lambda x: (DAY_ORDER.get(x["day_of_week"], 99), x["start_time"]))
    return result


def update_schedule(db: Database, schedule_id, schedule_in: BatchScheduleUpdate) -> BatchSchedule:
    sid = str(schedule_id)
    sched = clean_doc(db["batch_schedules"].find_one({"id": sid}))
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule not found")
    updates = to_mongo(schedule_in.model_dump(exclude_unset=True))
    if updates:
        db["batch_schedules"].update_one({"id": sid}, {"$set": updates})
    return clean_doc(db["batch_schedules"].find_one({"id": sid}))


def delete_schedule(db: Database, schedule_id) -> bool:
    res = db["batch_schedules"].delete_one({"id": str(schedule_id)})
    return res.deleted_count > 0
