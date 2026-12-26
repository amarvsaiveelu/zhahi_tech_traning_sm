from pydantic import BaseModel
from datetime import date
from typing import Optional, List
from uuid import UUID

class BatchBase(BaseModel):
    name: str
    course_id: int
    staff_id: Optional[UUID] = None
    start_date: date
    end_date: date
    max_students: Optional[int] = 30
    is_active: Optional[bool] = True

class BatchCreate(BatchBase):
    pass

class BatchUpdate(BaseModel):
    name: Optional[str] = None
    staff_id: Optional[UUID] = None
    end_date: Optional[date] = None
    max_students: Optional[int] = None
    is_active: Optional[bool] = None

class CourseMin(BaseModel):
    id: int
    name: str
    class Config:
        from_attributes = True

class StaffMin(BaseModel):
    id: UUID
    designation: str
    class Config:
        from_attributes = True

class Batch(BatchBase):
    id: UUID
    course: Optional[CourseMin] = None
    class Config:
        from_attributes = True

class EnrollStudents(BaseModel):
    student_ids: List[UUID]


class VenueBase(BaseModel):
    name: str


class VenueCreate(VenueBase):
    pass


class VenueUpdate(VenueBase):
    pass


class VenueOut(VenueBase):
    id: int
    is_active: bool = True

    class Config:
        from_attributes = True
