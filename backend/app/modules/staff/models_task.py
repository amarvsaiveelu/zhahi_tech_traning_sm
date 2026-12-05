import uuid
from sqlalchemy import Column, String, Date, ForeignKey, Uuid, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    title = Column(String, nullable=False)
    description = Column(String, nullable=True)
    assigned_to_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=False)
    created_by_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=False)
    due_date = Column(Date, nullable=True)
    status = Column(String, nullable=False, default="PENDING")  # PENDING, COMPLETED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)
    is_ai_generated = Column(String, nullable=True, default="false")  # Optional flag

    assigned_to = relationship("Staff", back_populates="tasks")
    created_by = relationship("User")
