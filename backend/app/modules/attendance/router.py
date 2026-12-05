from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from datetime import date
from typing import Any, List, Optional
from uuid import UUID
from app.db.database import get_db
from app.modules.attendance import schemas, services
from app.modules.batches.models import Batch
from app.modules.staff.models import Staff
from app.modules.auth.models import User
from app.api.dependencies import get_current_user

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


def _verify_batch_access(db: Session, user: User, batch_id: UUID):
    if _is_admin(user):
        return
    staff = db.query(Staff).filter(Staff.user_id == user.id).first()
    if not staff:
        raise HTTPException(status_code=403, detail="Not authorized")
    batch = db.query(Batch).filter(Batch.id == batch_id, Batch.staff_id == staff.id).first()
    if not batch:
        raise HTTPException(status_code=403, detail="Not authorized for this batch")


@router.post("/mark")
def mark_attendance(
    *,
    db: Session = Depends(get_db),
    attendance_in: schemas.AttendanceCreate,
    current_user: User = Depends(get_current_user)
):
    _verify_batch_access(db, current_user, attendance_in.batch_id)
    records = services.mark_attendance(db, attendance_in=attendance_in)
    return {"message": f"Attendance marked for {len(records)} students"}


@router.get("/batch/{batch_id}")
def get_attendance(
    *,
    db: Session = Depends(get_db),
    batch_id: UUID,
    date: date,
    current_user: User = Depends(get_current_user)
):
    return services.get_attendance_summary(db, batch_id=batch_id, att_date=date)


@router.get("/batch/{batch_id}/month")
def get_monthly_attendance(
    *,
    db: Session = Depends(get_db),
    batch_id: UUID,
    year: int = Query(..., description="Year e.g. 2025"),
    month: int = Query(..., description="Month 1-12"),
    current_user: User = Depends(get_current_user)
):
    """Get full month attendance matrix for a batch — rows=students, cols=days."""
    _verify_batch_access(db, current_user, batch_id)
    return services.get_monthly_attendance(db, batch_id=batch_id, year=year, month=month)


@router.put("/update")
def update_attendance(
    *,
    db: Session = Depends(get_db),
    body: schemas.AttendanceUpdate,
    current_user: User = Depends(get_current_user)
):
    """Update (or create) a single attendance record."""
    _verify_batch_access(db, current_user, body.batch_id)
    record = services.upsert_attendance(db, student_id=body.student_id, batch_id=body.batch_id, att_date=body.date, status=body.status)
    return {"id": str(record.id), "status": record.status}


@router.post("/bulk-upload")
def bulk_upload_attendance(
    *,
    db: Session = Depends(get_db),
    file: UploadFile = File(...),
    batch_id: str = Form(...),
    year: Optional[int] = Form(None),
    month: Optional[int] = Form(None),
    current_user: User = Depends(get_current_user)
):
    """Upload an Excel file with attendance data (rows=students, cols=dates)."""
    if not file.filename or not (file.filename.endswith(".xlsx") or file.filename.endswith(".xls")):
        raise HTTPException(status_code=400, detail="Only .xlsx / .xls files are accepted")
    contents = file.file.read()
    result = services.bulk_upload_attendance(
        db, file_bytes=contents, batch_id=batch_id,
        filename=file.filename,
        default_year=year, default_month=month
    )
    return result


@router.get("/export/batch/{batch_id}")
def export_attendance(
    *,
    db: Session = Depends(get_db),
    batch_id: UUID,
    year: int = Query(None),
    month: int = Query(None),
    date: date = Query(None),
    current_user: User = Depends(get_current_user)
):
    import io
    import calendar
    from fastapi.responses import StreamingResponse

    if year and month:
        # Export full month
        data = services.get_monthly_attendance(db, batch_id=batch_id, year=year, month=month)
        if not data:
            raise HTTPException(status_code=404, detail="No data found")

        _, num_days = calendar.monthrange(year, month)
        days = list(range(1, num_days + 1))
        month_name = calendar.month_name[month]

        output = io.StringIO()
        header = "Student Name,Email," + ",".join(f"{month_name[:3]}-{d}" for d in days) + ",Present,Absent,OD\n"
        output.write(header)

        for student in data["students"]:
            row_statuses = [student["days"].get(str(d), "") for d in days]
            present = sum(1 for s in row_statuses if s == "PRESENT")
            absent = sum(1 for s in row_statuses if s == "ABSENT")
            od = sum(1 for s in row_statuses if s == "OD")
            row = f"{student['name']},{student.get('email','')}," + ",".join(row_statuses) + f",{present},{absent},{od}\n"
            output.write(row)

        filename = f"Attendance_{batch_id}_{year}_{month:02d}.csv"
    else:
        # Export single day
        att_date = date or __import__('datetime').date.today()
        summary = services.get_attendance_summary(db, batch_id=batch_id, att_date=att_date)

        output = io.StringIO()
        output.write("Student ID,Student Name,Email,Status\n")
        for row in summary:
            status_val = row["status"] if row["status"] else "Not Marked"
            output.write(f"{row['student_id']},{row.get('name','')},{row.get('email','')},{status_val}\n")

        filename = f"Attendance_{batch_id}_{att_date}.csv"

    output.seek(0)
    response = StreamingResponse(io.BytesIO(output.getvalue().encode("utf-8")), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename={filename}"
    return response
