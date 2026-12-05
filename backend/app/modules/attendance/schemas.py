from pydantic import BaseModel
from datetime import date
from typing import Optional, List, Dict, Any
from uuid import UUID

VALID_ATTENDANCE_STATUSES = ["PRESENT", "ABSENT", "LATE", "OD", "HALF_DAY"]


class AttendanceRecord(BaseModel):
    student_id: UUID
    status: str


class AttendanceCreate(BaseModel):
    batch_id: UUID
    date: date
    records: List[AttendanceRecord]


class AttendanceUpdate(BaseModel):
    student_id: UUID
    batch_id: UUID
    date: date
    status: str


class AttendanceResponse(BaseModel):
    id: UUID
    student_id: UUID
    batch_id: UUID
    date: date
    status: str

    class Config:
        from_attributes = True


class StudentMin(BaseModel):
    id: UUID
    name: str
    email: Optional[str] = None

    class Config:
        from_attributes = True


class AttendanceSummary(BaseModel):
    student: StudentMin
    status: Optional[str] = None
