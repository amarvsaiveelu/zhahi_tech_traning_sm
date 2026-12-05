from pydantic import BaseModel
from datetime import date, datetime, time
from typing import Optional
from uuid import UUID


class StaffAttendanceBase(BaseModel):
    staff_id: UUID
    date: date
    status: str = "Present"
    notes: Optional[str] = None


class CheckInRequest(BaseModel):
    staff_id: UUID
    notes: Optional[str] = None


class CheckOutRequest(BaseModel):
    staff_id: UUID


class AttendanceUpdate(BaseModel):
    status: Optional[str] = None
    login_time: Optional[str] = None
    logout_time: Optional[str] = None
    notes: Optional[str] = None


class StaffAttendanceResponse(BaseModel):
    id: UUID
    staff_id: UUID
    staff_name: Optional[str] = None
    date: date
    login_time: Optional[datetime] = None
    logout_time: Optional[datetime] = None
    status: str
    minutes_late: int = 0
    notes: Optional[str] = None

    class Config:
        from_attributes = True


class StaffPreferenceBase(BaseModel):
    staff_id: UUID
    preferred_login_time: time
    preferred_logout_time: time


class StaffPreferenceCreate(StaffPreferenceBase):
    pass


class StaffPreferenceResponse(StaffPreferenceBase):
    id: UUID
    updated_by: Optional[UUID] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True
