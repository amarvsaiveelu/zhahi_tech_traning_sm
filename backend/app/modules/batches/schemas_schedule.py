from pydantic import BaseModel
from datetime import time
from typing import Optional
from uuid import UUID


class BatchScheduleBase(BaseModel):
    batch_id: UUID
    day_of_week: str
    start_time: time
    end_time: time
    subject: str
    staff_id: Optional[UUID] = None
    room: Optional[str] = None


class BatchScheduleCreate(BatchScheduleBase):
    pass


class BatchScheduleUpdate(BaseModel):
    day_of_week: Optional[str] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    subject: Optional[str] = None
    staff_id: Optional[UUID] = None
    room: Optional[str] = None


class BatchScheduleResponse(BatchScheduleBase):
    id: UUID
    staff_name: Optional[str] = None

    class Config:
        from_attributes = True
