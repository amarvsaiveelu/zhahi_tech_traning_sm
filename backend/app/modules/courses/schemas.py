from pydantic import BaseModel
from typing import Optional

class CourseBase(BaseModel):
    name: str
    description: Optional[str] = None
    duration_weeks: int
    fees: float
    offer_fees: Optional[float] = 0.0
    final_fees: Optional[float] = 0.0
    is_active: Optional[bool] = True

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    duration_weeks: Optional[int] = None
    fees: Optional[float] = None
    offer_fees: Optional[float] = None
    final_fees: Optional[float] = None
    is_active: Optional[bool] = None

class Course(CourseBase):
    id: int
    class Config:
        from_attributes = True
