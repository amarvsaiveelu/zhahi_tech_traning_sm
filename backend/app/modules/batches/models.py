import uuid
from sqlalchemy import Column, String, Date, Boolean, Integer, ForeignKey, Uuid, Table
from sqlalchemy.orm import relationship
from app.db.base import Base

# Junction table for batch-student enrollment
batch_student = Table(
    "batch_students",
    Base.metadata,
    Column("batch_id", Uuid(as_uuid=True), ForeignKey("batches.id"), primary_key=True),
    Column("student_id", Uuid(as_uuid=True), ForeignKey("students.id"), primary_key=True),
)

class Batch(Base):
    __tablename__ = "batches"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String, nullable=False, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False)
    staff_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    max_students = Column(Integer, default=30)
    is_active = Column(Boolean, default=True)

    course = relationship("Course", back_populates="batches")
    trainer = relationship("Staff", back_populates="batches")
    students = relationship("Student", secondary=batch_student, backref="batches")
    attendances = relationship("Attendance", back_populates="batch")
    schedules = relationship("BatchSchedule", back_populates="batch")
