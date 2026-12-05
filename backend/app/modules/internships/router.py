import uuid
from datetime import date, datetime
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.database import get_db
from app.modules.auth.models import User, Role
from app.modules.staff.models import Staff
from app.modules.internships.models import (
    InternshipProgram,
    Intern,
    InternTask,
    InternProject,
    InternDailyReport,
    InternWeeklyReport,
    InternEvaluation,
    InternMeeting,
    InternAttendance,
)
from app.api.dependencies import get_current_user, require_roles
from app.core.security import get_password_hash

router = APIRouter()

# ─────────────────────────────────────────────────────────────
# 1. Programs Management (Admin / Staff)
# ─────────────────────────────────────────────────────────────

@router.get("/programs")
def get_programs(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    programs = db.query(InternshipProgram).all()
    results = []
    for p in programs:
        intern_count = db.query(Intern).filter(Intern.program_id == p.id).count()
        results.append({
            "id": p.id,
            "title": p.title,
            "description": p.description,
            "department": p.department,
            "duration": p.duration,
            "start_date": str(p.start_date),
            "end_date": str(p.end_date),
            "internship_type": p.internship_type,
            "is_active": p.is_active,
            "intern_count": intern_count,
        })
    return results


@router.post("/programs")
def create_program(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    title = data.get("title")
    department = data.get("department")
    duration = data.get("duration", "3 Months")
    start_date_str = data.get("start_date")
    end_date_str = data.get("end_date")

    if not title or not department or not start_date_str or not end_date_str:
        raise HTTPException(status_code=400, detail="Title, department, and start/end dates are required")

    program = InternshipProgram(
        title=title,
        description=data.get("description"),
        department=department,
        duration=duration,
        start_date=datetime.strptime(start_date_str, "%Y-%m-%d").date(),
        end_date=datetime.strptime(end_date_str, "%Y-%m-%d").date(),
        internship_type=data.get("internship_type", "Full-time"),
        is_active=True,
    )
    db.add(program)
    db.commit()
    db.refresh(program)
    return {"message": "Internship program created successfully!", "id": program.id}


@router.put("/programs/{program_id}")
def update_program(
    program_id: int,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    program = db.query(InternshipProgram).filter(InternshipProgram.id == program_id).first()
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")

    if "title" in data and data["title"]:
        program.title = data["title"]
    if "department" in data and data["department"]:
        program.department = data["department"]
    if "description" in data:
        program.description = data["description"]
    if "duration" in data and data["duration"]:
        program.duration = data["duration"]
    if "internship_type" in data and data["internship_type"]:
        program.internship_type = data["internship_type"]
    if "start_date" in data and data["start_date"]:
        program.start_date = datetime.strptime(str(data["start_date"]), "%Y-%m-%d").date()
    if "end_date" in data and data["end_date"]:
        program.end_date = datetime.strptime(str(data["end_date"]), "%Y-%m-%d").date()

    db.commit()
    db.refresh(program)
    return {"message": "Program updated successfully", "id": program.id}


@router.delete("/programs/{program_id}")
def delete_program(
    program_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    program = db.query(InternshipProgram).filter(InternshipProgram.id == program_id).first()
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")

    # Unlink any interns from this program
    db.query(Intern).filter(Intern.program_id == program_id).update({Intern.program_id: None})
    db.delete(program)
    db.commit()
    return {"message": "Program deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 2. Interns Directory & Registration (Admin / Mentor)
# ─────────────────────────────────────────────────────────────

@router.get("/interns")
def get_all_interns(
    search: Optional[str] = None,
    program_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    query = db.query(Intern)
    if program_id:
        query = query.filter(Intern.program_id == program_id)
    if search:
        s = f"%{search.lower()}%"
        query = query.filter(
            (Intern.name.ilike(s)) | (Intern.email.ilike(s)) | (Intern.intern_id.ilike(s))
        )
    interns = query.order_by(Intern.created_at.desc()).all()

    output = []
    for i in interns:
        mentor_name = "Unassigned"
        if i.mentor and i.mentor.user:
            mentor_name = f"{i.mentor.user.first_name} {i.mentor.user.last_name}"
        
        # Calculate task progress
        tot_tasks = len(i.tasks)
        comp_tasks = sum(1 for t in i.tasks if t.status in ["COMPLETED", "APPROVED"])
        progress = round((comp_tasks / tot_tasks * 100) if tot_tasks > 0 else 0, 1)

        output.append({
            "id": str(i.id),
            "intern_id": i.intern_id,
            "name": i.name,
            "email": i.email,
            "mobile_no": i.mobile_no,
            "course": i.course or (i.program.title if i.program else i.department) or "",
            "department": i.department,
            "mode": i.mode or "Training mode",
            "batch_id": str(i.batch_id) if i.batch_id else None,
            "batch_name": i.batch.name if i.batch else None,
            "venue": i.venue or "",
            "timing": i.timing or "",
            "major": i.major or "",
            "duration": i.duration or (i.program.duration if i.program else "") or "",
            "institution": i.institution or "",
            "year_of_passing": i.year_of_passing,
            "date_of_birth": str(i.date_of_birth) if i.date_of_birth else None,
            "actual_start_month": i.actual_start_month or "",
            "actual_end_month": i.actual_end_month or "",
            "github_url": i.github_url or "",
            "linkedin_url": i.linkedin_url or "",
            "project_count": i.project_count if i.project_count is not None else 0,
            "english_class_taken": i.english_class_taken or "",
            "program_title": i.program.title if i.program else "General Internship",
            "program_id": i.program_id,
            "mentor_id": str(i.mentor_id) if i.mentor_id else None,
            "mentor_name": mentor_name,
            "start_date": str(i.start_date),
            "end_date": str(i.end_date),
            "status": i.status,
            "total_tasks": tot_tasks,
            "completed_tasks": comp_tasks,
            "progress": progress,
        })
    return output


@router.post("/interns")
def register_intern(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    name = (data.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Name is required")

    raw_email = (data.get("email") or "").strip()
    if raw_email.count("@") > 1:
        parts = raw_email.rsplit("@", 1)
        raw_email = parts[0].replace("@", ".") + "@" + parts[1]
    if not raw_email or "@" not in raw_email:
        import re as _re
        slug = _re.sub(r"[^a-z0-9]", "", name.lower())[:20] or "intern"
        email = f"{slug}.{int(datetime.utcnow().timestamp())}@noemail.zhahi.local"
    else:
        email = raw_email

    mobile_no = data.get("mobile_no")
    program_id = data.get("program_id") or None
    mentor_id_str = data.get("mentor_id")
    department = data.get("department", "Engineering")
    mode = data.get("mode") or "Training mode"
    start_date_str = data.get("start_date")
    end_date_str = data.get("end_date")

    start_dt = date.today()
    if start_date_str:
        try:
            start_dt = datetime.strptime(str(start_date_str), "%Y-%m-%d").date()
        except ValueError:
            start_dt = date.today()

    end_dt = start_dt
    if end_date_str:
        try:
            end_dt = datetime.strptime(str(end_date_str), "%Y-%m-%d").date()
        except ValueError:
            end_dt = start_dt

    existing_user = db.query(User).filter(User.email == email).first()
    if existing_user and existing_user.role and existing_user.role.name == "Intern":
        raise HTTPException(status_code=400, detail="An intern with this email already exists")

    intern_role = db.query(Role).filter(Role.name == "Intern").first()
    if not intern_role:
        intern_role = Role(name="Intern", permissions=["intern:access", "read:self"])
        db.add(intern_role)
        db.commit()

    if not existing_user:
        user = User(
            email=email,
            hashed_password=get_password_hash("intern123"),
            first_name=name.split(" ")[0],
            last_name=" ".join(name.split(" ")[1:]) if len(name.split(" ")) > 1 else "",
            role_id=intern_role.id,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        user = existing_user

    # Generate intern ID: INT-YEAR-COUNT
    year = date.today().year
    count = db.query(Intern).count() + 1
    gen_id = f"INT-{year}-{count:03d}"

    mentor_uuid = None
    if mentor_id_str:
        try:
            mentor_uuid = uuid.UUID(mentor_id_str)
        except ValueError:
            mentor_uuid = None

    dob_val = None
    if data.get("date_of_birth"):
        try:
            dob_val = datetime.strptime(str(data["date_of_birth"]), "%Y-%m-%d").date()
        except ValueError:
            dob_val = None

    yop_val = None
    if data.get("year_of_passing") not in (None, ""):
        try:
            yop_val = int(data["year_of_passing"])
        except (ValueError, TypeError):
            yop_val = None

    proj_count_val = 0
    if data.get("project_count") not in (None, ""):
        try:
            proj_count_val = int(data["project_count"])
        except (ValueError, TypeError):
            proj_count_val = 0

    intern = Intern(
        user_id=user.id,
        intern_id=gen_id,
        program_id=program_id,
        mentor_id=mentor_uuid,
        name=name,
        email=email,
        mobile_no=mobile_no,
        course=data.get("course") or None,
        department=department,
        mode=mode,
        timing=data.get("timing") or None,
        major=data.get("major") or None,
        duration=data.get("duration") or None,
        institution=data.get("institution") or None,
        year_of_passing=yop_val,
        date_of_birth=dob_val,
        actual_start_month=data.get("actual_start_month") or None,
        actual_end_month=data.get("actual_end_month") or None,
        github_url=data.get("github_url") or None,
        linkedin_url=data.get("linkedin_url") or None,
        project_count=proj_count_val,
        english_class_taken=data.get("english_class_taken") or None,
        start_date=start_dt,
        end_date=end_dt,
        status=data.get("status") or "ACTIVE"
    )
    db.add(intern)
    db.commit()
    db.refresh(intern)

    return {
        "message": "Intern registered successfully!",
        "intern_id": intern.intern_id,
        "email": intern.email,
        "default_password": "intern123"
    }


@router.put("/interns/{intern_id}")
def update_intern(
    intern_id: uuid.UUID,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    if "name" in data and data["name"]:
        intern.name = data["name"]
        if intern.user:
            intern.user.first_name = data["name"].split(" ")[0]
            intern.user.last_name = " ".join(data["name"].split(" ")[1:]) if len(data["name"].split(" ")) > 1 else ""
    if "mobile_no" in data:
        intern.mobile_no = data["mobile_no"]
    if "course" in data:
        intern.course = data["course"] or None
    if "department" in data:
        intern.department = data["department"]
    if "mode" in data and data["mode"]:
        intern.mode = data["mode"]
    if "timing" in data:
        intern.timing = data["timing"] or None
    if "major" in data:
        intern.major = data["major"] or None
    if "duration" in data:
        intern.duration = data["duration"] or None
    if "institution" in data:
        intern.institution = data["institution"] or None
    if "year_of_passing" in data:
        try:
            intern.year_of_passing = int(data["year_of_passing"]) if data["year_of_passing"] not in (None, "") else None
        except (ValueError, TypeError):
            pass
    if "date_of_birth" in data:
        if data["date_of_birth"]:
            try:
                intern.date_of_birth = datetime.strptime(str(data["date_of_birth"]), "%Y-%m-%d").date()
            except ValueError:
                pass
        else:
            intern.date_of_birth = None
    if "actual_start_month" in data:
        intern.actual_start_month = data["actual_start_month"] or None
    if "actual_end_month" in data:
        intern.actual_end_month = data["actual_end_month"] or None
    if "github_url" in data:
        intern.github_url = data["github_url"] or None
    if "linkedin_url" in data:
        intern.linkedin_url = data["linkedin_url"] or None
    if "project_count" in data:
        try:
            intern.project_count = int(data["project_count"]) if data["project_count"] not in (None, "") else 0
        except (ValueError, TypeError):
            pass
    if "english_class_taken" in data:
        intern.english_class_taken = data["english_class_taken"] or None
    if "batch_id" in data:
        if data["batch_id"]:
            try:
                intern.batch_id = uuid.UUID(str(data["batch_id"]))
            except ValueError:
                intern.batch_id = None
        else:
            intern.batch_id = None
    if "venue" in data:
        intern.venue = data["venue"] or None
    if "status" in data and data["status"]:
        intern.status = data["status"]
    if "program_id" in data:
        intern.program_id = data["program_id"] or None
    if "mentor_id" in data:
        if data["mentor_id"]:
            try:
                intern.mentor_id = uuid.UUID(str(data["mentor_id"]))
            except ValueError:
                intern.mentor_id = None
        else:
            intern.mentor_id = None
    if "start_date" in data and data["start_date"]:
        intern.start_date = datetime.strptime(str(data["start_date"]), "%Y-%m-%d").date()
    if "end_date" in data and data["end_date"]:
        intern.end_date = datetime.strptime(str(data["end_date"]), "%Y-%m-%d").date()

    db.commit()
    db.refresh(intern)
    return {"message": "Intern updated successfully", "id": str(intern.id)}


@router.delete("/interns/{intern_id}")
def delete_intern(
    intern_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern = db.query(Intern).filter(Intern.id == intern_id).first()
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    if intern.user:
        intern.user.is_active = False
        db.add(intern.user)

    db.delete(intern)
    db.commit()
    return {"message": "Intern deleted successfully"}


_INTERN_COL_MAP = {
    "s.no": None,
    "name": "name",
    "phone.no": "mobile_no",
    "phone no": "mobile_no",
    "phone_no": "mobile_no",
    "mobile_no": "mobile_no",
    "mobile number": "mobile_no",
    "phone": "mobile_no",
    "contact": "mobile_no",
    "course": "course",
    "course_name": "course",
    "doj": "start_date",
    "start_date": "start_date",
    "joining_date": "start_date",
    "end_date": "end_date",
    "gmail": "email",
    "email": "email",
    "batch": "batch_name",
    "timing": "timing",
    "time": "timing",
    "mode": "mode",
    "major": "major",
    "qualification": "major",
    "duration": "duration",
    "institution": "institution",
    "institute_name": "institution",
    "college": "institution",
    "year of passing": "year_of_passing",
    "year_of_passing": "year_of_passing",
    "year_of_completion": "year_of_passing",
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
    "status": "status",
    "english class taken": "english_class_taken",
    "english": "english_class_taken",
    "english_class_taken": "english_class_taken",
    "department": "department",
}


def _parse_intern_date(val):
    if val is None:
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    if isinstance(val, str):
        s = val.strip()
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%d/%m/%y", "%d-%m-%y"):
            try:
                return datetime.strptime(s, fmt).date()
            except ValueError:
                continue
    return None


@router.post("/interns/bulk-upload")
def bulk_upload_interns(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    import io
    import re
    from openpyxl import load_workbook
    from app.modules.batches.models import Batch

    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Only Excel files (.xlsx) are supported")

    try:
        contents = file.file.read()
        wb = load_workbook(io.BytesIO(contents))
        ws = wb.active
    except Exception:
        raise HTTPException(status_code=400, detail="Failed to read Excel file")

    raw_headers = [str(cell.value or "").strip() for cell in ws[1]]
    headers_lower = [h.lower().strip() for h in raw_headers]

    field_map = {}
    for i, h in enumerate(headers_lower):
        mapped = _INTERN_COL_MAP.get(h)
        if mapped:
            field_map[i] = mapped

    name_col = next((i for i, f in field_map.items() if f == "name"), None)
    email_col = next((i for i, f in field_map.items() if f == "email"), None)

    intern_role = db.query(Role).filter(Role.name == "Intern").first()
    if not intern_role:
        intern_role = Role(name="Intern", permissions=["intern:access", "read:self"])
        db.add(intern_role)
        db.commit()
        db.refresh(intern_role)

    batches_by_name = {
        (b.name or "").strip().lower(): b.id
        for b in db.query(Batch).all()
        if b.name
    }

    created = 0
    updated = 0
    errors = []

    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        try:
            name_val = str(row[name_col]).strip() if name_col is not None and name_col < len(row) and row[name_col] is not None else ""
            if not name_val or name_val.lower() in ("name", "s.no"):
                continue

            raw_email = str(row[email_col]).strip() if email_col is not None and email_col < len(row) and row[email_col] is not None else ""
            if raw_email.count("@") > 1:
                parts = raw_email.rsplit("@", 1)
                raw_email = parts[0].replace("@", ".") + "@" + parts[1]

            if not raw_email or raw_email.lower() in ("-", "---", "n/a", "na", "none", "null") or "@" not in raw_email:
                slug = re.sub(r"[^a-z0-9]", "", name_val.lower())[:20] or "intern"
                email_val = f"{slug}.{row_idx}@noemail.zhahi.local"
            else:
                email_val = raw_email

            row_data = {}
            for ci, field in field_map.items():
                val = row[ci] if ci < len(row) else None
                if val is not None:
                    row_data[field] = val

            def _str_or_none(k):
                v = row_data.get(k)
                if v is None:
                    return None
                s = str(v).strip()
                return s if s and s not in ("---", "##") else None

            dob = _parse_intern_date(row_data.get("date_of_birth"))
            start_dt = _parse_intern_date(row_data.get("start_date")) or date.today()
            end_dt = _parse_intern_date(row_data.get("end_date")) or start_dt

            yop = None
            if row_data.get("year_of_passing") is not None:
                try:
                    yop = int(str(row_data["year_of_passing"]).strip())
                except (ValueError, TypeError):
                    yop = None

            proj_count = 0
            if row_data.get("project_count") is not None:
                try:
                    proj_count = int(str(row_data["project_count"]).strip())
                except (ValueError, TypeError):
                    proj_count = 0

            batch_name = _str_or_none("batch_name")
            batch_id = batches_by_name.get(batch_name.lower()) if batch_name else None

            existing_intern = db.query(Intern).filter(Intern.email == email_val).first()
            if existing_intern:
                existing_intern.name = name_val
                existing_intern.mobile_no = _str_or_none("mobile_no")
                existing_intern.course = _str_or_none("course")
                existing_intern.department = _str_or_none("department") or existing_intern.department
                existing_intern.mode = _str_or_none("mode") or existing_intern.mode
                if batch_id:
                    existing_intern.batch_id = batch_id
                existing_intern.timing = _str_or_none("timing")
                existing_intern.major = _str_or_none("major")
                existing_intern.duration = _str_or_none("duration")
                existing_intern.institution = _str_or_none("institution")
                existing_intern.year_of_passing = yop
                existing_intern.date_of_birth = dob
                existing_intern.actual_start_month = _str_or_none("actual_start_month")
                existing_intern.actual_end_month = _str_or_none("actual_end_month")
                existing_intern.github_url = _str_or_none("github_url")
                existing_intern.linkedin_url = _str_or_none("linkedin_url")
                existing_intern.project_count = proj_count
                existing_intern.status = _str_or_none("status") or existing_intern.status
                existing_intern.english_class_taken = _str_or_none("english_class_taken")
                existing_intern.start_date = start_dt
                existing_intern.end_date = end_dt
                db.commit()
                updated += 1
                continue

            existing_user = db.query(User).filter(User.email == email_val).first()
            if not existing_user:
                user_obj = User(
                    email=email_val,
                    hashed_password=get_password_hash("intern123"),
                    first_name=name_val.split(" ")[0],
                    last_name=" ".join(name_val.split(" ")[1:]) if len(name_val.split(" ")) > 1 else "",
                    role_id=intern_role.id,
                    is_active=True,
                )
                db.add(user_obj)
                db.commit()
                db.refresh(user_obj)
            else:
                user_obj = existing_user

            year = date.today().year
            count = db.query(Intern).count() + 1
            gen_id = f"INT-{year}-{count:03d}"

            new_intern = Intern(
                user_id=user_obj.id,
                intern_id=gen_id,
                name=name_val,
                email=email_val,
                mobile_no=_str_or_none("mobile_no"),
                course=_str_or_none("course"),
                department=_str_or_none("department") or "Engineering",
                mode=_str_or_none("mode") or "Training mode",
                batch_id=batch_id,
                timing=_str_or_none("timing"),
                major=_str_or_none("major"),
                duration=_str_or_none("duration"),
                institution=_str_or_none("institution"),
                year_of_passing=yop,
                date_of_birth=dob,
                actual_start_month=_str_or_none("actual_start_month"),
                actual_end_month=_str_or_none("actual_end_month"),
                github_url=_str_or_none("github_url"),
                linkedin_url=_str_or_none("linkedin_url"),
                project_count=proj_count,
                status=_str_or_none("status") or "ACTIVE",
                english_class_taken=_str_or_none("english_class_taken"),
                start_date=start_dt,
                end_date=end_dt,
            )
            db.add(new_intern)
            db.commit()
            created += 1
        except HTTPException as he:
            db.rollback()
            errors.append(f"Row {row_idx}: {he.detail}")
        except Exception as e:
            db.rollback()
            errors.append(f"Row {row_idx}: {str(e)}")

    return {"created": created, "updated": updated, "errors": errors, "total_rows": ws.max_row - 1}


# ─────────────────────────────────────────────────────────────
# 3. Tasks Management (Admin / Mentor assign tasks)
# ─────────────────────────────────────────────────────────────

@router.get("/tasks")
def get_all_tasks(
    intern_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    query = db.query(InternTask)
    if intern_id:
        try:
            query = query.filter(InternTask.intern_id == uuid.UUID(intern_id))
        except ValueError:
            pass
    tasks = query.order_by(InternTask.created_at.desc()).all()
    return [
        {
            "id": str(t.id),
            "intern_id": str(t.intern_id),
            "intern_name": t.intern.name if t.intern else "Unknown",
            "title": t.title,
            "description": t.description,
            "priority": t.priority,
            "due_date": str(t.due_date) if t.due_date else None,
            "status": t.status,
            "submission_link": t.submission_link,
            "submission_notes": t.submission_notes,
            "mentor_remarks": t.mentor_remarks,
            "created_at": str(t.created_at.date()),
        }
        for t in tasks
    ]


@router.post("/tasks")
def create_intern_task(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern_id_str = data.get("intern_id")
    title = data.get("title")
    description = data.get("description")
    priority = data.get("priority", "MEDIUM")
    due_date_str = data.get("due_date")

    if not intern_id_str or not title:
        raise HTTPException(status_code=400, detail="Intern ID and task title are required")

    task = InternTask(
        intern_id=uuid.UUID(intern_id_str),
        title=title,
        description=description,
        priority=priority,
        due_date=datetime.strptime(due_date_str, "%Y-%m-%d").date() if due_date_str else None,
        assigned_by=current_user.id,
        status="ASSIGNED"
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"message": "Task assigned to intern successfully!", "id": str(task.id)}


@router.put("/tasks/{task_id}/review")
def review_intern_task(
    task_id: str,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    task = db.query(InternTask).filter(InternTask.id == uuid.UUID(task_id)).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    status_val = data.get("status")
    remarks = data.get("remarks")

    if status_val:
        task.status = status_val
    if remarks:
        task.mentor_remarks = remarks
    db.commit()
    return {"message": "Task review updated successfully!"}


@router.put("/tasks/{task_id}")
def update_intern_task(
    task_id: str,
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    task = db.query(InternTask).filter(InternTask.id == uuid.UUID(task_id)).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    if "title" in data and data["title"]:
        task.title = data["title"]
    if "description" in data:
        task.description = data["description"]
    if "priority" in data and data["priority"]:
        task.priority = data["priority"]
    if "status" in data and data["status"]:
        task.status = data["status"]
    if "due_date" in data:
        task.due_date = datetime.strptime(str(data["due_date"]), "%Y-%m-%d").date() if data["due_date"] else None
    if "mentor_remarks" in data:
        task.mentor_remarks = data["mentor_remarks"]

    db.commit()
    return {"message": "Task updated successfully!", "id": str(task.id)}


@router.delete("/tasks/{task_id}")
def delete_intern_task(
    task_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    task = db.query(InternTask).filter(InternTask.id == uuid.UUID(task_id)).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    db.delete(task)
    db.commit()
    return {"message": "Task deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 4. Reports Review (Daily & Weekly)
# ─────────────────────────────────────────────────────────────

@router.get("/reports/daily")
def get_daily_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    reports = db.query(InternDailyReport).order_by(InternDailyReport.report_date.desc()).all()
    return [
        {
            "id": str(r.id),
            "intern_name": r.intern.name if r.intern else "Intern",
            "report_date": str(r.report_date),
            "tasks_completed": r.tasks_completed,
            "work_description": r.work_description,
            "challenges": r.challenges,
            "next_day_plan": r.next_day_plan,
            "status": r.status,
            "mentor_remarks": r.mentor_remarks,
        }
        for r in reports
    ]


@router.get("/reports/weekly")
def get_weekly_reports(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    reports = db.query(InternWeeklyReport).order_by(InternWeeklyReport.created_at.desc()).all()
    return [
        {
            "id": str(r.id),
            "intern_name": r.intern.name if r.intern else "Intern",
            "week_number": r.week_number,
            "summary": r.summary,
            "completed_tasks": r.completed_tasks,
            "pending_tasks": r.pending_tasks,
            "progress": r.progress,
            "learning_outcomes": r.learning_outcomes,
            "status": r.status,
            "mentor_feedback": r.mentor_feedback,
        }
        for r in reports
    ]


# ─────────────────────────────────────────────────────────────
# 5. Intern Evaluation (Performance Scoring)
# ─────────────────────────────────────────────────────────────

@router.post("/evaluations")
def submit_intern_evaluation(
    data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern_id_str = data.get("intern_id")
    tech = float(data.get("technical_score", 0))
    comm = float(data.get("communication_score", 0))
    prob = float(data.get("problem_solving_score", 0))
    rep = float(data.get("report_submission_score", 0))
    overall = round((tech + comm + prob + rep) / 4, 1)

    eval_obj = InternEvaluation(
        intern_id=uuid.UUID(intern_id_str),
        technical_score=tech,
        communication_score=comm,
        problem_solving_score=prob,
        report_submission_score=rep,
        overall_score=overall,
        remarks=data.get("remarks")
    )
    db.add(eval_obj)
    db.commit()
    return {"message": "Evaluation submitted successfully!", "overall_score": overall}
