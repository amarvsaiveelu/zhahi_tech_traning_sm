from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from uuid import UUID


class FeePaymentBase(BaseModel):
    student_id: UUID
    amount: float
    payment_date: date
    payment_mode: str = "Cash"
    month: Optional[str] = None
    year: Optional[int] = None
    notes: Optional[str] = None


class FeePaymentCreate(FeePaymentBase):
    pass


class FeePaymentResponse(FeePaymentBase):
    id: UUID
    receipt_no: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class FeeSummary(BaseModel):
    student_id: UUID
    student_name: str
    total_fees: float
    paid_fees: float
    pending_fees: float
    payment_count: int


class FeeCollectionSummary(BaseModel):
    total_collected: float
    total_pending: float
    total_students: int
    fully_paid: int
    partially_paid: int
    not_paid: int
    recent_payments: list
