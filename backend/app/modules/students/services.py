import secrets
from typing import List, Optional
from sqlalchemy import or_, func
from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.modules.students.models import Student
from app.modules.students.models_fee import FeePayment
from app.modules.students.models_leave import StudentLeave
from app.modules.students.schemas import StudentCreate, StudentUpdate
from app.modules.auth.models import User, Role
from app.core.security import get_password_hash


def _calc_pending_fees(total_fees: float, paid_fees: float) -> float:
    return max(total_fees - paid_fees, 0.0)


def get_student(db: Session, student_id: str) -> Optional[Student]:
    return db.query(Student).filter(Student.id == student_id).first()

def get_students(db: Session, search: Optional[str] = None, skip: int = 0, limit: int = 100) -> List[Student]:
    query = db.query(Student).join(User, Student.user_id == User.id, isouter=True)
    if search:
        q = f"%{search.lower()}%"
        query = query.filter(or_(
            func.lower(Student.name).like(q),
            func.lower(Student.mobile_no).like(q),
            func.lower(Student.email).like(q),
            func.lower(Student.course_name).like(q),
            func.lower(Student.batch).like(q),
            func.lower(Student.mode).like(q),
            func.lower(User.email).like(q),
        ))
    return query.offset(skip).limit(limit).all()


def get_students_by_status(db: Session, status: str, skip: int = 0, limit: int = 100) -> List[Student]:
    return db.query(Student).filter(Student.status == status).offset(skip).limit(limit).all()


def create_student(db: Session, student_in: StudentCreate) -> Student:
    if db.query(User).filter(User.email == student_in.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    try:
        student_role = db.query(Role).filter(Role.name == "Student").first()
        if not student_role:
            student_role = Role(name="Student", permissions=["read:self"])
            db.add(student_role)
            db.flush()

        user_obj = User(
            email=student_in.email,
            hashed_password=get_password_hash(secrets.token_urlsafe(24)),
            first_name=student_in.name,
            last_name="",
            role_id=student_role.id,
            is_active=True
        )
        db.add(user_obj)
        db.flush()

        total = student_in.total_fees or 0.0
        paid = student_in.paid_fees or 0.0
        pending = _calc_pending_fees(total, paid)

        student_obj = Student(
            user_id=user_obj.id,
            name=student_in.name,
            date_of_birth=student_in.date_of_birth,
            mobile_no=student_in.mobile_no,
            email=student_in.email,
            institute_name=student_in.institute_name,
            work_experience=student_in.work_experience,
            qualification=student_in.qualification,
            year_of_completion=student_in.year_of_completion,
            address=student_in.address,
            joining_date=student_in.joining_date,
            batch=student_in.batch,
            mode=student_in.mode,
            course_name=student_in.course_name,
            time=student_in.time,
            english=student_in.english,
            certificate_no=student_in.certificate_no,
            issue_date=student_in.issue_date,
            collected_date=student_in.collected_date,
            proof=student_in.proof or {},
            status=student_in.status or "Current",
            payment_type=student_in.payment_type or "monthly",
            total_fees=total,
            paid_fees=paid,
            pending_fees=pending,
        )
        db.add(student_obj)
        db.commit()
        db.refresh(student_obj)

        # Notify all admins
        from app.modules.notifications.services import notify_admins
        notify_admins(
            db,
            title="🎓 New Student Enrolled",
            message=f"{student_in.name} has been enrolled in {student_in.course_name or 'a course'}",
            notif_type="enrollment",
            related_id=str(student_obj.id)
        )

        return student_obj
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database transaction failed: {str(e)}")


def update_student(db: Session, db_student: Student, student_in: StudentUpdate) -> Student:
    update_data = student_in.model_dump(exclude_unset=True)

    if "email" in update_data:
        new_email = update_data["email"]
        existing_user = db.query(User).filter(User.email == new_email, User.id != db_student.user_id).first()
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")

    if "name" in update_data:
        user_obj = db.query(User).filter(User.id == db_student.user_id).first()
        if user_obj:
            user_obj.first_name = update_data["name"]
            user_obj.last_name = ""
            db.add(user_obj)

    if "email" in update_data:
        user_obj = db.query(User).filter(User.id == db_student.user_id).first()
        if user_obj:
            user_obj.email = update_data["email"]
            db.add(user_obj)

    for field, value in update_data.items():
        setattr(db_student, field, value)

    total = update_data.get("total_fees", db_student.total_fees) or 0.0
    paid = update_data.get("paid_fees", db_student.paid_fees) or 0.0
    db_student.pending_fees = _calc_pending_fees(total, paid)

    db.add(db_student)
    db.commit()
    db.refresh(db_student)
    return db_student


def delete_student(db: Session, student_id: str) -> bool:
    db_student = get_student(db, student_id)
    if not db_student:
        return False

    from app.modules.students.models_fee import FeePayment
    from app.modules.students.models_leave import StudentLeave
    from app.modules.batches.models import batch_student
    from app.modules.attendance.models import Attendance
    from app.modules.students.models_portal import (
        StudentAssignmentSubmission,
        StudentProject,
        StudentAssessmentResult
    )

    # Clean up all related student records
    db.query(FeePayment).filter(FeePayment.student_id == db_student.id).delete()
    db.query(StudentLeave).filter(StudentLeave.student_id == db_student.id).delete()
    db.execute(batch_student.delete().where(batch_student.c.student_id == db_student.id))
    db.query(Attendance).filter(Attendance.student_id == db_student.id).delete()
    db.query(StudentAssignmentSubmission).filter(StudentAssignmentSubmission.student_id == db_student.id).delete()
    db.query(StudentProject).filter(StudentProject.student_id == db_student.id).delete()
    db.query(StudentAssessmentResult).filter(StudentAssessmentResult.student_id == db_student.id).delete()

    db_user = db.query(User).filter(User.id == db_student.user_id).first()
    if db_user:
        db_user.is_active = False
        db.add(db_user)

    db.delete(db_student)
    db.commit()
    return True