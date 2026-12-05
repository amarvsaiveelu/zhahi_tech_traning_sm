import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Date, DateTime, ForeignKey, JSON, Uuid, Text, Boolean
from sqlalchemy.orm import relationship
from app.db.base import Base

class PlacementJob(Base):
    __tablename__ = "placement_jobs"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    company_name = Column(String, nullable=False, index=True)
    company_logo = Column(String, nullable=True)
    company_website = Column(String, nullable=True)
    company_location = Column(String, nullable=True)
    company_description = Column(Text, nullable=True)
    
    role_title = Column(String, nullable=False, index=True)
    job_type = Column(String, default="Full-time")  # Full-time, Internship-to-Job, Contract
    experience_level = Column(String, default="Fresher (0-1 Year)")
    salary_package = Column(String, nullable=True)  # e.g., "₹3.6 - ₹6.0 LPA"
    responsibilities = Column(Text, nullable=True)
    skills_required = Column(JSON, default=list)  # e.g., ["Python", "FastAPI", "React"]
    eligibility_criteria = Column(String, nullable=True)  # e.g., "Any Graduate / Final Year"
    
    application_link = Column(String, nullable=True)
    contact_phone = Column(String, nullable=True)
    contact_email = Column(String, nullable=True)
    contact_person = Column(String, nullable=True)
    
    deadline = Column(Date, nullable=True)
    status = Column(String, default="OPEN", index=True)  # OPEN, CLOSED, UPCOMING
    
    created_by_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    created_by = relationship("User")
    applications = relationship("PlacementApplication", back_populates="job", cascade="all, delete-orphan")


class PlacementApplication(Base):
    __tablename__ = "placement_applications"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    job_id = Column(Uuid(as_uuid=True), ForeignKey("placement_jobs.id"), nullable=False, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False, index=True)
    
    student_name = Column(String, nullable=True)
    student_email = Column(String, nullable=True)
    student_phone = Column(String, nullable=True)
    
    resume_url = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    
    status = Column(String, default="APPLIED", index=True)  # APPLIED, SHORTLISTED, INTERVIEW_SCHEDULED, SELECTED, REJECTED
    interview_date = Column(DateTime, nullable=True)
    remarks = Column(Text, nullable=True)
    applied_at = Column(DateTime, default=datetime.utcnow)

    job = relationship("PlacementJob", back_populates="applications")
    student = relationship("Student")
