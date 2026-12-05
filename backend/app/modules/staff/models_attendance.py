import uuid
from sqlalchemy import Column, String, Date, Time, DateTime, Integer, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class StaffAttendance(Base):
    __tablename__ = "staff_attendance"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    staff_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=False, index=True)
    date = Column(Date, nullable=False, index=True)
    login_time = Column(DateTime, nullable=True)
    logout_time = Column(DateTime, nullable=True)
    status = Column(String, nullable=False, default="Present")
    minutes_late = Column(Integer, default=0)
    notes = Column(String, nullable=True)

    staff = relationship("Staff", back_populates="attendances")


class StaffPreference(Base):
    __tablename__ = "staff_preferences"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    staff_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), unique=True, nullable=False, index=True)
    preferred_login_time = Column(Time, nullable=False)
    preferred_logout_time = Column(Time, nullable=False)
    updated_by = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    staff = relationship("Staff", back_populates="preference")
