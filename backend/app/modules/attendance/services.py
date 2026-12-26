import io
import re
import openpyxl
from typing import List, Optional, Dict, Any
from datetime import date, datetime
import calendar
from pymongo.database import Database
from fastapi import HTTPException
from app.db.database import clean_doc, clean_docs, new_id, parse_date, to_mongo
from app.modules.attendance.models import Attendance
from app.modules.attendance.schemas import AttendanceCreate, VALID_ATTENDANCE_STATUSES


def _validate_date(att_date: date):
    if att_date > date.today():
        raise HTTPException(status_code=400, detail="Cannot mark attendance for future dates")


def _validate_status(status: str):
    if status not in VALID_ATTENDANCE_STATUSES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{status}'. Must be one of: {', '.join(VALID_ATTENDANCE_STATUSES)}"
        )


def mark_attendance(db: Database, attendance_in: AttendanceCreate) -> List[Attendance]:
    _validate_date(attendance_in.date)
    bid = str(attendance_in.batch_id)
    date_str = attendance_in.date.isoformat()
    records_created = []
    for record in attendance_in.records:
        _validate_status(record.status)
        sid = str(record.student_id)
        existing = clean_doc(db["attendance"].find_one({
            "student_id": sid,
            "batch_id": bid,
            "date": date_str,
        }))
        if existing:
            db["attendance"].update_one({"id": existing["id"]}, {"$set": {"status": record.status}})
            existing["status"] = record.status
            records_created.append(existing)
        else:
            doc = {
                "id": new_id(),
                "student_id": sid,
                "batch_id": bid,
                "date": date_str,
                "status": record.status,
            }
            db["attendance"].insert_one(doc)
            records_created.append(clean_doc(doc))
    return records_created


def upsert_attendance(db: Database, student_id, batch_id, att_date: date, status: str) -> Attendance:
    _validate_date(att_date)
    _validate_status(status)
    sid = str(student_id)
    bid = str(batch_id)
    date_str = att_date.isoformat()
    existing = clean_doc(db["attendance"].find_one({
        "student_id": sid,
        "batch_id": bid,
        "date": date_str,
    }))
    if existing:
        db["attendance"].update_one({"id": existing["id"]}, {"$set": {"status": status}})
        existing["status"] = status
        return existing
    doc = {
        "id": new_id(),
        "student_id": sid,
        "batch_id": bid,
        "date": date_str,
        "status": status,
    }
    db["attendance"].insert_one(doc)
    return clean_doc(doc)


def get_attendance_for_batch_date(db: Database, batch_id, att_date: date) -> List[Attendance]:
    return clean_docs(list(db["attendance"].find({
        "batch_id": str(batch_id),
        "date": att_date.isoformat(),
    })))


def get_student_attendance(db: Database, student_id, batch_id=None) -> List[Attendance]:
    q: dict = {"student_id": str(student_id)}
    if batch_id:
        q["batch_id"] = str(batch_id)
    return clean_docs(list(db["attendance"].find(q)))


def get_attendance_summary(db: Database, batch_id, att_date: date):
    bid = str(batch_id)
    batch = clean_doc(db["batches"].find_one({"id": bid}))
    if not batch:
        return []
    student_ids = [str(s) for s in (batch.get("student_ids") or [])]
    students = clean_docs(list(db["students"].find({"id": {"$in": student_ids}}))) if student_ids else []
    user_ids = [str(st["user_id"]) for st in students if st.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}

    date_str = att_date.isoformat()
    att_map = {
        str(a["student_id"]): a["status"]
        for a in db["attendance"].find({"batch_id": bid, "date": date_str})
    }

    result = []
    for student in students:
        sid = str(student["id"])
        u = users_map.get(str(student.get("user_id")))
        name = f"{u.first_name} {u.last_name}".strip() if u else ""
        result.append({
            "student_id": sid,
            "name": student.get("name") or name,
            "email": student.get("email"),
            "status": att_map.get(sid),
        })
    return result


