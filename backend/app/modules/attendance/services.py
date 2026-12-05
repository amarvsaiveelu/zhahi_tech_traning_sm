import io
import re
import openpyxl
from typing import List, Optional, Dict, Any
from datetime import date, datetime
import calendar
from sqlalchemy.orm import Session
from fastapi import HTTPException
from app.modules.attendance.models import Attendance
from app.modules.attendance.schemas import AttendanceCreate, VALID_ATTENDANCE_STATUSES
from app.modules.students.models import Student
from app.modules.batches.models import Batch


def _validate_date(att_date: date):
    if att_date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")


def _validate_status(status: str):
    if status not in VALID_ATTENDANCE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{status}'. Must be one of: {', '.join(VALID_ATTENDANCE_STATUSES)}"
        )


def mark_attendance(db: Session, attendance_in: AttendanceCreate) -> List[Attendance]:
    _validate_date(attendance_in.date)
    records_created = []
    for record in attendance_in.records:
        _validate_status(record.status)
        existing = db.query(Attendance).filter(
            Attendance.student_id == record.student_id,
            Attendance.batch_id == attendance_in.batch_id,
            Attendance.date == attendance_in.date
        ).first()
        if existing:
            existing.status = record.status
            db.add(existing)
            records_created.append(existing)
        else:
            att = Attendance(
                student_id=record.student_id,
                batch_id=attendance_in.batch_id,
                date=attendance_in.date,
                status=record.status
            )
            db.add(att)
            records_created.append(att)
    db.commit()
    return records_created


def upsert_attendance(db: Session, student_id, batch_id, att_date: date, status: str) -> Attendance:
    _validate_date(att_date)
    _validate_status(status)
    existing = db.query(Attendance).filter(
        Attendance.student_id == student_id,
        Attendance.batch_id == batch_id,
        Attendance.date == att_date
    ).first()
    if existing:
        existing.status = status
        db.add(existing)
    else:
        existing = Attendance(
            student_id=student_id,
            batch_id=batch_id,
            date=att_date,
            status=status
        )
        db.add(existing)
    db.commit()
    db.refresh(existing)
    return existing


def get_attendance_for_batch_date(db: Session, batch_id, att_date: date) -> List[Attendance]:
    return db.query(Attendance).filter(
        Attendance.batch_id == batch_id,
        Attendance.date == att_date
    ).all()


def get_student_attendance(db: Session, student_id, batch_id=None) -> List[Attendance]:
    q = db.query(Attendance).filter(Attendance.student_id == student_id)
    if batch_id:
        q = q.filter(Attendance.batch_id == batch_id)
    return q.all()


def get_attendance_summary(db: Session, batch_id, att_date: date):
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        return []
    result = []
    for student in batch.students:
        att = db.query(Attendance).filter(
            Attendance.student_id == student.id,
            Attendance.batch_id == batch_id,
            Attendance.date == att_date
        ).first()
        name = ""
        if student.user:
            name = f"{student.user.first_name} {student.user.last_name}".strip()
        result.append({
            "student_id": str(student.id),
            "name": student.name or name,
            "email": student.email,
            "status": att.status if att else None
        })
    return result


def get_monthly_attendance(db: Session, batch_id, year: int, month: int) -> Dict[str, Any]:
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        return {}

    _, num_days = calendar.monthrange(year, month)
    days = list(range(1, num_days + 1))

    from datetime import date as date_cls
    start = date_cls(year, month, 1)
    end = date_cls(year, month, num_days)

    all_records = db.query(Attendance).filter(
        Attendance.batch_id == batch_id,
        Attendance.date >= start,
        Attendance.date <= end
    ).all()

    records_map: Dict[tuple, str] = {}
    for r in all_records:
        records_map[(str(r.student_id), r.date.day)] = r.status

    students_data = []
    for student in batch.students:
        name = ""
        if student.user:
            name = f"{student.user.first_name} {student.user.last_name}".strip()
        day_map = {}
        for d in days:
            key = (str(student.id), d)
            if key in records_map:
                day_map[str(d)] = records_map[key]
        students_data.append({
            "student_id": str(student.id),
            "name": student.name or name,
            "email": student.email,
            "days": day_map
        })

    return {
        "batch_id": str(batch_id),
        "batch_name": batch.name,
        "year": year,
        "month": month,
        "days": days,
        "students": students_data
    }


# ── Status abbreviation map ──
_SHORT_STATUS = {
    "p": "PRESENT", "present": "PRESENT",
    "a": "ABSENT", "absent": "ABSENT",
    "l": "LATE", "late": "LATE",
    "od": "OD",
    "hd": "HALF_DAY", "half_day": "HALF_DAY", "half day": "HALF_DAY",
}


def _parse_status(value: str) -> Optional[str]:
    cleaned = re.sub(r"[^a-zA-Z_ ]", "", value.strip().lower())
    return _SHORT_STATUS.get(cleaned)


