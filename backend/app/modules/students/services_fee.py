from typing import Optional, List
from datetime import date, datetime
from pymongo.database import Database
from fastapi import HTTPException

from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.students.models_fee import FeePayment
from app.modules.students.schemas_fee import FeePaymentCreate


def _generate_receipt_no(db: Database) -> str:
    today = date.today().strftime("%Y%m%d")
    count = db["fee_payments"].count_documents({"receipt_no": {"$regex": f"^REC-{today}-"}})
    return f"REC-{today}-{count + 1:03d}"


def record_payment(db: Database, payment_in: FeePaymentCreate) -> FeePayment:
    sid = str(payment_in.student_id)
    student = clean_doc(db["students"].find_one({"id": sid}))
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    receipt_no = _generate_receipt_no(db)
    payment_doc = to_mongo({
        "id": new_id(),
        "student_id": sid,
        "amount": payment_in.amount,
        "payment_date": payment_in.payment_date,
        "payment_mode": payment_in.payment_mode,
        "receipt_no": receipt_no,
        "month": payment_in.month,
        "year": payment_in.year,
        "notes": payment_in.notes,
        "created_at": datetime.utcnow(),
    })
    db["fee_payments"].insert_one(payment_doc)

    new_paid = (student.get("paid_fees") or 0.0) + payment_in.amount
    new_pending = max((student.get("total_fees") or 0.0) - new_paid, 0.0)
    db["students"].update_one(
        {"id": sid},
        {"$set": {"paid_fees": new_paid, "pending_fees": new_pending}},
    )
    return clean_doc(payment_doc)


def get_student_payments(db: Database, student_id) -> List[FeePayment]:
    return clean_docs(list(
        db["fee_payments"].find({"student_id": str(student_id)}).sort("payment_date", -1)
    ))


def get_payment_by_receipt(db: Database, receipt_no: str) -> Optional[FeePayment]:
    return clean_doc(db["fee_payments"].find_one({"receipt_no": receipt_no}))


def get_pending_fees_students(db: Database) -> List[dict]:
    students = clean_docs(list(db["students"].find({"pending_fees": {"$gt": 0}})))
    result = []
    for s in students:
        sid = str(s["id"])
        payment_count = db["fee_payments"].count_documents({"student_id": sid})
        result.append({
            "student_id": sid,
            "name": s["name"],
            "email": s["email"],
            "course_name": s["course_name"],
            "batch": s["batch"],
            "total_fees": s.get("total_fees") or 0.0,
            "paid_fees": s.get("paid_fees") or 0.0,
            "pending_fees": s.get("pending_fees") or 0.0,
            "payment_count": payment_count,
        })
    return result


def get_fee_collection_summary(db: Database) -> dict:
    total_students = db["students"].count_documents({})
    fully_paid = db["students"].count_documents({"pending_fees": {"$lte": 0}, "total_fees": {"$gt": 0}})
    not_paid = db["students"].count_documents({"paid_fees": 0})
    partially_paid = total_students - fully_paid - not_paid

    collected_agg = list(db["fee_payments"].aggregate([{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]))
    total_collected = float(collected_agg[0]["total"]) if collected_agg else 0.0

    pending_agg = list(db["students"].aggregate([{"$group": {"_id": None, "total": {"$sum": {"$ifNull": ["$pending_fees", 0.0]}}}}]))
    total_pending_result = float(pending_agg[0]["total"]) if pending_agg else 0.0

    recent = clean_docs(list(db["fee_payments"].find().sort("created_at", -1).limit(10)))
    recent_payments = []
    for p in recent:
        student = clean_doc(db["students"].find_one({"id": str(p["student_id"])}))
        recent_payments.append({
            "receipt_no": p.get("receipt_no"),
            "student_name": student["name"] if student else "Unknown",
            "amount": p["amount"],
            "payment_date": str(p["payment_date"]),
            "payment_mode": p["payment_mode"],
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
