from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database
from datetime import datetime
from typing import Optional
from uuid import UUID
from app.db.database import clean_doc, clean_docs, get_db
from app.modules.auth.models import User
from app.modules.staff.models import Staff
from app.modules.batches import services_report, services
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


def _get_staff(db: Database, user: User) -> Optional[Staff]:
    staff = clean_doc(db["staff"].find_one({"user_id": str(user.id)}))
    if staff and staff.get("user_id"):
        staff["user"] = clean_doc(db["users"].find_one({"id": str(staff["user_id"])}))
    return staff


@router.post("/{batch_id}/daily-report")
def create_daily_report(
    *,
    db: Database = Depends(get_db),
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
    if not _is_admin(current_user) and str(batch.get("staff_id")) != str(staff.id):
        raise HTTPException(status_code=403, detail="Not authorized for this batch")

    topics = body.get("topics_covered", "").strip()
    if not topics:
        raise HTTPException(status_code=400, detail="topics_covered is required")

    report_date = None
    if body.get("date"):
        report_date = datetime.strptime(body["date"], "%Y-%m-%d").date()

    report = services_report.create_report(db, batch_id=batch_id, staff_id=staff.id, topics_covered=topics, report_date=report_date)
    staff_name = f"{staff.user.first_name} {staff.user.last_name}" if staff.get("user") else "Unknown"
    return {
        "id": str(report.id),
        "batch_id": str(report.batch_id),
        "batch_name": batch.name,
        "staff_id": str(report.staff_id),
        "staff_name": staff_name,
        "date": str(report.date),
        "topics_covered": report.topics_covered,
        "created_at": str(report.created_at) if report.get("created_at") else None,
    }


@router.get("/daily-reports")
def list_daily_reports(
    *,
    db: Database = Depends(get_db),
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

    df = datetime.strptime(date_from, "%Y-%m-%d").date() if date_from else None
    dt = datetime.strptime(date_to, "%Y-%m-%d").date() if date_to else None

    if batch_id:
        reports = services_report.get_reports_for_batch(db, batch_id=batch_id)
    else:
        reports = services_report.get_all_reports(db, staff_id=staff_id, date_from=df, date_to=dt)

    batches_map = {str(b["id"]): b for b in clean_docs(list(db["batches"].find()))}
    staff_map = {str(s["id"]): s for s in clean_docs(list(db["staff"].find()))}
    users_map = {str(u["id"]): u for u in clean_docs(list(db["users"].find()))}

    result = []
    for r in reports:
        b = batches_map.get(str(r.batch_id))
        s = staff_map.get(str(r.staff_id))
        u = users_map.get(str(s["user_id"])) if s and s.get("user_id") else None
        result.append({
            "id": str(r.id),
            "batch_id": str(r.batch_id),
            "batch_name": b.name if b else "Unknown",
            "staff_id": str(r.staff_id),
            "staff_name": f"{u.first_name} {u.last_name}" if u else "Unknown",
            "date": str(r.date),
            "topics_covered": r.topics_covered,
            "created_at": str(r.created_at) if r.get("created_at") else None,
        })
    return result


@router.delete("/daily-reports/{report_id}")
def delete_daily_report(
    *,
    db: Database = Depends(get_db),
    report_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services_report.delete_report(db, report_id)
    if not success:
        raise HTTPException(status_code=404, detail="Report not found")
    return {"message": "Report deleted"}
