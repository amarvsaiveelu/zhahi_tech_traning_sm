from typing import Optional, List
from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi import HTTPException

from app.modules.students.models_fee import FeePayment
from app.modules.students.models import Student
from app.modules.students.schemas_fee import FeePaymentCreate, FeeCollectionSummary


def _generate_receipt_no(db: Session) -> str:
    today = date.today().strftime("%Y%m%d")
    count = db.query(FeePayment).filter(
        FeePayment.receipt_no.like(f"REC-{today}-%")
    ).count()
    return f"REC-{today}-{count + 1:03d}"


def record_payment(db: Session, payment_in: FeePaymentCreate) -> FeePayment:
    student = db.query(Student).filter(Student.id == payment_in.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    receipt_no = _generate_receipt_no(db)

    payment = FeePayment(
        student_id=payment_in.student_id,
        amount=payment_in.amount,
        payment_date=payment_in.payment_date,
        payment_mode=payment_in.payment_mode,
        receipt_no=receipt_no,
        month=payment_in.month,
        year=payment_in.year,
        notes=payment_in.notes,
    )
    db.add(payment)

    student.paid_fees = (student.paid_fees or 0.0) + payment_in.amount
    student.pending_fees = max((student.total_fees or 0.0) - student.paid_fees, 0.0)
    db.add(student)

    db.commit()
    db.refresh(payment)
    return payment


def get_student_payments(db: Session, student_id) -> List[FeePayment]:
    return db.query(FeePayment).filter(
        FeePayment.student_id == student_id
    ).order_by(FeePayment.payment_date.desc()).all()


def get_payment_by_receipt(db: Session, receipt_no: str) -> Optional[FeePayment]:
    return db.query(FeePayment).filter(FeePayment.receipt_no == receipt_no).first()


def get_pending_fees_students(db: Session) -> List[dict]:
    students = db.query(Student).filter(Student.pending_fees > 0).all()
    result = []
    for s in students:
        payment_count = db.query(FeePayment).filter(FeePayment.student_id == s.id).count()
        result.append({
            "student_id": str(s.id),
            "name": s.name,
            "email": s.email,
            "course_name": s.course_name,
            "batch": s.batch,
            "total_fees": s.total_fees or 0.0,
            "paid_fees": s.paid_fees or 0.0,
            "pending_fees": s.pending_fees or 0.0,
            "payment_count": payment_count,
        })
    return result


def get_fee_collection_summary(db: Session) -> dict:
    total_students = db.query(Student).count()
    fully_paid = db.query(Student).filter(Student.pending_fees <= 0, Student.total_fees > 0).count()
    not_paid = db.query(Student).filter(Student.paid_fees == 0).count()
    partially_paid = total_students - fully_paid - not_paid

    total_collected = db.query(func.coalesce(func.sum(FeePayment.amount), 0.0)).scalar()
    total_pending_result = db.query(func.coalesce(func.sum(Student.pending_fees), 0.0)).scalar()

    recent = db.query(FeePayment).order_by(FeePayment.created_at.desc()).limit(10).all()
    recent_payments = []
    for p in recent:
        student = db.query(Student).filter(Student.id == p.student_id).first()
        recent_payments.append({
            "receipt_no": p.receipt_no,
            "student_name": student.name if student else "Unknown",
            "amount": p.amount,
            "payment_date": str(p.payment_date),
            "payment_mode": p.payment_mode,
        })

    return {
        "total_collected": total_collected,
        "total_pending": total_pending_result,
        "total_students": total_students,
        "fully_paid": fully_paid,
        "partially_paid": partially_paid,
        "not_paid": not_paid,
        "recent_payments": recent_payments,
    }
