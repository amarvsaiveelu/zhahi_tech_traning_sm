from typing import List, Optional
from datetime import date
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.modules.students.models_leave import StudentLeave
from app.modules.students.models import Student
from app.modules.students.schemas_leave import StudentLeaveCreate, StudentLeaveUpdate
from app.modules.auth.models import User, Role


def request_leave(db: Session, leave_in: StudentLeaveCreate) -> StudentLeave:
    student = db.query(Student).filter(Student.id == leave_in.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    if leave_in.end_date < leave_in.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")

    leave = StudentLeave(
        student_id=leave_in.student_id,
        start_date=leave_in.start_date,
        end_date=leave_in.end_date,
        reason=leave_in.reason,
        status="Pending",
    )
    db.add(leave)
    db.flush()

    # Notify all admins
    from app.modules.notifications.services import create_notification
    from app.modules.notifications.schemas import NotificationCreate
    admin_roles = db.query(Role).filter(Role.name.in_(["SuperAdmin", "Admin"])).all()
    admin_role_ids = [r.id for r in admin_roles]
    admins = db.query(User).filter(User.role_id.in_(admin_role_ids), User.is_active == True).all()
    student_name = student.name or "Unknown"
    for admin in admins:
        create_notification(db, NotificationCreate(
            user_id=admin.id,
            title="Leave Request",
            message=f"{student_name} requested leave from {leave.start_date} to {leave.end_date}",
            type="leave",
            related_id=str(leave.id),
        ))

    db.commit()
    db.refresh(leave)
    return leave


def get_student_leaves(db: Session, student_id) -> List[dict]:
    leaves = db.query(StudentLeave).filter(
        StudentLeave.student_id == student_id
    ).order_by(StudentLeave.created_at.desc()).all()
    result = []
    for l in leaves:
        student = db.query(Student).filter(Student.id == l.student_id).first()
        result.append({
            "id": str(l.id),
            "student_id": str(l.student_id),
            "student_name": student.name if student else "Unknown",
            "start_date": str(l.start_date),
            "end_date": str(l.end_date),
            "reason": l.reason,
            "status": l.status,
            "approved_by": str(l.approved_by) if l.approved_by else None,
            "created_at": str(l.created_at) if l.created_at else None,
        })
    return result


def get_pending_leaves(db: Session) -> List[dict]:
    leaves = db.query(StudentLeave).filter(
        StudentLeave.status == "Pending"
    ).order_by(StudentLeave.created_at.desc()).all()
    result = []
    for l in leaves:
        student = db.query(Student).filter(Student.id == l.student_id).first()
        result.append({
            "id": str(l.id),
            "student_id": str(l.student_id),
            "student_name": student.name if student else "Unknown",
            "start_date": str(l.start_date),
            "end_date": str(l.end_date),
            "reason": l.reason,
            "status": l.status,
            "created_at": str(l.created_at) if l.created_at else None,
        })
    return result


def approve_leave(db: Session, leave_id, approved_by) -> StudentLeave:
    leave = db.query(StudentLeave).filter(StudentLeave.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave.status != "Pending":
        raise HTTPException(status_code=400, detail="Leave already processed")
    leave.status = "Approved"
    leave.approved_by = approved_by
    db.add(leave)
    db.commit()
    db.refresh(leave)
    return leave


def reject_leave(db: Session, leave_id) -> StudentLeave:
    leave = db.query(StudentLeave).filter(StudentLeave.id == leave_id).first()
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    if leave.status != "Pending":
        raise HTTPException(status_code=400, detail="Leave already processed")
    leave.status = "Rejected"
    db.add(leave)
    db.commit()
    db.refresh(leave)
    return leave
