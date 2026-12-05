from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from uuid import UUID


class StudentLeaveBase(BaseModel):
    student_id: UUID
    start_date: date
    end_date: date
    reason: str


class StudentLeaveCreate(StudentLeaveBase):
    pass


class StudentLeaveUpdate(BaseModel):
    status: str
    approved_by: Optional[UUID] = None


class StudentLeaveResponse(StudentLeaveBase):
    id: UUID
    status: str
    approved_by: Optional[UUID] = None
    created_at: Optional[datetime] = None
    student_name: Optional[str] = None

    class Config:
        from_attributes = True
