from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from uuid import UUID
from datetime import datetime, date
from typing import Optional
from pydantic import BaseModel

from app.db.database import clean_doc, clean_docs, get_db, new_id
from app.api.dependencies import get_current_user
from app.modules.auth.models import User

router = APIRouter()


def _check_admin_or_hr(user: User):
    role_name = user.role.name if user.role else ""
    permissions = user.role.permissions if user.role else []
    if "*" in permissions or role_name in ["SuperAdmin", "Admin", "HR", "Staff"]:
        return True
    raise HTTPException(status_code=403, detail="Not authorized to manage approvals.")


class CertificateApprovalPayload(BaseModel):
    approved: bool
    remarks: Optional[str] = None
    grade: Optional[str] = "Grade A+ (Distinction)"


class ResourceAccessPayload(BaseModel):
    status: str  # "APPROVED" or "LOCKED"


@router.get("/summary")
def get_approvals_summary(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)

    pending_student_certs = db["students"].count_documents({"is_certificate_approved": {"$ne": True}})
    pending_intern_certs = db["interns"].count_documents({"is_certificate_approved": {"$ne": True}})

    pending_student_resources = db["students"].count_documents({"resource_access_status": "PENDING"})
    pending_intern_resources = db["interns"].count_documents({"resource_access_status": "PENDING"})

    return {
        "pending_certificates": pending_student_certs + pending_intern_certs,
        "pending_resources": pending_student_resources + pending_intern_resources,
        "pending_student_certificates": pending_student_certs,
        "pending_intern_certificates": pending_intern_certs,
        "pending_student_resources": pending_student_resources,
        "pending_intern_resources": pending_intern_resources,
    }


@router.get("/certificates")
def list_certificate_approvals(
    status_filter: Optional[str] = None,
    type_filter: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)
    records = []

    if not type_filter or type_filter in ["ALL", "STUDENT"]:
        sq: dict = {}
        if status_filter == "PENDING":
            sq["is_certificate_approved"] = {"$ne": True}
        elif status_filter == "APPROVED":
            sq["is_certificate_approved"] = True

        for s in clean_docs(list(db["students"].find(sq))):
            sid = str(s["id"])
            records.append({
                "id": sid,
                "type": "STUDENT",
                "name": s["name"],
                "email": s["email"],
                "phone": s["mobile_no"],
                "course_or_program": s["course_name"],
                "batch_or_department": s["batch"],
                "enrollment_date": str(s["joining_date"]) if s.get("joining_date") else None,
                "is_approved": bool(s.get("is_certificate_approved")),
                "certificate_no": s.get("certificate_no") or f"ZH-{sid[:8].upper()}-2026",
                "issue_date": str(s["issue_date"]) if s.get("issue_date") else None,
            })

    if not type_filter or type_filter in ["ALL", "INTERN"]:
        iq: dict = {}
        if status_filter == "PENDING":
            iq["is_certificate_approved"] = {"$ne": True}
        elif status_filter == "APPROVED":
            iq["is_certificate_approved"] = True

        programs_map = {p["id"]: p for p in clean_docs(list(db["internship_programs"].find()))}
        for i in clean_docs(list(db["interns"].find(iq))):
            prog = programs_map.get(i.get("program_id"))
            records.append({
                "id": str(i["id"]),
                "type": "INTERN",
                "name": i["name"],
                "email": i["email"],
                "phone": i.get("mobile_no"),
                "course_or_program": prog["title"] if prog else "Software Engineering Internship",
                "batch_or_department": i.get("department") or "Engineering",
                "enrollment_date": str(i["start_date"]) if i.get("start_date") else None,
                "is_approved": bool(i.get("is_certificate_approved")),
                "certificate_no": f"ZH-INT-{i['intern_id'].replace('INT-', '')}-2026" if i.get("intern_id") else None,
                "issue_date": str(i["end_date"]) if i.get("end_date") else None,
            })

    return records


