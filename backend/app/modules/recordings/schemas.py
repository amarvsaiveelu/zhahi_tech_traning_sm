from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from uuid import UUID

class RecordingCreate(BaseModel):
    course_id: Optional[int] = None
    course_name: str
    session_number: Optional[int] = 1
    title: str
    description: Optional[str] = None
    video_url: str
    duration: Optional[str] = "45 Mins"
    thumbnail_url: Optional[str] = None

class RecordingUpdate(BaseModel):
    course_id: Optional[int] = None
    course_name: Optional[str] = None
    session_number: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    video_url: Optional[str] = None
    duration: Optional[str] = None
    thumbnail_url: Optional[str] = None
    is_active: Optional[bool] = None

class RecordingOut(BaseModel):
    id: UUID
    course_id: Optional[int] = None
    course_name: str
    session_number: int
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    duration: str
    thumbnail_url: Optional[str] = None
    is_locked: Optional[bool] = False
    created_at: datetime

    class Config:
        from_attributes = True

class SendQRPayload(BaseModel):
    qr_code_url: Optional[str] = None
    qr_notes: Optional[str] = "Scan QR to pay ₹500 via Google Pay / PhonePe / Paytm UPI. After payment, submit your UTR & screenshot."

class SubmitPaymentPayload(BaseModel):
    payment_utr: str
    payment_screenshot: Optional[str] = None

class ApproveRejectPayload(BaseModel):
    admin_notes: Optional[str] = None

class RejectPayload(BaseModel):
    reason: str

class SubscriptionRequestOut(BaseModel):
    id: UUID
    student_id: UUID
    user_id: UUID
    student_name: str
    student_email: str
    course_name: Optional[str] = None
    amount: float
    status: str
    qr_code_url: Optional[str] = None
    qr_notes: Optional[str] = None
    payment_utr: Optional[str] = None
    payment_screenshot: Optional[str] = None
    payment_submitted_at: Optional[datetime] = None
    admin_notes: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
