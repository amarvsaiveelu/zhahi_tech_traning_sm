import uuid
from sqlalchemy import Column, String, Date, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.db.base import Base
from app.modules.auth.models import User

class Staff(Base):
    __tablename__ = "staff"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True)
    employee_id = Column(String, unique=True, index=True, nullable=False)
    department = Column(String, nullable=False)
    designation = Column(String, nullable=False)
    qualification = Column(String, nullable=False)
    join_date = Column(Date, nullable=False)
    contact_number = Column(String, nullable=False)
    profile_image = Column(String, nullable=True)

    user = relationship("User")
    batches = relationship("Batch", back_populates="trainer")
    tasks = relationship("Task", back_populates="assigned_to")
    attendances = relationship("StaffAttendance", back_populates="staff")
    preference = relationship("StaffPreference", back_populates="staff", uselist=False)
