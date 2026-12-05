from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import date
from typing import Optional
from uuid import UUID
from app.db.database import get_db
from app.modules.auth.models import User
from app.modules.staff.models import Staff
from app.modules.batches.models import Batch
from app.modules.batches import services_report, services
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


def _get_staff(db: Session, user: User) -> Staff:
    return db.query(Staff).filter(Staff.user_id == user.id).first()


@router.post("/{batch_id}/daily-report")
def create_daily_report(
    *,
    db: Session = Depends(get_db),
    batch_id: UUID,
    body: dict,
    current_user: User = Depends(get_current_user)
):
    staff = _get_staff(db, current_user)
    if not staff:
        raise HTTPException(status_code=403, detail="Staff profile not found")
    batch = services.get_batch(db, batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    if not _is_admin(current_user) and batch.staff_id != staff.id:
        raise HTTPException(status_code=403, detail="Not authorized for this batch")

    topics = body.get("topics_covered", "").strip()
    if not topics:
        raise HTTPException(status_code=400, detail="topics_covered is required")

    report_date = None
    if body.get("date"):
        from datetime import datetime as dt
        report_date = dt.strptime(body["date"], "%Y-%m-%d").date()

    report = services_report.create_report(db, batch_id=batch_id, staff_id=staff.id, topics_covered=topics, report_date=report_date)
    batch_name = batch.name
    staff_name = f"{staff.user.first_name} {staff.user.last_name}" if staff.user else "Unknown"
    return {
        "id": str(report.id),
        "batch_id": str(report.batch_id),
        "batch_name": batch_name,
        "staff_id": str(report.staff_id),
        "staff_name": staff_name,
        "date": str(report.date),
        "topics_covered": report.topics_covered,
        "created_at": str(report.created_at) if report.created_at else None,
    }


@router.get("/daily-reports")
def list_daily_reports(
    *,
    db: Session = Depends(get_db),
    batch_id: Optional[UUID] = Query(None),
    date_from: Optional[str] = Query(None),
    date_to: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user)
):
    staff_id = None
    if not _is_admin(current_user):
        staff = _get_staff(db, current_user)
        if not staff:
            return []
        staff_id = staff.id

    df = None
    dt = None
    if date_from:
        from datetime import datetime as dtx
        df = dtx.strptime(date_from, "%Y-%m-%d").date()
    if date_to:
        from datetime import datetime as dtx
        dt = dtx.strptime(date_to, "%Y-%m-%d").date()

    if batch_id:
        reports = services_report.get_reports_for_batch(db, batch_id=batch_id)
    else:
        reports = services_report.get_all_reports(db, staff_id=staff_id, date_from=df, date_to=dt)

    result = []
    for r in reports:
        batch_name = r.batch.name if r.batch else "Unknown"
        staff_name = f"{r.staff.user.first_name} {r.staff.user.last_name}" if r.staff and r.staff.user else "Unknown"
        result.append({
            "id": str(r.id),
            "batch_id": str(r.batch_id),
            "batch_name": batch_name,
            "staff_id": str(r.staff_id),
            "staff_name": staff_name,
            "date": str(r.date),
            "topics_covered": r.topics_covered,
            "created_at": str(r.created_at) if r.created_at else None,
        })
    return result


@router.delete("/daily-reports/{report_id}")
def delete_daily_report(
    *,
    db: Session = Depends(get_db),
    report_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services_report.delete_report(db, report_id)
    if not success:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"message": "Report deleted"}
