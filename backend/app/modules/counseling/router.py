import math
import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.api.dependencies import require_roles
from app.core.email import send_realtime_email
from app.db.database import get_db
from app.modules.auth.models import User
from app.modules.counseling import models, schemas

router = APIRouter()


def _generate_unique_enquiry_no(db: Session) -> str:
    year = datetime.utcnow().year
    prefix = f"ZH-CNS-{year}-"
    last_record = (
        db.query(models.CounselingEnquiry.enquiry_no)
        .filter(models.CounselingEnquiry.enquiry_no.like(f"{prefix}%"))
        .order_by(desc(models.CounselingEnquiry.enquiry_no))
        .first()
    )
    next_num = 1001
    if last_record and last_record[0]:
        try:
            next_num = int(last_record[0].split("-")[-1]) + 1
        except ValueError:
            next_num = db.query(models.CounselingEnquiry).count() + 1001

    candidate = f"{prefix}{next_num}"
    while db.query(models.CounselingEnquiry.id).filter(models.CounselingEnquiry.enquiry_no == candidate).first():
        next_num += 1
        candidate = f"{prefix}{next_num}"
    return candidate


@router.post("/enquire", response_model=schemas.CounselingOut)
def create_counseling_enquiry(
    payload: schemas.CounselingCreate,
    db: Session = Depends(get_db),
):
    """
    Public endpoint: Submit a Book Free Counseling request.
    """
    enquiry_no = _generate_unique_enquiry_no(db)
    enquiry = models.CounselingEnquiry(
        enquiry_no=enquiry_no,
        full_name=payload.full_name,
        email=str(payload.email).strip().lower(),
        phone=payload.phone,
        status="New",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    send_realtime_email(
        enquiry.email,
        f"Free Career Counseling Request Confirmed – Zhahi Tech ({enquiry.enquiry_no})",
        (
            f"Dear {enquiry.full_name},\n\n"
            f"Thank you for booking a Free Career Counseling session with Zhahi Tech Training!\n"
            f"Your Counseling Enquiry ID is: {enquiry.enquiry_no}.\n\n"
            f"Our career counselor will contact you shortly on {enquiry.phone}.\n\n"
            f"Warm regards,\nZhahi Tech Training, Theni"
        ),
    )
    return enquiry


@router.get("/", response_model=schemas.CounselingPaginatedOut)
def list_counseling_enquiries(
    search: Optional[str] = None,
    status: Optional[str] = None,
    date_filter: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    """
    Admin & HR: List counseling enquiries with search, status filter, date filter, and pagination.
    """
    query = db.query(models.CounselingEnquiry)

    if status and status != "ALL":
        query = query.filter(models.CounselingEnquiry.status == status)

    if date_filter:
        try:
            parsed_date = date.fromisoformat(date_filter)
            start_dt = datetime.combine(parsed_date, datetime.min.time())
            end_dt = start_dt + timedelta(days=1)
            query = query.filter(
                models.CounselingEnquiry.created_at >= start_dt,
                models.CounselingEnquiry.created_at < end_dt,
            )
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    if search and search.strip():
        s = f"%{search.strip()}%"
        query = query.filter(
            (models.CounselingEnquiry.full_name.ilike(s))
            | (models.CounselingEnquiry.email.ilike(s))
            | (models.CounselingEnquiry.phone.ilike(s))
            | (models.CounselingEnquiry.enquiry_no.ilike(s))
        )

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    offset = (page - 1) * page_size
    items = (
        query.order_by(desc(models.CounselingEnquiry.created_at))
        .offset(offset)
        .limit(page_size)
        .all()
    )

    # Aggregate counts across all counseling enquiries
    status_counts_raw = (
        db.query(models.CounselingEnquiry.status, func.count(models.CounselingEnquiry.id))
        .group_by(models.CounselingEnquiry.status)
        .all()
    )
    counts_map = {st: cnt for st, cnt in status_counts_raw}
    stats = {
        "total": sum(counts_map.values()),
        "New": counts_map.get("New", 0),
        "Contacted": counts_map.get("Contacted", 0),
        "Follow-up Required": counts_map.get("Follow-up Required", 0),
        "Counseling Completed": counts_map.get("Counseling Completed", 0),
        "Converted to Admission": counts_map.get("Converted to Admission", 0),
        "Closed": counts_map.get("Closed", 0),
    }

    return schemas.CounselingPaginatedOut(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        stats=stats,
    )


@router.get("/{enquiry_id}", response_model=schemas.CounselingOut)
def get_counseling_enquiry(
    enquiry_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    enquiry = db.query(models.CounselingEnquiry).filter(models.CounselingEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")
    return enquiry


@router.patch("/{enquiry_id}", response_model=schemas.CounselingOut)
def update_counseling_enquiry(
    enquiry_id: uuid.UUID,
    payload: schemas.CounselingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    enquiry = db.query(models.CounselingEnquiry).filter(models.CounselingEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")

    if payload.full_name is not None:
        enquiry.full_name = payload.full_name
    if payload.email is not None:
        enquiry.email = str(payload.email).strip().lower()
    if payload.phone is not None:
        enquiry.phone = payload.phone
    if payload.status is not None:
        enquiry.status = payload.status
    if payload.notes is not None:
        enquiry.notes = payload.notes

    enquiry.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(enquiry)
    return enquiry


@router.delete("/{enquiry_id}")
def delete_counseling_enquiry(
    enquiry_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    enquiry = db.query(models.CounselingEnquiry).filter(models.CounselingEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")

    db.delete(enquiry)
    db.commit()
    return {"message": "Counseling enquiry deleted successfully"}
