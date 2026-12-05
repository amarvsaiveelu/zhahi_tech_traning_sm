from typing import List
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.modules.batches.models_schedule import BatchSchedule
from app.modules.batches.models import Batch
from app.modules.staff.models import Staff
from app.modules.batches.schemas_schedule import BatchScheduleCreate, BatchScheduleUpdate


DAY_ORDER = {"Mon": 1, "Tue": 2, "Wed": 3, "Thu": 4, "Fri": 5, "Sat": 6, "Sun": 7}


def _get_batch(db: Session, batch_id) -> Batch:
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return batch


def create_schedule(db: Session, schedule_in: BatchScheduleCreate) -> BatchSchedule:
    _get_batch(db, schedule_in.batch_id)
    if schedule_in.staff_id:
        staff = db.query(Staff).filter(Staff.id == schedule_in.staff_id).first()
        if not staff:
            raise HTTPException(status_code=404, detail="Staff not found")
    if schedule_in.end_time <= schedule_in.start_time:
        raise HTTPException(status_code=400, detail="End time must be after start time")

    sched = BatchSchedule(**schedule_in.model_dump())
    db.add(sched)
    db.commit()
    db.refresh(sched)
    return sched


def get_batch_schedule(db: Session, batch_id) -> List[dict]:
    _get_batch(db, batch_id)
    schedules = db.query(BatchSchedule).filter(
        BatchSchedule.batch_id == batch_id
    ).all()
    result = []
    for s in schedules:
        staff_name = ""
        if s.staff_id:
            staff = db.query(Staff).filter(Staff.id == s.staff_id).first()
            if staff and staff.user:
                staff_name = f"{staff.user.first_name} {staff.user.last_name}"
        result.append({
            "id": str(s.id),
            "batch_id": str(s.batch_id),
            "day_of_week": s.day_of_week,
            "start_time": str(s.start_time),
            "end_time": str(s.end_time),
            "subject": s.subject,
            "staff_id": str(s.staff_id) if s.staff_id else None,
            "staff_name": staff_name,
            "room": s.room,
        })
    result.sort(key=lambda x: (DAY_ORDER.get(x["day_of_week"], 99), x["start_time"]))
    return result


def update_schedule(db: Session, schedule_id, schedule_in: BatchScheduleUpdate) -> BatchSchedule:
    sched = db.query(BatchSchedule).filter(BatchSchedule.id == schedule_id).first()
    if not sched:
        raise HTTPException(status_code=404, detail="Schedule not found")
    for field, value in schedule_in.model_dump(exclude_unset=True).items():
        setattr(sched, field, value)
    db.add(sched)
    db.commit()
    db.refresh(sched)
    return sched


def delete_schedule(db: Session, schedule_id) -> bool:
    sched = db.query(BatchSchedule).filter(BatchSchedule.id == schedule_id).first()
    if not sched:
        return False
    db.delete(sched)
    db.commit()
    return True
