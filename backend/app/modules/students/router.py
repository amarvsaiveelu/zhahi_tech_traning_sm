from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pymongo.database import Database

from app.db.database import get_db, new_id, to_mongo
from app.modules.students import schemas, services
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()


@router.get("/", response_model=List[schemas.StudentResponse])
def read_students(
    skip: int = 0,
    limit: int = 1000,
    search: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    return services.get_students(db, search=search, skip=skip, limit=limit)


@router.get("/by-status/{status}", response_model=List[schemas.StudentResponse])
def read_students_by_status(
    *,
    status: str,
    skip: int = 0,
    limit: int = 1000,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    valid_statuses = ["Current", "Cancelled", "Backlog", "Completed"]
    if status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}")
    return services.get_students_by_status(db, status=status, skip=skip, limit=limit)


@router.post("/", response_model=schemas.StudentResponse)
def create_student(
    *,
    db: Database = Depends(get_db),
    student_in: schemas.StudentCreate,
    current_user: User = Depends(require_permissions(["students.create"]))
) -> Any:
    """Create new student and their associated user account."""
    student = services.create_student(db, student_in=student_in)
    return student


@router.get("/{id}", response_model=schemas.StudentResponse)
def read_student(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(get_current_user)
) -> Any:
    """Get student by ID."""
    student = services.get_student(db, student_id=id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return student


@router.put("/{id}", response_model=schemas.StudentResponse)
def update_student(
    *,
    db: Database = Depends(get_db),
    id: str,
    student_in: schemas.StudentUpdate,
    current_user: User = Depends(get_current_user)
) -> Any:
    """Update a student record."""
    student = services.get_student(db, student_id=id)
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    return services.update_student(db, db_student=student, student_in=student_in)


@router.delete("/{id}")
def delete_student(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(require_permissions(["*"]))
) -> Any:
    """Delete a student."""
    success = services.delete_student(db, student_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"message": "Student successfully deleted"}


@router.get("/count/total")
def count_students(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
) -> Any:
    """Return total number of students."""
    total = db["students"].count_documents({})
    return {"total": total}


@router.get("/{id}/attendance-summary")
def get_student_attendance_summary(
    *,
    db: Database = Depends(get_db),
    id: str,
    current_user: User = Depends(get_current_user)
) -> Any:
    """Return attendance summary for a student."""
    import uuid as _uuid
    try:
        sid = str(_uuid.UUID(id))
    except ValueError:
        raise HTTPException(status_code=422, detail="Invalid student ID")

    total = db["attendance"].count_documents({"student_id": sid})
    present = db["attendance"].count_documents({"student_id": sid, "status": "PRESENT"})
    absent = db["attendance"].count_documents({"student_id": sid, "status": "ABSENT"})
    late = db["attendance"].count_documents({"student_id": sid, "status": "LATE"})
    percentage = round((present / total * 100) if total > 0 else 0, 1)

    return {
        "total_classes": total,
        "present": present,
        "absent": absent,
        "late": late,
        "percentage": percentage,
    }


# ── Column name aliases for flexible matching ──
_COL_MAP = {
    "s.no": None,  # skip
    "name": "name",
    "phone.no": "mobile_no",
    "phone no": "mobile_no",
    "phone_no": "mobile_no",
    "course": "course_name",
    "course_name": "course_name",
    "doj": "joining_date",
    "joining_date": "joining_date",
    "date_of_joining": "joining_date",
    "gmail": "email",
    "email": "email",
    "batch": "batch",
    "timing": "time",
    "time": "time",
    "mode": "mode",
    "major": "qualification",
    "duration": "duration",
    "institution": "institute_name",
    "institute_name": "institute_name",
    "college": "institute_name",
    "year of passing": "year_of_completion",
    "year_of_completion": "year_of_completion",
    "year_of_passing": "year_of_completion",
    "dob": "date_of_birth",
    "date_of_birth": "date_of_birth",
    "actual start month": "actual_start_month",
    "actual_start_month": "actual_start_month",
    "actual end month": "actual_end_month",
    "actual_end_month": "actual_end_month",
    "github": "github_url",
    "github_url": "github_url",
    "linkedin": "linkedin_url",
    "linkedln": "linkedin_url",
    "linkedin_url": "linkedin_url",
    "project count": "project_count",
    "project_count": "project_count",
    "english class taken": "english",
    "english": "english",
    "mobile_no": "mobile_no",
    "mobile number": "mobile_no",
    "contact": "mobile_no",
    "phone": "mobile_no",
    "address": "address",
    "status": "status",
    "payment_type": "payment_type",
    "total_fees": "total_fees",
    "paid_fees": "paid_fees",
    "work_experience": "work_experience",
    "qualification": "qualification",
    "certificate_no": "certificate_no",
    "issue_date": "issue_date",
    "collected_date": "collected_date",
}


def _parse_date_val(val):
    from datetime import date as date_cls
    if val is None:
        return None
    if isinstance(val, date_cls):
        return val
    if isinstance(val, str):
        val = val.strip()
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y"):
            try:
                from datetime import datetime
                dt = datetime.strptime(val, fmt)
                return dt.date()
            except ValueError:
                continue
    return None


@router.post("/bulk-upload")
def bulk_upload_students(
    *,
    db: Database = Depends(get_db),
    file: UploadFile = File(...),
    current_user: User = Depends(require_permissions(["*"]))
):
    import io
    from openpyxl import load_workbook

    if not file.filename.endswith(('.xlsx', '.xls')):
        raise HTTPException(status_code=400, detail="Only Excel files (.xlsx) are supported")

    try:
        contents = file.file.read()
        wb = load_workbook(io.BytesIO(contents))
        ws = wb.active
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to read Excel file")

    raw_headers = [str(cell.value or '').strip() for cell in ws[1]]
    headers_lower = [h.lower().strip() for h in raw_headers]

    # Map headers to Student fields
    field_map = {}  # col_index -> Student field name or "extra"
    extra_fields = {}  # col_index -> original header name (for extra data)
    for i, h in enumerate(headers_lower):
        mapped = _COL_MAP.get(h)
        if mapped is None:
            continue  # skip column (e.g. S.No)
        if mapped == "__extra__":
            extra_fields[i] = raw_headers[i]
        else:
            field_map[i] = mapped

    name_col = next((i for i, f in field_map.items() if f == "name"), None)
    email_col = next((i for i, f in field_map.items() if f == "email"), None)

    created = 0
    updated = 0
    errors = []

    import re
    from datetime import date as date_cls, datetime as dt_cls
    from app.modules.students.models import Student
    from app.modules.students.schemas import StudentCreate

    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        try:
            name_val = str(row[name_col]).strip() if name_col is not None and name_col < len(row) and row[name_col] is not None else ""
            if not name_val or name_val.lower() in ("name", "s.no"):
                continue  # skip blank or repeated header rows

            raw_email = str(row[email_col]).strip() if email_col is not None and email_col < len(row) and row[email_col] is not None else ""
            # Fix multiple '@' typos (e.g., user@123@gmail.com -> user.123@gmail.com)
            if raw_email.count("@") > 1:
                parts = raw_email.rsplit("@", 1)
                raw_email = parts[0].replace("@", ".") + "@" + parts[1]

            if not raw_email or raw_email.lower() in ("-", "---", "n/a", "na", "none", "null") or "@" not in raw_email:
                slug = re.sub(r"[^a-z0-9]", "", name_val.lower())[:20] or "student"
                email_val = f"{slug}.{row_idx}@noemail.zhahi.local"
            else:
                email_val = raw_email

            # Build student data from mapped columns
            student_data = {"name": name_val, "email": email_val}
            extras = {}
            for ci, field in field_map.items():
                val = row[ci] if ci < len(row) else None
                if val is not None:
                    student_data[field] = val
            for ci, header_name in extra_fields.items():
                val = row[ci] if ci < len(row) else None
                if val is not None:
                    extras[header_name] = str(val)

            # Parse dates
            dob = _parse_date_val(student_data.get("date_of_birth"))
            if dob is None:
                dob = date_cls(2000, 1, 1)

            join_date = _parse_date_val(student_data.get("joining_date"))
            if join_date is None:
                join_date = date_cls.today()

            def _str_or_none(k):
                v = student_data.get(k)
                if v is None:
                    return None
                s = str(v).strip()
                return s if s and s not in ("---", "##") else None

            mobile = _str_or_none("mobile_no") or ""
            batch = _str_or_none("batch") or ""
            mode = _str_or_none("mode") or ""
            course = _str_or_none("course_name") or ""
            institute = _str_or_none("institute_name")
            qualification = _str_or_none("qualification")
            time_val = _str_or_none("time")
            duration = _str_or_none("duration")
            actual_start_month = _str_or_none("actual_start_month")
            actual_end_month = _str_or_none("actual_end_month")
            github_url = _str_or_none("github_url")
            linkedin_url = _str_or_none("linkedin_url")
            english = _str_or_none("english")
            status = _str_or_none("status") or "Current"

            yr_of_comp = student_data.get("year_of_completion")
            if yr_of_comp is not None:
                try:
                    yr_of_comp = int(str(yr_of_comp).strip())
                except (ValueError, TypeError):
                    yr_of_comp = None

            proj_count = student_data.get("project_count")
            if proj_count is not None:
                try:
                    proj_count = int(str(proj_count).strip())
                except (ValueError, TypeError):
                    proj_count = 0
            else:
                proj_count = 0

            existing_student = db["students"].find_one({"email": email_val})
            if existing_student:
                db["students"].update_one(
                    {"id": existing_student["id"]},
                    {"$set": to_mongo({
                        "name": name_val,
                        "date_of_birth": dob,
                        "mobile_no": mobile,
                        "course_name": course,
                        "joining_date": join_date,
                        "batch": batch,
                        "time": time_val,
                        "mode": mode,
                        "qualification": qualification,
                        "duration": duration,
                        "institute_name": institute,
                        "year_of_completion": yr_of_comp,
                        "actual_start_month": actual_start_month,
                        "actual_end_month": actual_end_month,
                        "github_url": github_url,
                        "linkedin_url": linkedin_url,
                        "project_count": proj_count,
                        "status": status,
                        "english": english,
                    })},
                )
                updated += 1
                continue

            existing_user = db["users"].find_one({"email": email_val})
            if existing_user:
                total_f = float(student_data.get("total_fees", 0) or 0)
                paid_f = float(student_data.get("paid_fees", 0) or 0)
                new_st = to_mongo({
                    "id": new_id(),
                    "user_id": existing_user["id"],
                    "name": name_val,
                    "date_of_birth": dob,
                    "mobile_no": mobile,
                    "email": email_val,
                    "institute_name": institute,
                    "qualification": qualification,
                    "year_of_completion": yr_of_comp,
                    "address": str(student_data.get("address", "") or ""),
                    "joining_date": join_date,
                    "batch": batch,
                    "mode": mode,
                    "course_name": course,
                    "time": time_val,
                    "duration": duration,
                    "actual_start_month": actual_start_month,
                    "actual_end_month": actual_end_month,
                    "github_url": github_url,
                    "linkedin_url": linkedin_url,
                    "project_count": proj_count,
                    "english": english,
                    "status": status,
                    "payment_type": str(student_data.get("payment_type", "monthly") or "monthly"),
                    "total_fees": total_f,
                    "paid_fees": paid_f,
                    "pending_fees": max(total_f - paid_f, 0.0),
                    "proof": extras if extras else {},
                    "is_certificate_approved": False,
                    "resource_access_status": "LOCKED",
                })
                db["students"].insert_one(new_st)
                created += 1
                continue

            student_in = StudentCreate(
                name=name_val,
                date_of_birth=dob,
                mobile_no=mobile,
                email=email_val,
                address=str(student_data.get("address", "") or ""),
                joining_date=join_date,
                batch=batch,
                mode=mode,
                course_name=course,
                institute_name=institute,
                qualification=qualification,
                time=time_val,
                duration=duration,
                actual_start_month=actual_start_month,
                actual_end_month=actual_end_month,
                github_url=github_url,
                linkedin_url=linkedin_url,
                project_count=proj_count,
                english=english,
                status=status,
                year_of_completion=yr_of_comp,
                payment_type=str(student_data.get("payment_type", "monthly") or "monthly"),
                total_fees=float(student_data.get("total_fees", 0) or 0),
                paid_fees=float(student_data.get("paid_fees", 0) or 0),
                proof=extras if extras else None,
            )
            services.create_student(db, student_in=student_in)
            created += 1
        except HTTPException as he:
            errors.append(f"Row {row_idx}: {he.detail}")
        except Exception as e:
            errors.append(f"Row {row_idx}: {str(e)}")

    if created > 0 or updated > 0:
        from app.modules.notifications.services import notify_admins
        notify_admins(
            db,
            title="📁 Bulk Students Uploaded",
            message=f"Imported {created} new and updated {updated} existing students via Excel upload ({len(errors)} errors)",
            notif_type="enrollment"
        )

    return {"created": created, "updated": updated, "errors": errors, "total_rows": ws.max_row - 1}