@router.put("/certificates/{target_type}/{target_id}")
def update_certificate_approval(
    target_type: str,
    target_id: UUID,
    payload: CertificateApprovalPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)
    tid = str(target_id)

    if target_type.lower() == "student":
        student = clean_doc(db["students"].find_one({"id": tid}))
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        updates: dict = {"is_certificate_approved": payload.approved}
        if payload.approved:
            if not student.get("certificate_no"):
                updates["certificate_no"] = f"ZH-{tid[:8].upper()}-2026"
            if not student.get("issue_date"):
                updates["issue_date"] = date.today().isoformat()
            if student.get("user_id"):
                db["notifications"].insert_one({
                    "id": new_id(),
                    "user_id": str(student["user_id"]),
                    "title": "🎓 Course Certificate Approved!",
                    "message": f"Congratulations {student['name']}! Your completion certificate for {student['course_name']} has been verified and approved by Admin & HR. You can now view and print it.",
                    "type": "certificate_approved",
                    "related_id": tid,
                    "is_read": False,
                    "created_at": datetime.utcnow(),
                })
        db["students"].update_one({"id": tid}, {"$set": updates})
        return {"message": f"Student certificate {'approved' if payload.approved else 'locked'} successfully."}

    elif target_type.lower() == "intern":
        intern = clean_doc(db["interns"].find_one({"id": tid}))
        if not intern:
            raise HTTPException(status_code=404, detail="Intern not found")
        db["interns"].update_one({"id": tid}, {"$set": {"is_certificate_approved": payload.approved}})
        if payload.approved and intern.get("user_id"):
            db["notifications"].insert_one({
                "id": new_id(),
                "user_id": str(intern["user_id"]),
                "title": "🏆 Internship Certificate Accredited!",
                "message": f"Congratulations {intern['name']}! Your engineering internship completion has been verified and approved by Admin & HR. Your official certificate is now ready to view & print.",
                "type": "certificate_approved",
                "related_id": tid,
                "is_read": False,
                "created_at": datetime.utcnow(),
            })
        return {"message": f"Intern certificate {'approved' if payload.approved else 'locked'} successfully."}

    raise HTTPException(status_code=400, detail="Invalid target type (must be 'student' or 'intern')")


@router.get("/resources")
def list_resource_access_requests(
    status_filter: Optional[str] = None,
    type_filter: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)
    records = []

    if not type_filter or type_filter in ["ALL", "STUDENT"]:
        sq: dict = {}
        if status_filter and status_filter != "ALL":
            sq["resource_access_status"] = status_filter
        for s in clean_docs(list(db["students"].find(sq))):
            records.append({
                "id": str(s["id"]),
                "type": "STUDENT",
                "name": s["name"],
                "email": s["email"],
                "phone": s["mobile_no"],
                "course_or_program": s["course_name"],
                "batch_or_department": s["batch"],
                "resource_access_status": s.get("resource_access_status") or "LOCKED",
            })

    if not type_filter or type_filter in ["ALL", "INTERN"]:
        iq: dict = {}
        if status_filter and status_filter != "ALL":
            iq["resource_access_status"] = status_filter
        programs_map = {p["id"]: p for p in clean_docs(list(db["internship_programs"].find()))}
        for i in clean_docs(list(db["interns"].find(iq))):
            prog = programs_map.get(i.get("program_id"))
            records.append({
                "id": str(i["id"]),
                "type": "INTERN",
                "name": i["name"],
                "email": i["email"],
                "phone": i.get("mobile_no"),
                "course_or_program": prog["title"] if prog else "Software Engineering Internship",
                "batch_or_department": i.get("department") or "Engineering",
                "resource_access_status": i.get("resource_access_status") or "LOCKED",
            })

    return records


@router.put("/resources/{target_type}/{target_id}")
def update_resource_access_status(
    target_type: str,
    target_id: UUID,
    payload: ResourceAccessPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)
    new_status = payload.status.upper()
    if new_status not in ["APPROVED", "LOCKED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Status must be APPROVED, LOCKED, or PENDING")

    tid = str(target_id)
    if target_type.lower() == "student":
        student = clean_doc(db["students"].find_one({"id": tid}))
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        db["students"].update_one({"id": tid}, {"$set": {"resource_access_status": new_status}})
        if new_status == "APPROVED" and student.get("user_id"):
            db["notifications"].insert_one({
                "id": new_id(),
                "user_id": str(student["user_id"]),
                "title": "🎉 Course Resource Access Approved!",
                "message": "Admin & HR have approved your access to learning materials. You can now read and download course PDFs and guides.",
                "type": "resource_approved",
                "related_id": tid,
                "is_read": False,
                "created_at": datetime.utcnow(),
            })
        return {"message": f"Student resource access updated to {new_status}."}

    elif target_type.lower() == "intern":
        intern = clean_doc(db["interns"].find_one({"id": tid}))
        if not intern:
            raise HTTPException(status_code=404, detail="Intern not found")
        db["interns"].update_one({"id": tid}, {"$set": {"resource_access_status": new_status}})
        if new_status == "APPROVED" and intern.get("user_id"):
            db["notifications"].insert_one({
                "id": new_id(),
                "user_id": str(intern["user_id"]),
                "title": "⚡ Engineering Resource Access Approved!",
                "message": "Admin & HR have approved your access to engineering handbooks, guides, and technical cheatsheets.",
                "type": "resource_approved",
                "related_id": tid,
                "is_read": False,
                "created_at": datetime.utcnow(),
            })
        return {"message": f"Intern resource access updated to {new_status}."}

    raise HTTPException(status_code=400, detail="Invalid target type (must be 'student' or 'intern')")
