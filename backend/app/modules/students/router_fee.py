from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from typing import List
from uuid import UUID

from app.db.database import get_db
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions
from app.modules.students import schemas_fee, services_fee

router = APIRouter()


@router.post("/pay", response_model=schemas_fee.FeePaymentResponse)
def record_payment(
    *,
    db: Database = Depends(get_db),
    payment_in: schemas_fee.FeePaymentCreate,
    current_user: User = Depends(require_permissions(["students.create"]))
):
    return services_fee.record_payment(db, payment_in=payment_in)


@router.get("/student/{student_id}", response_model=List[schemas_fee.FeePaymentResponse])
def get_student_payments(
    *,
    db: Database = Depends(get_db),
    student_id: UUID,
    current_user: User = Depends(get_current_user)
):
    return services_fee.get_student_payments(db, student_id=student_id)


@router.get("/receipt/{receipt_no}", response_model=schemas_fee.FeePaymentResponse)
def get_receipt(
    *,
    db: Database = Depends(get_db),
    receipt_no: str,
    current_user: User = Depends(get_current_user)
):
    payment = services_fee.get_payment_by_receipt(db, receipt_no=receipt_no)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.get("/pending")
def get_pending_fees(
    *,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_fee.get_pending_fees_students(db)


@router.get("/summary")
def get_fee_summary(
    *,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_fee.get_fee_collection_summary(db)
