import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, ForeignKey, Uuid, Float, Boolean, Text
from sqlalchemy.orm import relationship
from app.db.base import Base

class CourseRecording(Base):
    __tablename__ = "course_recordings"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    course_id = Column(Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True)
    course_name = Column(String, nullable=False, index=True)
    session_number = Column(Integer, default=1)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    video_url = Column(String, nullable=False)
    duration = Column(String, default="45 Mins")
    thumbnail_url = Column(String, nullable=True)
    uploaded_by_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    course = relationship("Course")
    uploaded_by = relationship("User")


class VideoSubscriptionRequest(Base):
    __tablename__ = "video_subscription_requests"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    student_name = Column(String, nullable=False)
    student_email = Column(String, nullable=False, index=True)
    course_name = Column(String, nullable=True)
    amount = Column(Float, default=500.0)
    status = Column(String, default="REQUESTED", index=True)  # REQUESTED, QR_SENT, PAYMENT_SUBMITTED, APPROVED, REJECTED
    qr_code_url = Column(String, nullable=True)
    qr_notes = Column(Text, nullable=True)
    payment_utr = Column(String, nullable=True)
    payment_screenshot = Column(String, nullable=True)
    payment_submitted_at = Column(DateTime, nullable=True)
    admin_notes = Column(Text, nullable=True)
    approved_by = Column(String, nullable=True)
    approved_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    student = relationship("Student")
    user = relationship("User")
