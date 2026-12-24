import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, DateTime, Text, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.db.base import Base

class AdmissionEnquiry(Base):
    __tablename__ = "admission_enquiries"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    enquiry_no = Column(String, unique=True, index=True, nullable=False)
    token = Column(String, unique=True, index=True, nullable=False)
    applicant_type = Column(String, nullable=False, default="STUDENT", index=True)  # "STUDENT" or "INTERN"
    course_or_program = Column(String, nullable=False)
    full_name = Column(String, nullable=False)
    email = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=False, index=True)
    college_or_company = Column(String, nullable=True)
    degree_qualification = Column(String, nullable=True)
    department = Column(String, nullable=True)
    graduation_year = Column(String, nullable=True)
    experience = Column(Text, nullable=True)
    start_date = Column(String, nullable=True)
    end_month = Column(String, nullable=True)
    preferred_mode = Column(String, nullable=True, default="Offline Classroom")
    preferred_timing = Column(String, nullable=True, default="Morning")
    message = Column(Text, nullable=True)

    # Stage 1: Admin Review & Fee Approval
    status = Column(String, nullable=False, default="NEW", index=True)
    # Statuses: NEW, APPROVED_PENDING_PAYMENT, PAYMENT_SUBMITTED, ENROLLED_ACTIVE, REJECTED
    approved_fee_amount = Column(Float, nullable=True, default=0.0)
    payment_link_or_upi = Column(String, nullable=True)
    admin_contact_phone = Column(String, nullable=True)
    admin_remarks = Column(Text, nullable=True)
    approved_at = Column(DateTime, nullable=True)

    # Stage 2: Applicant Registration & Document Submission
    dob = Column(String, nullable=True)
    gender = Column(String, nullable=True)
    address = Column(Text, nullable=True)
    guardian_name = Column(String, nullable=True)
    guardian_phone = Column(String, nullable=True)
    payment_method = Column(String, nullable=True)
    payment_utr_ref = Column(String, nullable=True)
    payment_screenshot_url = Column(String, nullable=True)
    aadhaar_card_url = Column(String, nullable=True)
    student_id_proof_url = Column(String, nullable=True)
    passport_photo_url = Column(String, nullable=True)
    submitted_documents_at = Column(DateTime, nullable=True)

    # Stage 3: Provisioned User Account & Credentials
    provisioned_user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    provisioned_username = Column(String, nullable=True)
    provisioned_password_clear = Column(String, nullable=True)
    credentials_sent_at = Column(DateTime, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    provisioned_user = relationship("User", foreign_keys=[provisioned_user_id])
    email_logs = relationship("AdmissionEmailLog", back_populates="enquiry", cascade="all, delete-orphan", order_by="desc(AdmissionEmailLog.sent_at)")


class AdmissionEmailLog(Base):
    __tablename__ = "admission_email_logs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    enquiry_id = Column(Uuid(as_uuid=True), ForeignKey("admission_enquiries.id", ondelete="CASCADE"), nullable=False, index=True)
    recipient_email = Column(String, nullable=False)
    subject = Column(String, nullable=False)
    email_type = Column(String, nullable=False)  # "ENQUIRY_ACK", "PAYMENT_LINK_APPROVAL", "CREDENTIALS_PROVISIONED"
    body_text = Column(Text, nullable=False)
    sent_at = Column(DateTime, default=datetime.utcnow)

    enquiry = relationship("AdmissionEnquiry", back_populates="email_logs")


def get_admission_photo_url(db, user_id=None, email: str | None = None) -> str | None:
    """Return the latest uploaded passport_photo_url for a provisioned user or email."""
    from sqlalchemy import func

    if user_id:
        match = (
            db.query(AdmissionEnquiry.passport_photo_url)
            .filter(
                AdmissionEnquiry.provisioned_user_id == user_id,
                AdmissionEnquiry.passport_photo_url.isnot(None),
                AdmissionEnquiry.passport_photo_url != "",
            )
            .order_by(AdmissionEnquiry.created_at.desc())
            .first()
        )
        if match and match[0]:
            return match[0]

    if email:
        match = (
            db.query(AdmissionEnquiry.passport_photo_url)
            .filter(
                func.lower(AdmissionEnquiry.email) == email.strip().lower(),
                AdmissionEnquiry.passport_photo_url.isnot(None),
                AdmissionEnquiry.passport_photo_url != "",
            )
            .order_by(AdmissionEnquiry.created_at.desc())
            .first()
        )
        if match and match[0]:
            return match[0]

    return None