def get_monthly_attendance(db: Database, batch_id, year: int, month: int) -> Dict[str, Any]:
    bid = str(batch_id)
    batch = clean_doc(db["batches"].find_one({"id": bid}))
    if not batch:
        return {}

    _, num_days = calendar.monthrange(year, month)
    days = list(range(1, num_days + 1))

    start = date(year, month, 1).isoformat()
    end = date(year, month, num_days).isoformat()

    all_records = clean_docs(list(db["attendance"].find({
        "batch_id": bid,
        "date": {"$gte": start, "$lte": end},
    })))

    records_map: Dict[tuple, str] = {}
    for r in all_records:
        d_obj = parse_date(r.get("date"))
        if d_obj:
            records_map[(str(r["student_id"]), d_obj.day)] = r["status"]

    student_ids = [str(s) for s in (batch.get("student_ids") or [])]
    students = clean_docs(list(db["students"].find({"id": {"$in": student_ids}}))) if student_ids else []
    user_ids = [str(st["user_id"]) for st in students if st.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}

    students_data = []
    for student in students:
        sid = str(student["id"])
        u = users_map.get(str(student.get("user_id")))
        name = f"{u.first_name} {u.last_name}".strip() if u else ""
        day_map = {}
        for d in days:
            key = (sid, d)
            if key in records_map:
                day_map[str(d)] = records_map[key]
        students_data.append({
            "student_id": sid,
            "name": student.get("name") or name,
            "email": student.get("email"),
            "days": day_map,
        })

    return {
        "batch_id": bid,
        "batch_name": batch["name"],
        "year": year,
        "month": month,
        "days": days,
        "students": students_data,
    }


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
    db: Database,
    file_bytes: bytes,
    batch_id,
    filename: str = "",
    default_year: Optional[int] = None,
    default_month: Optional[int] = None,
) -> Dict[str, Any]:
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    ws = wb.active
    if ws is None:
        raise HTTPException(status_code=400, detail="Excel file has no active worksheet")

    rows = list(ws.iter_rows(values_only=True))
    if len(rows) < 2:
        raise HTTPException(status_code=400, detail="Excel file has no data rows")

    headers = [str(c) if c is not None else "" for c in rows[0]]
    student_col_indices = [0]

    date_col_indices = []
    for i in range(1, len(headers)):
        h = headers[i]
        h_lower = h.lower().strip()
        if h_lower in ("p", "a", "l", "od", "hd", "", "present", "absent",
                       "late", "half_day", "half day", "total", "percentage"):
            continue
        if _parse_excel_date(h, default_year or date.today().year, default_month or date.today().month):
            date_col_indices.append(i)

    if not date_col_indices:
        raise HTTPException(status_code=400, detail="Could not find date columns in the Excel file. "
                            f"Column headers: {headers}")

    today = date.today()
    col_date_map = {}
    for ci in date_col_indices:
        d = _parse_excel_date(headers[ci], default_year or today.year, default_month or today.month)
        if d:
            col_date_map[ci] = d

    if not col_date_map:
        raise HTTPException(status_code=400, detail="Could not parse any date columns.")

    bid = str(batch_id)
    batch = clean_doc(db["batches"].find_one({"id": bid}))
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    student_ids = [str(s) for s in (batch.get("student_ids") or [])]
    batch_students = clean_docs(list(db["students"].find({"id": {"$in": student_ids}}))) if student_ids else []
    student_by_name = {}
    student_by_email = {}
    for s in batch_students:
        if s.get("name"):
            student_by_name[s["name"].strip().lower()] = s
        if s.get("email"):
            student_by_email[s["email"].strip().lower()] = s

    created = 0
    updated = 0
    skipped = 0
    errors = []
    today_dt = date.today()

    for row_idx, row in enumerate(rows[1:], start=2):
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

        student = student_by_name.get(student_val.lower()) or student_by_email.get(student_val.lower())
        if not student:
            errors.append(f"Row {row_idx}: student '{student_val}' not found in this batch, skipped")
            skipped += 1
            continue

        sid = str(student["id"])
        for ci, att_date in col_date_map.items():
            if att_date > today_dt:
                continue
            raw = row[ci]
            if raw is None or str(raw).strip() == "":
                continue

            raw_str = str(raw).strip()
            if raw_str.upper() in ("H", "HOLIDAY", "HOL"):
                continue

            status = _parse_status(raw_str)
            if not status:
                errors.append(f"Row {row_idx}, date {att_date}: unrecognized status '{raw}', skipped")
                continue

            date_str = att_date.isoformat()
            existing = db["attendance"].find_one({
                "student_id": sid,
                "batch_id": bid,
                "date": date_str,
            })
            if existing:
                db["attendance"].update_one({"id": existing["id"]}, {"$set": {"status": status}})
                updated += 1
            else:
                db["attendance"].insert_one({
                    "id": new_id(),
                    "student_id": sid,
                    "batch_id": bid,
                    "date": date_str,
                    "status": status,
                })
                created += 1

    wb.close()
    return {
        "created": created,
        "updated": updated,
        "skipped": skipped,
        "errors": errors[:50],
        "total": created + updated + skipped,
    }