def _parse_excel_date(header, year: int, month: int) -> Optional[date]:
    """Try to parse a column header as a date."""
    skip_words = {"p", "a", "l", "od", "hd", "", "present", "absent", "late", "half_day", "half day"}
    if isinstance(header, str) and header.strip().lower() in skip_words:
        return None
    if isinstance(header, datetime):
        return date(header.year, header.month, header.day)
    if isinstance(header, (int, float)):
        day = int(header)
        if 1 <= day <= 31:
            return date(year, month, day)

    raw = str(header).strip()
    if not raw:
        return None
    try:
        day = int(raw.lstrip("0"))
        if 1 <= day <= 31:
            return date(year, month, day)
    except ValueError:
        pass

    cleaned = re.sub(r"\s+\d{2}:\d{2}.*$", "", raw)
    for fmt in (
        "%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d",
        "%d/%m/%y", "%d-%m-%y",
        "%m/%d/%Y", "%m/%d/%y",
        "%d.%m.%Y", "%d.%m.%y",
        "%d-%b", "%d-%b-%Y", "%d-%b-%y",
        "%b-%d", "%b-%d-%Y", "%b-%d-%y",
        "%d %b", "%d %b %Y", "%d %b %y",
        "%b %d", "%b %d %Y", "%b %d %y",
        "%m-%d", "%m/%d",
    ):
        try:
            dt = datetime.strptime(cleaned, fmt)
            if dt.year == 1900:
                return date(year, month, dt.day)
            if dt.year < 100:
                dt = dt.replace(year=2000 + dt.year)
            return dt.date()
        except ValueError:
            continue

    m = re.match(r"^(\d{1,2})[-/.](\w{3})[-/.](\d{2})$", cleaned)
    if m:
        try:
            dt = datetime.strptime(f"{m.group(1)}-{m.group(2)}-{2000+int(m.group(3))}", "%d-%b-%Y")
            return dt.date()
        except ValueError:
            pass
    m = re.match(r"^(\w{3})[-/.](\d{1,2})[-/.](\d{2})$", cleaned)
    if m:
        try:
            dt = datetime.strptime(f"{m.group(1)}-{m.group(2)}-{2000+int(m.group(3))}", "%b-%d-%Y")
            return dt.date()
        except ValueError:
            pass
    m = re.match(r"^day\s*(\d+)$", raw.lower())
    if m:
        d = int(m.group(1))
        if 1 <= d <= 31:
            return date(year, month, d)
    return None


def bulk_upload_attendance(
    db: Session,
    file_bytes: bytes,
    batch_id,
    filename: str = "",
    default_year: Optional[int] = None,
    default_month: Optional[int] = None,
) -> Dict[str, Any]:
    """Parse an Excel file where rows = students, date columns = statuses."""
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    ws = wb.active
    if ws is None:
        raise HTTPException(status_code=400, detail="Excel file has no active worksheet")

    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < 2:
        raise HTTPException(status_code=400, detail="Excel file has no data rows")

    headers = [str(c) if c is not None else "" for c in rows[0]]

    # Column 0 is always the student identifier
    student_col_indices = [0]

    # All other columns — try to parse as dates
    date_col_indices = []
    for i in range(1, len(headers)):
        h = headers[i]
        h_lower = h.lower().strip()
        # Skip known summary columns
        if h_lower in ("p", "a", "l", "od", "hd", "", "present", "absent",
                       "late", "half_day", "half day", "total", "percentage"):
            continue
        if _parse_excel_date(h, default_year or date.today().year, default_month or date.today().month):
            date_col_indices.append(i)

    if not date_col_indices:
        raise HTTPException(status_code=400, detail="Could not find date columns in the Excel file. "
                            f"Column headers: {headers}")

    # Build date mapping: col_index → date
    today = date.today()
    col_date_map = {}
    for ci in date_col_indices:
        d = _parse_excel_date(headers[ci], default_year or today.year, default_month or today.month)
        if d:
            col_date_map[ci] = d

    if not col_date_map:
        raise HTTPException(status_code=400, detail="Could not parse any date columns.")

    # Fetch batch
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    # Build lookup: students in this batch by name (lowercase) and email
    batch_students = db.query(Student).filter(
        Student.id.in_([s.id for s in batch.students])
    ).all()
    student_by_name = {}
    student_by_email = {}
    for s in batch_students:
        if s.name:
            student_by_name[s.name.strip().lower()] = s
        if s.email:
            student_by_email[s.email.strip().lower()] = s

    # Process rows
    created = 0
    updated = 0
    skipped = 0
    errors = []
    today_dt = date.today()

    for row_idx, row in enumerate(rows[1:], start=2):
        # Get student identifier from student columns
        student_val = ""
        for ci in student_col_indices:
            val = row[ci]
            if val is not None:
                student_val = str(val).strip()
                break

        if not student_val:
            errors.append(f"Row {row_idx}: empty student identifier, skipped")
            skipped += 1
            continue

        # Try to match student
        student = student_by_name.get(student_val.lower())
        if not student:
            student = student_by_email.get(student_val.lower())
        if not student:
            errors.append(f"Row {row_idx}: student '{student_val}' not found in this batch, skipped")
            skipped += 1
            continue

        # Process each date column
        for ci, att_date in col_date_map.items():
            if att_date > today_dt:
                continue  # silently skip future dates
            raw = row[ci]
            if raw is None or str(raw).strip() == "":
                continue  # empty cell = skip

            raw_str = str(raw).strip()
            # H / Holiday → skip silently
            if raw_str.upper() in ("H", "HOLIDAY", "HOL"):
                continue

            status = _parse_status(raw_str)
            if not status:
                errors.append(f"Row {row_idx}, date {att_date}: unrecognized status '{raw}', skipped")
                continue

            existing = db.query(Attendance).filter(
                Attendance.student_id == student.id,
                Attendance.batch_id == batch_id,
                Attendance.date == att_date
            ).first()
            if existing:
                existing.status = status
                db.add(existing)
                updated += 1
            else:
                att = Attendance(
                    student_id=student.id,
                    batch_id=batch_id,
                    date=att_date,
                    status=status
                )
                db.add(att)
                created += 1

    db.commit()
    wb.close()

    return {
        "created": created,
        "updated": updated,
        "skipped": skipped,
        "errors": errors[:50],  # limit error messages
        "total": created + updated + skipped
    }
