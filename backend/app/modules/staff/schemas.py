from pydantic import BaseModel, EmailStr, field_validator
from datetime import date
from typing import Optional
from uuid import UUID

class UserOut(BaseModel):
    id: UUID
    email: str
    first_name: str
    last_name: str
    class Config:
        from_attributes = True

class StaffBase(BaseModel):
    employee_id: Optional[str] = ""
    department: str
    designation: str
    qualification: str
    join_date: Optional[date] = None
    contact_number: str
    profile_image: Optional[str] = None

    @field_validator("join_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

class StaffCreate(StaffBase):
    email: EmailStr
    password: str
    first_name: str
    last_name: str

class StaffUpdate(BaseModel):
    employee_id: Optional[str] = None
    department: Optional[str] = None
    designation: Optional[str] = None
    qualification: Optional[str] = None
    join_date: Optional[date] = None
    contact_number: Optional[str] = None
    profile_image: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None

    @field_validator("join_date", mode="before")
    @classmethod
    def empty_date_to_none(cls, v):
        if v == "" or v is None:
            return None
        return v

class Staff(StaffBase):
    id: UUID
    user_id: UUID
    user: Optional[UserOut] = None
    class Config:
        from_attributes = True
