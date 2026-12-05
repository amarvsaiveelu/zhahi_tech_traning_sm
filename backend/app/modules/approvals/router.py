from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel

from app.db.database import get_db
from app.api.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.students.models import Student
from app.modules.internships.models import Intern
from app.modules.notifications.models import Notification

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
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)

    pending_student_certs = db.query(Student).filter(Student.is_certificate_approved == False).count()
    pending_intern_certs = db.query(Intern).filter(Intern.is_certificate_approved == False).count()

    pending_student_resources = db.query(Student).filter(Student.resource_access_status == "PENDING").count()
    pending_intern_resources = db.query(Intern).filter(Intern.resource_access_status == "PENDING").count()

    return {
        "pending_certificates": pending_student_certs + pending_intern_certs,
        "pending_resources": pending_student_resources + pending_intern_resources,
        "pending_student_certificates": pending_student_certs,
        "pending_intern_certificates": pending_intern_certs,
        "pending_student_resources": pending_student_resources,
        "pending_intern_resources": pending_intern_resources,
    }


# ─────────────────────────────────────────────────────────────
# 1. CERTIFICATE APPROVALS
# ─────────────────────────────────────────────────────────────

@router.get("/certificates")
def list_certificate_approvals(
    status_filter: Optional[str] = None,  # 'ALL', 'PENDING', 'APPROVED'
    type_filter: Optional[str] = None,    # 'ALL', 'STUDENT', 'INTERN'
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)

    records = []

    # Students
    if not type_filter or type_filter in ["ALL", "STUDENT"]:
        sq = db.query(Student)
        if status_filter == "PENDING":
            sq = sq.filter(Student.is_certificate_approved == False)
        elif status_filter == "APPROVED":
            sq = sq.filter(Student.is_certificate_approved == True)
        
        for s in sq.all():
            records.append({
                "id": str(s.id),
                "type": "STUDENT",
                "name": s.name,
                "email": s.email,
                "phone": s.mobile_no,
                "course_or_program": s.course_name,
                "batch_or_department": s.batch,
                "enrollment_date": str(s.joining_date) if s.joining_date else None,
                "is_approved": bool(s.is_certificate_approved),
                "certificate_no": s.certificate_no or f"ZH-{str(s.id)[:8].upper()}-2026",
                "issue_date": str(s.issue_date) if s.issue_date else None,
            })

    # Interns
    if not type_filter or type_filter in ["ALL", "INTERN"]:
        iq = db.query(Intern)
        if status_filter == "PENDING":
            iq = iq.filter(Intern.is_certificate_approved == False)
        elif status_filter == "APPROVED":
            iq = iq.filter(Intern.is_certificate_approved == True)

        for i in iq.all():
            records.append({
                "id": str(i.id),
                "type": "INTERN",
                "name": i.name,
                "email": i.email,
                "phone": i.mobile_no,
                "course_or_program": i.program.title if i.program else "Software Engineering Internship",
                "batch_or_department": i.department or "Engineering",
                "enrollment_date": str(i.start_date) if i.start_date else None,
                "is_approved": bool(i.is_certificate_approved),
                "certificate_no": f"ZH-INT-{i.intern_id.replace('INT-', '')}-2026" if i.intern_id else None,
                "issue_date": str(i.end_date) if i.end_date else None,
            })

    return records


@router.put("/certificates/{target_type}/{target_id}")
def update_certificate_approval(
    target_type: str,  # 'student' or 'intern'
    target_id: UUID,
    payload: CertificateApprovalPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)

    if target_type.lower() == "student":
        student = db.query(Student).filter(Student.id == target_id).first()
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        student.is_certificate_approved = payload.approved
        if payload.approved:
            if not student.certificate_no:
                student.certificate_no = f"ZH-{str(student.id)[:8].upper()}-2026"
            if not student.issue_date:
                student.issue_date = date.today()
            
            # Send notification to student user
            if student.user_id:
                db.add(Notification(
                    user_id=student.user_id,
                    title="🎓 Course Certificate Approved!",
                    message=f"Congratulations {student.name}! Your completion certificate for {student.course_name} has been verified and approved by Admin & HR. You can now view and print it.",
                    type="certificate_approved",
                    related_id=str(student.id),
                    is_read=False,
                ))
        db.commit()
        return {"message": f"Student certificate {'approved' if payload.approved else 'locked'} successfully."}

    elif target_type.lower() == "intern":
        intern = db.query(Intern).filter(Intern.id == target_id).first()
        if not intern:
            raise HTTPException(status_code=404, detail="Intern not found")
        intern.is_certificate_approved = payload.approved
        if payload.approved:
            if intern.user_id:
                db.add(Notification(
                    user_id=intern.user_id,
                    title="🏆 Internship Certificate Accredited!",
                    message=f"Congratulations {intern.name}! Your engineering internship completion has been verified and approved by Admin & HR. Your official certificate is now ready to view & print.",
                    type="certificate_approved",
                    related_id=str(intern.id),
                    is_read=False,
                ))
        db.commit()
        return {"message": f"Intern certificate {'approved' if payload.approved else 'locked'} successfully."}

    raise HTTPException(status_code=400, detail="Invalid target type (must be 'student' or 'intern')")


