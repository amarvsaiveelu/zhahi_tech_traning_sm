import uuid
from sqlalchemy import Column, Date, String, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.db.base import Base

class Attendance(Base):
    __tablename__ = "attendances"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=False)
    date = Column(Date, nullable=False)
    status = Column(String, nullable=False, default="PRESENT")  # PRESENT, ABSENT, LATE

    batch = relationship("Batch", back_populates="attendances")
    student = relationship("Student")
