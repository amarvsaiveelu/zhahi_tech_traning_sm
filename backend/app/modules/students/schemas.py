from pydantic import BaseModel, EmailStr, ConfigDict, field_validator
from datetime import date
from typing import Optional, Dict, List, Any
from uuid import UUID

from app.modules.auth.schemas import User

class StudentBase(BaseModel):
    model_config = ConfigDict(extra='ignore')
    name: str
    date_of_birth: Optional[date] = None
    mobile_no: str
    email: EmailStr
    institute_name: Optional[str] = None
    work_experience: Optional[str] = None
    qualification: Optional[str] = None
    year_of_completion: Optional[int] = None
    address: str
    joining_date: Optional[date] = None
    batch: str
    mode: str
    course_name: str
    time: Optional[str] = None
    duration: Optional[str] = None
    actual_start_month: Optional[str] = None
    actual_end_month: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    project_count: Optional[int] = None
    english: Optional[str] = None
    certificate_no: Optional[str] = None
    issue_date: Optional[date] = None
    collected_date: Optional[date] = None
    proof: Optional[Dict[str, Any]] = None
    status: Optional[str] = "Current"
    payment_type: Optional[str] = "monthly"
    total_fees: Optional[float] = 0.0
    paid_fees: Optional[float] = 0.0
    pending_fees: Optional[float] = 0.0

    @field_validator("date_of_birth", "joining_date", "issue_date", "collected_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("year_of_completion", "project_count", mode="before")
    @classmethod
    def empty_int_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("time", mode="before")
    @classmethod
    def normalize_time(cls, v):
        if v == "" or v is None:
            return None
        return v

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    model_config = ConfigDict(extra='ignore')
    name: Optional[str] = None
    date_of_birth: Optional[date] = None
    mobile_no: Optional[str] = None
    email: Optional[EmailStr] = None
    institute_name: Optional[str] = None
    work_experience: Optional[str] = None
    qualification: Optional[str] = None
    year_of_completion: Optional[int] = None
    address: Optional[str] = None
    joining_date: Optional[date] = None
    batch: Optional[str] = None
    mode: Optional[str] = None
    course_name: Optional[str] = None
    time: Optional[str] = None
    duration: Optional[str] = None
    actual_start_month: Optional[str] = None
    actual_end_month: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    project_count: Optional[int] = None
    english: Optional[str] = None
    certificate_no: Optional[str] = None
    issue_date: Optional[date] = None
    collected_date: Optional[date] = None
    proof: Optional[Dict[str, Any]] = None
    status: Optional[str] = None
    payment_type: Optional[str] = None
    total_fees: Optional[float] = None
    paid_fees: Optional[float] = None
    pending_fees: Optional[float] = None

    @field_validator("date_of_birth", "joining_date", "issue_date", "collected_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("year_of_completion", "project_count", mode="before")
    @classmethod
    def empty_int_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

    @field_validator("time", mode="before")
    @classmethod
    def normalize_time(cls, v):
        if v == "" or v is None:
            return None
        return v

class StudentInDBBase(StudentBase):
    id: UUID
    user_id: UUID
    user: Optional[User] = None

    class Config:
        from_attributes = True

class StudentResponse(StudentInDBBase):
    pass
