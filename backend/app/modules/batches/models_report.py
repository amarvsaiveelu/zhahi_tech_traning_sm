import uuid
from datetime import datetime
from sqlalchemy import Column, String, Date, DateTime, Text, ForeignKey, Uuid
from sqlalchemy.orm import relationship
from app.db.base import Base


class BatchDailyReport(Base):
    __tablename__ = "batch_daily_reports"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=False)
    staff_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=False)
    date = Column(Date, nullable=False)
    topics_covered = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    batch = relationship("Batch")
    staff = relationship("Staff")
