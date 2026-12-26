from datetime import date, datetime
from typing import List
from uuid import UUID
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.batches.models_report import BatchDailyReport


def create_report(db: Database, batch_id: UUID, staff_id: UUID, topics_covered: str, report_date: date = None) -> BatchDailyReport:
    doc = to_mongo({
        "id": new_id(),
        "batch_id": str(batch_id),
        "staff_id": str(staff_id),
        "date": report_date or date.today(),
        "topics_covered": topics_covered,
        "created_at": datetime.utcnow(),
    })
    db["batch_daily_reports"].insert_one(doc)
    return clean_doc(doc)


def get_reports_for_batch(db: Database, batch_id: UUID, report_date: date = None) -> List[BatchDailyReport]:
    q: dict = {"batch_id": str(batch_id)}
    if report_date:
        q["date"] = report_date.isoformat()
    return clean_docs(list(db["batch_daily_reports"].find(q).sort("date", -1)))


def get_all_reports(db: Database, staff_id: UUID = None, date_from: date = None, date_to: date = None) -> List[BatchDailyReport]:
    q: dict = {}
    if staff_id:
        q["staff_id"] = str(staff_id)
    if date_from or date_to:
        date_q: dict = {}
        if date_from:
            date_q["$gte"] = date_from.isoformat()
        if date_to:
            date_q["$lte"] = date_to.isoformat()
        q["date"] = date_q
    return clean_docs(list(db["batch_daily_reports"].find(q).sort("date", -1)))


def delete_report(db: Database, report_id: UUID) -> bool:
    res = db["batch_daily_reports"].delete_one({"id": str(report_id)})
    return res.deleted_count > 0
