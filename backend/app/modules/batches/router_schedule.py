from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from uuid import UUID

from app.db.database import get_db
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions
from app.modules.batches import schemas_schedule, services_schedule

router = APIRouter()


@router.post("", response_model=schemas_schedule.BatchScheduleResponse)
def create_schedule(
    *,
    db: Database = Depends(get_db),
    schedule_in: schemas_schedule.BatchScheduleCreate,
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_schedule.create_schedule(db, schedule_in=schedule_in)


@router.get("/{batch_id}")
def get_batch_schedule(
    *,
    db: Database = Depends(get_db),
    batch_id: UUID,
    current_user: User = Depends(get_current_user)
):
    return services_schedule.get_batch_schedule(db, batch_id=batch_id)


@router.put("/{schedule_id}", response_model=schemas_schedule.BatchScheduleResponse)
def update_schedule(
    *,
    db: Database = Depends(get_db),
    schedule_id: UUID,
    schedule_in: schemas_schedule.BatchScheduleUpdate,
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_schedule.update_schedule(db, schedule_id=schedule_id, schedule_in=schedule_in)


@router.delete("/{schedule_id}")
def delete_schedule(
    *,
    db: Database = Depends(get_db),
    schedule_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services_schedule.delete_schedule(db, schedule_id=schedule_id)
    if not success:
        raise HTTPException(status_code=404, detail="Schedule not found")
    return {"message": "Schedule deleted"}
