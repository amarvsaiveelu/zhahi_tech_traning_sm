from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from datetime import date
from fastapi import HTTPException
from app.modules.staff.models import Staff
from app.modules.staff.schemas import StaffCreate, StaffUpdate
from app.modules.auth.models import User, Role
from app.core.security import get_password_hash

def get_staff_list(db: Session, skip: int = 0, limit: int = 100) -> List[Staff]:
    return db.query(Staff).offset(skip).limit(limit).all()

def get_staff(db: Session, staff_id) -> Optional[Staff]:
    return db.query(Staff).filter(Staff.id == staff_id).first()

def get_staff_by_user_id(db: Session, user_id) -> Optional[Staff]:
    return db.query(Staff).filter(Staff.user_id == user_id).first()

def _generate_employee_id(db: Session) -> str:
    last = db.query(Staff).order_by(Staff.id.desc()).first()
    if last and last.employee_id and last.employee_id.startswith("EMP-"):
        try:
            num = int(last.employee_id.split("-")[1]) + 1
        except (IndexError, ValueError):
            num = db.query(Staff).count() + 1
    else:
        num = db.query(Staff).count() + 1
    return f"EMP-{num:03d}"

def create_staff(db: Session, staff_in: StaffCreate) -> Staff:
    # Check if email already exists
    existing = db.query(User).filter(User.email == staff_in.email).first()
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"User with email '{staff_in.email}' already exists."
        )

    employee_id = staff_in.employee_id.strip() if staff_in.employee_id else ""
    if not employee_id:
        employee_id = _generate_employee_id(db)

    # Ensure Staff role exists
    staff_role = db.query(Role).filter(Role.name == "Staff").first()
    if not staff_role:
        staff_role = Role(name="Staff", permissions=[
            "manage:students", "manage:batches", "mark:attendance", "read:courses"
        ])
        db.add(staff_role)
        db.commit()
        db.refresh(staff_role)

    # Create user account
    user_obj = User(
        email=staff_in.email,
        hashed_password=get_password_hash(staff_in.password),
        first_name=staff_in.first_name,
        last_name=staff_in.last_name,
        role_id=staff_role.id,
        is_active=True
    )
    db.add(user_obj)
    db.commit()
    db.refresh(user_obj)

    # Create staff record
    staff_obj = Staff(
        user_id=user_obj.id,
        employee_id=employee_id,
        department=staff_in.department,
        designation=staff_in.designation,
        qualification=staff_in.qualification,
        join_date=staff_in.join_date or date.today(),
        contact_number=staff_in.contact_number,
    )
    db.add(staff_obj)
    db.commit()
    db.refresh(staff_obj)
    return staff_obj

def update_staff(db: Session, db_staff: Staff, staff_in: StaffUpdate) -> Staff:
    update_data = staff_in.model_dump(exclude_unset=True)

    # Handle user-level fields (first_name, last_name, email)
    user_fields = {"first_name", "last_name", "email"}
    user_updates = {k: v for k, v in update_data.items() if k in user_fields}
    staff_updates = {k: v for k, v in update_data.items() if k not in user_fields}

    # Update staff fields
    for field, value in staff_updates.items():
        setattr(db_staff, field, value)

    # Update user fields
    if user_updates and db_staff.user:
        user = db_staff.user
        if "first_name" in user_updates:
            user.first_name = user_updates["first_name"]
        if "last_name" in user_updates:
            user.last_name = user_updates["last_name"]
        if "email" in user_updates:
            existing = db.query(User).filter(User.email == user_updates["email"], User.id != user.id).first()
            if existing:
                raise HTTPException(status_code=400, detail=f"Email '{user_updates['email']}' already in use")
            user.email = user_updates["email"]
        db.add(user)

    db.add(db_staff)
    db.commit()
    db.refresh(db_staff)
    return db_staff

def delete_staff(db: Session, staff_id) -> bool:
    staff = get_staff(db, staff_id)
    if not staff:
        return False

    from app.modules.batches.models import Batch
    from app.modules.batches.models_report import BatchDailyReport
    from app.modules.batches.models_schedule import BatchSchedule
    from app.modules.internships.models import (
        Intern,
        InternEvaluation,
        InternMeeting,
        InternProject,
    )
    from app.modules.staff.models_attendance import StaffAttendance, StaffPreference
    from app.modules.staff.models_task import Task
    from app.modules.students.models_portal import CourseMaterial, StudentAssignment

    # Safely disassociate or clean up dependent records
    db.query(Batch).filter(Batch.staff_id == staff.id).update({Batch.staff_id: None})
    db.query(BatchDailyReport).filter(BatchDailyReport.staff_id == staff.id).delete()
    db.query(BatchSchedule).filter(BatchSchedule.staff_id == staff.id).update({BatchSchedule.staff_id: None})
    db.query(Intern).filter(Intern.mentor_id == staff.id).update({Intern.mentor_id: None})
    db.query(InternProject).filter(InternProject.reviewed_by == staff.id).update({InternProject.reviewed_by: None})
    db.query(InternEvaluation).filter(InternEvaluation.mentor_id == staff.id).update({InternEvaluation.mentor_id: None})
    db.query(InternMeeting).filter(InternMeeting.mentor_id == staff.id).update({InternMeeting.mentor_id: None})
    db.query(CourseMaterial).filter(CourseMaterial.uploaded_by_id == staff.id).update({CourseMaterial.uploaded_by_id: None})
    db.query(StudentAssignment).filter(StudentAssignment.created_by_id == staff.id).update({StudentAssignment.created_by_id: None})
    db.query(StaffAttendance).filter(StaffAttendance.staff_id == staff.id).delete()
    db.query(StaffPreference).filter(StaffPreference.staff_id == staff.id).delete()
    db.query(Task).filter(Task.assigned_to_id == staff.id).delete()

    user = db.query(User).filter(User.id == staff.user_id).first()
    if user:
        user.is_active = False
        db.add(user)

    db.delete(staff)
    db.commit()
    return True
