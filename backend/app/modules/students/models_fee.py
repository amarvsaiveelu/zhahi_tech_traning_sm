import uuid
from sqlalchemy import Column, String, Date, Float, Integer, ForeignKey, DateTime, Uuid
from sqlalchemy.orm import relationship
from datetime import datetime
from app.db.base import Base


class FeePayment(Base):
    __tablename__ = "fee_payments"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False, index=True)
    amount = Column(Float, nullable=False)
    payment_date = Column(Date, nullable=False)
    payment_mode = Column(String, nullable=False, default="Cash")
    receipt_no = Column(String, nullable=True, unique=True, index=True)
    month = Column(String, nullable=True)
    year = Column(Integer, nullable=True)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student", back_populates="fee_payments")
