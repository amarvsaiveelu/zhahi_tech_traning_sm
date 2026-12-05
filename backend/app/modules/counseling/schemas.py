import re
import uuid
from typing import Optional, List, Dict
from datetime import datetime
from pydantic import BaseModel, EmailStr, field_validator

ALLOWED_COUNSELING_STATUSES = [
    "New",
    "Contacted",
    "Follow-up Required",
    "Counseling Completed",
    "Converted to Admission",
    "Closed",
]


def _validate_phone(value: str) -> str:
    cleaned = value.strip()
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) < 7 or len(digits) > 15:
        raise ValueError("Please enter a valid phone number (7 to 15 digits).")
    if not re.match(r"^[+\d\s\-()]+$", cleaned):
        raise ValueError("Phone number contains invalid characters.")
    return cleaned


class CounselingCreate(BaseModel):
    full_name: str
    email: EmailStr
    phone: str

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        return _validate_phone(v)


class CounselingUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        return _validate_phone(v)

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if v not in ALLOWED_COUNSELING_STATUSES:
            raise ValueError(f"Invalid status. Must be one of: {', '.join(ALLOWED_COUNSELING_STATUSES)}")
        return v


class CounselingOut(BaseModel):
    id: uuid.UUID
    enquiry_no: str
    full_name: str
    email: str
    phone: str
    status: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CounselingPaginatedOut(BaseModel):
    items: List[CounselingOut]
    total: int
    page: int
    page_size: int
    total_pages: int
    stats: Dict[str, int]
