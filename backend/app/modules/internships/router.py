import io
import re
import uuid
from datetime import date, datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pymongo.database import Database

from app.db.database import clean_doc, clean_docs, get_db, get_next_sequence, new_id, to_mongo
from app.modules.auth.models import User
from app.modules.auth.services import get_or_create_role
from app.api.dependencies import require_roles
from app.core.security import get_password_hash

router = APIRouter()


# ─────────────────────────────────────────────────────────────
# 1. Programs Management (Admin / Staff)
# ─────────────────────────────────────────────────────────────

@router.get("/programs")
def get_programs(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    programs = clean_docs(list(db["internship_programs"].find()))
    results = []
    for p in programs:
        intern_count = db["interns"].count_documents({"program_id": p["id"]})
        results.append({
            "id": p["id"],
            "title": p["title"],
            "description": p.get("description"),
            "department": p["department"],
            "duration": p["duration"],
            "start_date": str(p["start_date"]),
            "end_date": str(p["end_date"]),
            "internship_type": p.get("internship_type", "Full-time"),
            "is_active": p.get("is_active", True),
            "intern_count": intern_count,
        })
    return results


@router.post("/programs")
def create_program(
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    title = data.get("title")
    department = data.get("department")
    duration = data.get("duration", "3 Months")
    start_date_str = data.get("start_date")
    end_date_str = data.get("end_date")

    if not title or not department or not start_date_str or not end_date_str:
        raise HTTPException(status_code=400, detail="Title, department, and start/end dates are required")

    pid = get_next_sequence(db, "internship_programs")
    doc = to_mongo({
        "id": pid,
        "title": title,
        "description": data.get("description"),
        "department": department,
        "duration": duration,
        "start_date": datetime.strptime(start_date_str, "%Y-%m-%d").date(),
        "end_date": datetime.strptime(end_date_str, "%Y-%m-%d").date(),
        "internship_type": data.get("internship_type", "Full-time"),
        "is_active": True,
        "created_at": datetime.utcnow(),
    })
    db["internship_programs"].insert_one(doc)
    return {"message": "Internship program created successfully!", "id": pid}


@router.put("/programs/{program_id}")
def update_program(
    program_id: int,
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    program = clean_doc(db["internship_programs"].find_one({"id": program_id}))
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")

    updates: dict = {}
    if "title" in data and data["title"]:
        updates["title"] = data["title"]
    if "department" in data and data["department"]:
        updates["department"] = data["department"]
    if "description" in data:
        updates["description"] = data["description"]
    if "duration" in data and data["duration"]:
        updates["duration"] = data["duration"]
    if "internship_type" in data and data["internship_type"]:
        updates["internship_type"] = data["internship_type"]
    if "start_date" in data and data["start_date"]:
        updates["start_date"] = datetime.strptime(str(data["start_date"]), "%Y-%m-%d").date().isoformat()
    if "end_date" in data and data["end_date"]:
        updates["end_date"] = datetime.strptime(str(data["end_date"]), "%Y-%m-%d").date().isoformat()

    if updates:
        db["internship_programs"].update_one({"id": program_id}, {"$set": updates})
    return {"message": "Program updated successfully", "id": program_id}


@router.delete("/programs/{program_id}")
def delete_program(
    program_id: int,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    program = db["internship_programs"].find_one({"id": program_id})
    if not program:
        raise HTTPException(status_code=404, detail="Program not found")

    db["interns"].update_many({"program_id": program_id}, {"$set": {"program_id": None}})
    db["internship_programs"].delete_one({"id": program_id})
    return {"message": "Program deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 2. Interns Directory & Registration (Admin / Mentor)
# ─────────────────────────────────────────────────────────────

@router.get("/interns")
def get_all_interns(
    search: Optional[str] = None,
    program_id: Optional[int] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    query: dict = {}
    if program_id:
        query["program_id"] = program_id
    if search:
        regex = {"$regex": re.escape(search.lower()), "$options": "i"}
        query["$or"] = [{"name": regex}, {"email": regex}, {"intern_id": regex}]

    interns = clean_docs(list(db["interns"].find(query).sort("created_at", -1)))
    programs_map = {p["id"]: p for p in clean_docs(list(db["internship_programs"].find()))}
    batches_map = {str(b["id"]): b for b in clean_docs(list(db["batches"].find()))}
    staff_map = {str(s["id"]): s for s in clean_docs(list(db["staff"].find()))}
    users_map = {str(u["id"]): u for u in clean_docs(list(db["users"].find()))}

    all_tasks = clean_docs(list(db["intern_tasks"].find()))
    tasks_by_intern: dict = {}
    for t in all_tasks:
        tasks_by_intern.setdefault(str(t["intern_id"]), []).append(t)

    output = []
    for i in interns:
        iid = str(i["id"])
        mentor = staff_map.get(str(i.get("mentor_id"))) if i.get("mentor_id") else None
        mentor_user = users_map.get(str(mentor.get("user_id"))) if mentor else None
        mentor_name = f"{mentor_user.first_name} {mentor_user.last_name}" if mentor_user else "Unassigned"

        prog = programs_map.get(i.get("program_id"))
        batch = batches_map.get(str(i.get("batch_id"))) if i.get("batch_id") else None
        itasks = tasks_by_intern.get(iid, [])
        tot_tasks = len(itasks)
        comp_tasks = sum(1 for t in itasks if t.get("status") in ["COMPLETED", "APPROVED"])
        progress = round((comp_tasks / tot_tasks * 100) if tot_tasks > 0 else 0, 1)

        output.append({
            "id": iid,
            "intern_id": i["intern_id"],
            "name": i["name"],
            "email": i["email"],
            "mobile_no": i.get("mobile_no"),
            "course": i.get("course") or (prog["title"] if prog else i.get("department")) or "",
            "department": i.get("department"),
            "mode": i.get("mode") or "Training mode",
            "batch_id": str(i["batch_id"]) if i.get("batch_id") else None,
            "batch_name": batch["name"] if batch else None,
            "venue": i.get("venue") or "",
            "timing": i.get("timing") or "",
            "major": i.get("major") or "",
            "duration": i.get("duration") or (prog["duration"] if prog else "") or "",
            "institution": i.get("institution") or "",
            "year_of_passing": i.get("year_of_passing"),
            "date_of_birth": str(i["date_of_birth"]) if i.get("date_of_birth") else None,
            "actual_start_month": i.get("actual_start_month") or "",
            "actual_end_month": i.get("actual_end_month") or "",
            "github_url": i.get("github_url") or "",
            "linkedin_url": i.get("linkedin_url") or "",
            "project_count": i["project_count"] if i.get("project_count") is not None else 0,
            "english_class_taken": i.get("english_class_taken") or "",
            "program_title": prog["title"] if prog else "General Internship",
            "program_id": i.get("program_id"),
            "mentor_id": str(i["mentor_id"]) if i.get("mentor_id") else None,
            "mentor_name": mentor_name,
            "start_date": str(i["start_date"]),
            "end_date": str(i["end_date"]),
            "status": i.get("status", "ACTIVE"),
            "total_tasks": tot_tasks,
            "completed_tasks": comp_tasks,
            "progress": progress,
        })
    return output


@router.post("/interns")
def register_intern(
    data: dict,
    db: Database = Depends(get_db),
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
        slug = re.sub(r"[^a-z0-9]", "", name.lower())[:20] or "intern"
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

    existing_user = clean_doc(db["users"].find_one({"email": email}))
    if existing_user:
        r = clean_doc(db["roles"].find_one({"id": existing_user.get("role_id")}))
        if r and r.get("name") == "Intern":
            raise HTTPException(status_code=400, detail="An intern with this email already exists")

    intern_role = get_or_create_role(db, "Intern", permissions=["intern:access", "read:self"])

    if not existing_user:
        uid = new_id()
        db["users"].insert_one({
            "id": uid,
            "email": email,
            "hashed_password": get_password_hash("intern123"),
            "first_name": name.split(" ")[0],
            "last_name": " ".join(name.split(" ")[1:]) if len(name.split(" ")) > 1 else "",
            "role_id": intern_role["id"],
            "is_active": True,
        })
    else:
        uid = str(existing_user["id"])

    year = date.today().year
    count = db["interns"].count_documents({}) + 1
    gen_id = f"INT-{year}-{count:03d}"

    mentor_uuid = None
    if mentor_id_str:
        try:
            mentor_uuid = str(uuid.UUID(mentor_id_str))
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

    intern_doc = to_mongo({
        "id": new_id(),
        "user_id": uid,
        "intern_id": gen_id,
        "program_id": program_id,
        "mentor_id": mentor_uuid,
        "name": name,
        "email": email,
        "mobile_no": mobile_no,
        "course": data.get("course") or None,
        "department": department,
        "mode": mode,
        "batch_id": None,
        "venue": None,
        "timing": data.get("timing") or None,
        "major": data.get("major") or None,
        "duration": data.get("duration") or None,
        "institution": data.get("institution") or None,
        "year_of_passing": yop_val,
        "date_of_birth": dob_val,
        "actual_start_month": data.get("actual_start_month") or None,
        "actual_end_month": data.get("actual_end_month") or None,
        "github_url": data.get("github_url") or None,
        "linkedin_url": data.get("linkedin_url") or None,
        "project_count": proj_count_val,
        "english_class_taken": data.get("english_class_taken") or None,
        "start_date": start_dt,
        "end_date": end_dt,
        "status": data.get("status") or "ACTIVE",
        "is_certificate_approved": False,
        "resource_access_status": "LOCKED",
        "created_at": datetime.utcnow(),
    })
    db["interns"].insert_one(intern_doc)

    return {
        "message": "Intern registered successfully!",
        "intern_id": gen_id,
        "email": email,
        "default_password": "intern123",
    }


@router.put("/interns/{intern_id}")
def update_intern(
    intern_id: uuid.UUID,
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    iid = str(intern_id)
    intern = clean_doc(db["interns"].find_one({"id": iid}))
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    updates: dict = {}
    if "name" in data and data["name"]:
        updates["name"] = data["name"]
        if intern.get("user_id"):
            db["users"].update_one(
                {"id": str(intern["user_id"])},
                {"$set": {
                    "first_name": data["name"].split(" ")[0],
                    "last_name": " ".join(data["name"].split(" ")[1:]) if len(data["name"].split(" ")) > 1 else "",
                }},
            )
    if "mobile_no" in data:
        updates["mobile_no"] = data["mobile_no"]
    if "course" in data:
        updates["course"] = data["course"] or None
    if "department" in data:
        updates["department"] = data["department"]
    if "mode" in data and data["mode"]:
        updates["mode"] = data["mode"]
    if "timing" in data:
        updates["timing"] = data["timing"] or None
    if "major" in data:
        updates["major"] = data["major"] or None
    if "duration" in data:
        updates["duration"] = data["duration"] or None
    if "institution" in data:
        updates["institution"] = data["institution"] or None
    if "year_of_passing" in data:
        try:
            updates["year_of_passing"] = int(data["year_of_passing"]) if data["year_of_passing"] not in (None, "") else None
        except (ValueError, TypeError):
            pass
    if "date_of_birth" in data:
        if data["date_of_birth"]:
            try:
                updates["date_of_birth"] = datetime.strptime(str(data["date_of_birth"]), "%Y-%m-%d").date()
            except ValueError:
                pass
        else:
            updates["date_of_birth"] = None
    if "actual_start_month" in data:
        updates["actual_start_month"] = data["actual_start_month"] or None
    if "actual_end_month" in data:
        updates["actual_end_month"] = data["actual_end_month"] or None
    if "github_url" in data:
        updates["github_url"] = data["github_url"] or None
    if "linkedin_url" in data:
        updates["linkedin_url"] = data["linkedin_url"] or None
    if "project_count" in data:
        try:
            updates["project_count"] = int(data["project_count"]) if data["project_count"] not in (None, "") else 0
        except (ValueError, TypeError):
            pass
    if "english_class_taken" in data:
        updates["english_class_taken"] = data["english_class_taken"] or None
    if "batch_id" in data:
        if data["batch_id"]:
            try:
                updates["batch_id"] = str(uuid.UUID(str(data["batch_id"])))
            except ValueError:
                updates["batch_id"] = None
        else:
            updates["batch_id"] = None
    if "venue" in data:
        updates["venue"] = data["venue"] or None
    if "status" in data and data["status"]:
        updates["status"] = data["status"]
    if "program_id" in data:
        updates["program_id"] = data["program_id"] or None
    if "mentor_id" in data:
        if data["mentor_id"]:
            try:
                updates["mentor_id"] = str(uuid.UUID(str(data["mentor_id"])))
            except ValueError:
                updates["mentor_id"] = None
        else:
            updates["mentor_id"] = None
    if "start_date" in data and data["start_date"]:
        updates["start_date"] = datetime.strptime(str(data["start_date"]), "%Y-%m-%d").date()
    if "end_date" in data and data["end_date"]:
        updates["end_date"] = datetime.strptime(str(data["end_date"]), "%Y-%m-%d").date()

    if updates:
        db["interns"].update_one({"id": iid}, {"$set": to_mongo(updates)})
    return {"message": "Intern updated successfully", "id": iid}


@router.delete("/interns/{intern_id}")
def delete_intern(
    intern_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    iid = str(intern_id)
    intern = clean_doc(db["interns"].find_one({"id": iid}))
    if not intern:
        raise HTTPException(status_code=404, detail="Intern not found")

    if intern.get("user_id"):
        db["users"].update_one({"id": str(intern["user_id"])}, {"$set": {"is_active": False}})

    db["intern_tasks"].delete_many({"intern_id": iid})
    db["intern_projects"].delete_many({"intern_id": iid})
    db["intern_daily_reports"].delete_many({"intern_id": iid})
    db["intern_weekly_reports"].delete_many({"intern_id": iid})
    db["intern_evaluations"].delete_many({"intern_id": iid})
    db["intern_meetings"].delete_many({"intern_id": iid})
    db["intern_attendance"].delete_many({"intern_id": iid})
    db["interns"].delete_one({"id": iid})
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
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    from openpyxl import load_workbook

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

    intern_role = get_or_create_role(db, "Intern", permissions=["intern:access", "read:self"])

    batches_by_name = {
        (b.get("name") or "").strip().lower(): str(b["id"])
        for b in db["batches"].find()
        if b.get("name")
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

            existing_intern = clean_doc(db["interns"].find_one({"email": email_val}))
            if existing_intern:
                updates = to_mongo({
                    "name": name_val,
                    "mobile_no": _str_or_none("mobile_no"),
                    "course": _str_or_none("course"),
                    "department": _str_or_none("department") or existing_intern.get("department"),
                    "mode": _str_or_none("mode") or existing_intern.get("mode"),
                    "timing": _str_or_none("timing"),
                    "major": _str_or_none("major"),
                    "duration": _str_or_none("duration"),
                    "institution": _str_or_none("institution"),
                    "year_of_passing": yop,
                    "date_of_birth": dob,
                    "actual_start_month": _str_or_none("actual_start_month"),
                    "actual_end_month": _str_or_none("actual_end_month"),
                    "github_url": _str_or_none("github_url"),
                    "linkedin_url": _str_or_none("linkedin_url"),
                    "project_count": proj_count,
                    "status": _str_or_none("status") or existing_intern.get("status"),
                    "english_class_taken": _str_or_none("english_class_taken"),
                    "start_date": start_dt,
                    "end_date": end_dt,
                })
                if batch_id:
                    updates["batch_id"] = batch_id
                db["interns"].update_one({"id": str(existing_intern["id"])}, {"$set": updates})
                updated += 1
                continue

            existing_user = clean_doc(db["users"].find_one({"email": email_val}))
            if not existing_user:
                uid = new_id()
                db["users"].insert_one({
                    "id": uid,
                    "email": email_val,
                    "hashed_password": get_password_hash("intern123"),
                    "first_name": name_val.split(" ")[0],
                    "last_name": " ".join(name_val.split(" ")[1:]) if len(name_val.split(" ")) > 1 else "",
                    "role_id": intern_role["id"],
                    "is_active": True,
                })
            else:
                uid = str(existing_user["id"])

            year = date.today().year
            count = db["interns"].count_documents({}) + 1
            gen_id = f"INT-{year}-{count:03d}"

            db["interns"].insert_one(to_mongo({
                "id": new_id(),
                "user_id": uid,
                "intern_id": gen_id,
                "name": name_val,
                "email": email_val,
                "mobile_no": _str_or_none("mobile_no"),
                "course": _str_or_none("course"),
                "department": _str_or_none("department") or "Engineering",
                "mode": _str_or_none("mode") or "Training mode",
                "batch_id": batch_id,
                "timing": _str_or_none("timing"),
                "major": _str_or_none("major"),
                "duration": _str_or_none("duration"),
                "institution": _str_or_none("institution"),
                "year_of_passing": yop,
                "date_of_birth": dob,
                "actual_start_month": _str_or_none("actual_start_month"),
                "actual_end_month": _str_or_none("actual_end_month"),
                "github_url": _str_or_none("github_url"),
                "linkedin_url": _str_or_none("linkedin_url"),
                "project_count": proj_count,
                "status": _str_or_none("status") or "ACTIVE",
                "english_class_taken": _str_or_none("english_class_taken"),
                "start_date": start_dt,
                "end_date": end_dt,
                "is_certificate_approved": False,
                "resource_access_status": "LOCKED",
                "created_at": datetime.utcnow(),
            }))
            created += 1
        except HTTPException as he:
            errors.append(f"Row {row_idx}: {he.detail}")
        except Exception as e:
            errors.append(f"Row {row_idx}: {str(e)}")

    return {"created": created, "updated": updated, "errors": errors, "total_rows": ws.max_row - 1}


# ─────────────────────────────────────────────────────────────
# 3. Tasks Management (Admin / Mentor assign tasks)
# ─────────────────────────────────────────────────────────────

@router.get("/tasks")
def get_all_tasks(
    intern_id: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    query: dict = {}
    if intern_id:
        try:
            query["intern_id"] = str(uuid.UUID(intern_id))
        except ValueError:
            pass
    tasks = clean_docs(list(db["intern_tasks"].find(query).sort("created_at", -1)))
    interns_map = {str(i["id"]): i for i in clean_docs(list(db["interns"].find()))}
    return [
        {
            "id": str(t["id"]),
            "intern_id": str(t["intern_id"]),
            "intern_name": interns_map[str(t["intern_id"])]["name"] if str(t["intern_id"]) in interns_map else "Unknown",
            "title": t["title"],
            "description": t.get("description"),
            "priority": t.get("priority", "MEDIUM"),
            "due_date": str(t["due_date"]) if t.get("due_date") else None,
            "status": t.get("status", "ASSIGNED"),
            "submission_link": t.get("submission_link"),
            "submission_notes": t.get("submission_notes"),
            "mentor_remarks": t.get("mentor_remarks"),
            "created_at": str(t["created_at"].date()) if isinstance(t.get("created_at"), datetime) else str(t.get("created_at", "")),
        }
        for t in tasks
    ]


@router.post("/tasks")
def create_intern_task(
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern_id_str = data.get("intern_id")
    title = data.get("title")
    description = data.get("description")
    priority = data.get("priority", "MEDIUM")
    due_date_str = data.get("due_date")

    if not intern_id_str or not title:
        raise HTTPException(status_code=400, detail="Intern ID and task title are required")

    tid = new_id()
    now = datetime.utcnow()
    db["intern_tasks"].insert_one(to_mongo({
        "id": tid,
        "intern_id": str(uuid.UUID(intern_id_str)),
        "title": title,
        "description": description,
        "priority": priority,
        "due_date": datetime.strptime(due_date_str, "%Y-%m-%d").date() if due_date_str else None,
        "assigned_by": str(current_user.id),
        "status": "ASSIGNED",
        "submission_link": None,
        "submission_notes": None,
        "mentor_remarks": None,
        "created_at": now,
        "updated_at": now,
    }))
    return {"message": "Task assigned to intern successfully!", "id": tid}


@router.put("/tasks/{task_id}/review")
def review_intern_task(
    task_id: str,
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    tid = str(uuid.UUID(task_id))
    task = db["intern_tasks"].find_one({"id": tid})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    updates: dict = {"updated_at": datetime.utcnow()}
    if data.get("status"):
        updates["status"] = data["status"]
    if data.get("remarks"):
        updates["mentor_remarks"] = data["remarks"]
    db["intern_tasks"].update_one({"id": tid}, {"$set": updates})
    return {"message": "Task review updated successfully!"}


@router.put("/tasks/{task_id}")
def update_intern_task(
    task_id: str,
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    tid = str(uuid.UUID(task_id))
    task = db["intern_tasks"].find_one({"id": tid})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    updates: dict = {"updated_at": datetime.utcnow()}
    if "title" in data and data["title"]:
        updates["title"] = data["title"]
    if "description" in data:
        updates["description"] = data["description"]
    if "priority" in data and data["priority"]:
        updates["priority"] = data["priority"]
    if "status" in data and data["status"]:
        updates["status"] = data["status"]
    if "due_date" in data:
        updates["due_date"] = datetime.strptime(str(data["due_date"]), "%Y-%m-%d").date().isoformat() if data["due_date"] else None
    if "mentor_remarks" in data:
        updates["mentor_remarks"] = data["mentor_remarks"]

    db["intern_tasks"].update_one({"id": tid}, {"$set": updates})
    return {"message": "Task updated successfully!", "id": tid}


@router.delete("/tasks/{task_id}")
def delete_intern_task(
    task_id: str,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    res = db["intern_tasks"].delete_one({"id": str(uuid.UUID(task_id))})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 4. Reports Review (Daily & Weekly)
# ─────────────────────────────────────────────────────────────

@router.get("/reports/daily")
def get_daily_reports(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    reports = clean_docs(list(db["intern_daily_reports"].find().sort("report_date", -1)))
    interns_map = {str(i["id"]): i for i in clean_docs(list(db["interns"].find()))}
    return [
        {
            "id": str(r["id"]),
            "intern_name": interns_map[str(r["intern_id"])]["name"] if str(r["intern_id"]) in interns_map else "Intern",
            "report_date": str(r["report_date"]),
            "tasks_completed": r["tasks_completed"],
            "work_description": r["work_description"],
            "challenges": r.get("challenges"),
            "next_day_plan": r.get("next_day_plan"),
            "status": r.get("status", "SUBMITTED"),
            "mentor_remarks": r.get("mentor_remarks"),
        }
        for r in reports
    ]


@router.get("/reports/weekly")
def get_weekly_reports(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    reports = clean_docs(list(db["intern_weekly_reports"].find().sort("created_at", -1)))
    interns_map = {str(i["id"]): i for i in clean_docs(list(db["interns"].find()))}
    return [
        {
            "id": str(r["id"]),
            "intern_name": interns_map[str(r["intern_id"])]["name"] if str(r["intern_id"]) in interns_map else "Intern",
            "week_number": r["week_number"],
            "summary": r["summary"],
            "completed_tasks": r.get("completed_tasks"),
            "pending_tasks": r.get("pending_tasks"),
            "progress": r.get("progress", 0.0),
            "learning_outcomes": r.get("learning_outcomes"),
            "status": r.get("status", "SUBMITTED"),
            "mentor_feedback": r.get("mentor_feedback"),
        }
        for r in reports
    ]


# ─────────────────────────────────────────────────────────────
# 5. Intern Evaluation (Performance Scoring)
# ─────────────────────────────────────────────────────────────

@router.post("/evaluations")
def submit_intern_evaluation(
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    intern_id_str = data.get("intern_id")
    tech = float(data.get("technical_score", 0))
    comm = float(data.get("communication_score", 0))
    prob = float(data.get("problem_solving_score", 0))
    rep = float(data.get("report_submission_score", 0))
    overall = round((tech + comm + prob + rep) / 4, 1)

    db["intern_evaluations"].insert_one({
        "id": new_id(),
        "intern_id": str(uuid.UUID(intern_id_str)),
        "mentor_id": None,
        "technical_score": tech,
        "communication_score": comm,
        "problem_solving_score": prob,
        "report_submission_score": rep,
        "overall_score": overall,
        "remarks": data.get("remarks"),
        "evaluated_at": datetime.utcnow(),
    })
    return {"message": "Evaluation submitted successfully!", "overall_score": overall}
