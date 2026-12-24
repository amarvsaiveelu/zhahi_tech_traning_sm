import uuid
from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, EmailStr

class EnquiryCreate(BaseModel):
    applicant_type: str = "STUDENT"  # "STUDENT" or "INTERN"
    course_or_program: str
    full_name: str
    email: EmailStr
    phone: str
    dob: Optional[str] = None
    college_or_company: Optional[str] = None
    degree_qualification: Optional[str] = None
    department: Optional[str] = None
    graduation_year: Optional[str] = None
    experience: Optional[str] = None
    address: Optional[str] = None
    start_date: Optional[str] = None
    end_month: Optional[str] = None
    aadhaar_card_url: Optional[str] = None
    student_id_proof_url: Optional[str] = None
    passport_photo_url: Optional[str] = None
    preferred_mode: Optional[str] = "Offline Classroom"
    preferred_timing: Optional[str] = "Morning"
    message: Optional[str] = None

class RegistrationSubmit(BaseModel):
    dob: Optional[str] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    payment_method: Optional[str] = "UPI / GPay"
    payment_utr_ref: Optional[str] = None
    payment_screenshot_url: Optional[str] = None
    aadhaar_card_url: Optional[str] = None
    student_id_proof_url: Optional[str] = None
    passport_photo_url: Optional[str] = None

class AdminApproveEnquiry(BaseModel):
    approved_fee_amount: float
    payment_link_or_upi: Optional[str] = "zhahitech@upi"
    admin_contact_phone: Optional[str] = "+91 81229 75751"
    admin_remarks: Optional[str] = None
    applicant_type: Optional[str] = None

class AdminProvisionAccount(BaseModel):
    username: Optional[str] = None
    password: Optional[str] = None
    batch_name: Optional[str] = "Batch-2026-A"
    program_title: Optional[str] = None
    mentor_id: Optional[str] = None

class EmailLogOut(BaseModel):
    id: uuid.UUID
    recipient_email: str
    subject: str
    email_type: str
    body_text: str
    sent_at: datetime

    class Config:
        from_attributes = True


class EmailLogCreate(BaseModel):
    recipient_email: Optional[EmailStr] = None
    subject: str
    body_text: str
    email_type: Optional[str] = "CUSTOM_ADMIN_EMAIL"
    send_live: bool = True


class EmailLogUpdate(BaseModel):
    recipient_email: Optional[EmailStr] = None
    subject: Optional[str] = None
    body_text: Optional[str] = None
    email_type: Optional[str] = None
    send_live: bool = False

class AdmissionEnquiryOut(BaseModel):
    id: uuid.UUID
    enquiry_no: str
    token: str
    applicant_type: str
    course_or_program: str
    full_name: str
    email: str
    phone: str
    college_or_company: Optional[str] = None
    degree_qualification: Optional[str] = None
    department: Optional[str] = None
    graduation_year: Optional[str] = None
    experience: Optional[str] = None
    start_date: Optional[str] = None
    end_month: Optional[str] = None
    preferred_mode: Optional[str] = None
    preferred_timing: Optional[str] = None
    message: Optional[str] = None
    
    status: str
    approved_fee_amount: Optional[float] = 0.0
    payment_link_or_upi: Optional[str] = None
    admin_contact_phone: Optional[str] = None
    admin_remarks: Optional[str] = None
    approved_at: Optional[datetime] = None

    dob: Optional[str] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None
    payment_method: Optional[str] = None
    payment_utr_ref: Optional[str] = None
    payment_screenshot_url: Optional[str] = None
    aadhaar_card_url: Optional[str] = None
    student_id_proof_url: Optional[str] = None
    passport_photo_url: Optional[str] = None
    submitted_documents_at: Optional[datetime] = None

    provisioned_user_id: Optional[uuid.UUID] = None
    provisioned_username: Optional[str] = None
    provisioned_password_clear: Optional[str] = None
    credentials_sent_at: Optional[datetime] = None

    created_at: datetime
    updated_at: Optional[datetime] = None

    email_logs: List[EmailLogOut] = []

    class Config:
        from_attributes = True
