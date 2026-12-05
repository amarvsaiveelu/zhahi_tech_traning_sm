from datetime import date
from typing import List, Optional
from uuid import UUID
from sqlalchemy.orm import Session
from app.modules.batches.models_report import BatchDailyReport
from app.modules.batches.models import Batch
from app.modules.staff.models import Staff


def create_report(db: Session, batch_id: UUID, staff_id: UUID, topics_covered: str, report_date: date = None) -> BatchDailyReport:
    report = BatchDailyReport(
        batch_id=batch_id,
        staff_id=staff_id,
        date=report_date or date.today(),
        topics_covered=topics_covered,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def get_reports_for_batch(db: Session, batch_id: UUID, report_date: date = None) -> List[BatchDailyReport]:
    q = db.query(BatchDailyReport).filter(BatchDailyReport.batch_id == batch_id)
    if report_date:
        q = q.filter(BatchDailyReport.date == report_date)
    return q.order_by(BatchDailyReport.date.desc()).all()


def get_all_reports(db: Session, staff_id: UUID = None, date_from: date = None, date_to: date = None) -> List[BatchDailyReport]:
    q = db.query(BatchDailyReport)
    if staff_id:
        q = q.filter(BatchDailyReport.staff_id == staff_id)
    if date_from:
        q = q.filter(BatchDailyReport.date >= date_from)
    if date_to:
        q = q.filter(BatchDailyReport.date <= date_to)
    return q.order_by(BatchDailyReport.date.desc()).all()


def delete_report(db: Session, report_id: UUID) -> bool:
    report = db.query(BatchDailyReport).filter(BatchDailyReport.id == report_id).first()
    if not report:
        return False
    db.delete(report)
    db.commit()
    return True
