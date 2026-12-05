import uuid
from sqlalchemy import Column, String, Date, Time, Integer, ForeignKey, JSON, Uuid, Float, Boolean
from sqlalchemy.orm import relationship
from app.db.base import Base
from app.modules.auth.models import User
from app.modules.students.models_fee import FeePayment
from app.modules.students.models_leave import StudentLeave

class Student(Base):
    __tablename__ = "students"
    
    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True)
    name = Column(String, nullable=False, index=True)
    date_of_birth = Column(Date, nullable=False)
    mobile_no = Column(String, nullable=False, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    institute_name = Column(String, nullable=True)
    work_experience = Column(String, nullable=True)
    qualification = Column(String, nullable=True)
    year_of_completion = Column(Integer, nullable=True)
    address = Column(String, nullable=False)
    joining_date = Column(Date, nullable=False)
    batch = Column(String, nullable=False, index=True)
    mode = Column(String, nullable=False, index=True)
    course_name = Column(String, nullable=False, index=True)
    time = Column(String, nullable=True)
    duration = Column(String, nullable=True)
    actual_start_month = Column(String, nullable=True)
    actual_end_month = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    project_count = Column(Integer, nullable=True, default=0)
    english = Column(String, nullable=True)
    certificate_no = Column(String, nullable=True)
    issue_date = Column(Date, nullable=True)
    collected_date = Column(Date, nullable=True)
    proof = Column(JSON, nullable=True)

    status = Column(String, nullable=False, default="Current", index=True)
    payment_type = Column(String, nullable=False, default="monthly")
    total_fees = Column(Float, nullable=True, default=0.0)
    paid_fees = Column(Float, nullable=True, default=0.0)
    pending_fees = Column(Float, nullable=True, default=0.0)
    
    is_certificate_approved = Column(Boolean, default=False)
    resource_access_status = Column(String, default="LOCKED")

    user = relationship("User")
    fee_payments = relationship("FeePayment", back_populates="student")
    leaves = relationship("StudentLeave", back_populates="student")