# ─────────────────────────────────────────────────────────────
# 2. RESOURCE ACCESS REQUESTS & APPROVALS
# ─────────────────────────────────────────────────────────────

@router.get("/resources")
def list_resource_access_requests(
    status_filter: Optional[str] = None,  # 'ALL', 'PENDING', 'APPROVED', 'LOCKED'
    type_filter: Optional[str] = None,    # 'ALL', 'STUDENT', 'INTERN'
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)

    records = []

    # Students
    if not type_filter or type_filter in ["ALL", "STUDENT"]:
        sq = db.query(Student)
        if status_filter and status_filter != "ALL":
            sq = sq.filter(Student.resource_access_status == status_filter)

        for s in sq.all():
            records.append({
                "id": str(s.id),
                "type": "STUDENT",
                "name": s.name,
                "email": s.email,
                "phone": s.mobile_no,
                "course_or_program": s.course_name,
                "batch_or_department": s.batch,
                "resource_access_status": s.resource_access_status or "LOCKED",
            })

    # Interns
    if not type_filter or type_filter in ["ALL", "INTERN"]:
        iq = db.query(Intern)
        if status_filter and status_filter != "ALL":
            iq = iq.filter(Intern.resource_access_status == status_filter)

        for i in iq.all():
            records.append({
                "id": str(i.id),
                "type": "INTERN",
                "name": i.name,
                "email": i.email,
                "phone": i.mobile_no,
                "course_or_program": i.program.title if i.program else "Software Engineering Internship",
                "batch_or_department": i.department or "Engineering",
                "resource_access_status": i.resource_access_status or "LOCKED",
            })

    return records


@router.put("/resources/{target_type}/{target_id}")
def update_resource_access_status(
    target_type: str,  # 'student' or 'intern'
    target_id: UUID,
    payload: ResourceAccessPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _check_admin_or_hr(current_user)
    new_status = payload.status.upper()
    if new_status not in ["APPROVED", "LOCKED", "PENDING"]:
        raise HTTPException(status_code=400, detail="Status must be APPROVED, LOCKED, or PENDING")

    if target_type.lower() == "student":
        student = db.query(Student).filter(Student.id == target_id).first()
        if not student:
            raise HTTPException(status_code=404, detail="Student not found")
        student.resource_access_status = new_status
        if new_status == "APPROVED" and student.user_id:
            db.add(Notification(
                user_id=student.user_id,
                title="🎉 Course Resource Access Approved!",
                message="Admin & HR have approved your access to learning materials. You can now read and download course PDFs and guides.",
                type="resource_approved",
                related_id=str(student.id),
                is_read=False,
            ))
        db.commit()
        return {"message": f"Student resource access updated to {new_status}."}

    elif target_type.lower() == "intern":
        intern = db.query(Intern).filter(Intern.id == target_id).first()
        if not intern:
            raise HTTPException(status_code=404, detail="Intern not found")
        intern.resource_access_status = new_status
        if new_status == "APPROVED" and intern.user_id:
            db.add(Notification(
                user_id=intern.user_id,
                title="⚡ Engineering Resource Access Approved!",
                message="Admin & HR have approved your access to engineering handbooks, guides, and technical cheatsheets.",
                type="resource_approved",
                related_id=str(intern.id),
                is_read=False,
            ))
        db.commit()
        return {"message": f"Intern resource access updated to {new_status}."}

    raise HTTPException(status_code=400, detail="Invalid target type (must be 'student' or 'intern')")
