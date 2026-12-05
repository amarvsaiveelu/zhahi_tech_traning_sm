import uuid
from sqlalchemy import Column, String, Time, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.db.base import Base


class BatchSchedule(Base):
    __tablename__ = "batch_schedules"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=False, index=True)
    day_of_week = Column(String, nullable=False)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    subject = Column(String, nullable=False)
    staff_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    room = Column(String, nullable=True)

    batch = relationship("Batch", back_populates="schedules")
    trainer = relationship("Staff")
