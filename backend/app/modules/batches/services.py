import uuid
from typing import List, Optional
from sqlalchemy.orm import Session
from app.modules.batches.models import Batch, batch_student
from app.modules.batches.schemas import BatchCreate, BatchUpdate
from app.modules.students.models import Student

def get_batches(db: Session, skip: int = 0, limit: int = 100) -> List[Batch]:
    return db.query(Batch).offset(skip).limit(limit).all()

def get_batch(db: Session, batch_id) -> Optional[Batch]:
    return db.query(Batch).filter(Batch.id == batch_id).first()

def create_batch(db: Session, batch_in: BatchCreate) -> Batch:
    batch = Batch(**batch_in.model_dump())
    db.add(batch)
    db.commit()
    db.refresh(batch)
    return batch

def update_batch(db: Session, db_batch: Batch, batch_in: BatchUpdate) -> Batch:
    update_data = batch_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_batch, field, value)
    db.add(db_batch)
    db.commit()
    db.refresh(db_batch)
    return db_batch

def delete_batch(db: Session, batch_id) -> bool:
    batch = get_batch(db, batch_id)
    if not batch:
        return False

    from app.modules.attendance.models import Attendance
    from app.modules.batches.models_schedule import BatchSchedule
    from app.modules.batches.models_report import BatchDailyReport
    from app.modules.students.models_portal import CourseMaterial, StudentAssignment, StudentAssessment
    from app.modules.internships.models import Intern

    # 1. Remove student enrollments and unlink interns
    db.execute(batch_student.delete().where(batch_student.c.batch_id == batch.id))
    db.query(Intern).filter(Intern.batch_id == batch.id).update({Intern.batch_id: None})

    # 2. Remove batch attendance records
    db.query(Attendance).filter(Attendance.batch_id == batch.id).delete()

    # 3. Remove schedules and daily reports
    db.query(BatchSchedule).filter(BatchSchedule.batch_id == batch.id).delete()
    db.query(BatchDailyReport).filter(BatchDailyReport.batch_id == batch.id).delete()

    # 4. Disassociate portal materials / assignments / assessments
    db.query(CourseMaterial).filter(CourseMaterial.batch_id == batch.id).update({CourseMaterial.batch_id: None})
    db.query(StudentAssignment).filter(StudentAssignment.batch_id == batch.id).update({StudentAssignment.batch_id: None})
    db.query(StudentAssessment).filter(StudentAssessment.batch_id == batch.id).update({StudentAssessment.batch_id: None})

    db.delete(batch)
    db.commit()
    return True

def enroll_students(db: Session, batch_id, student_ids: List) -> Batch:
    batch = get_batch(db, batch_id)
    if not batch:
        return None
    # Full replace: set batch.students to exactly the selected list
    selected = []
    for sid in student_ids:
        student = db.query(Student).filter(Student.id == sid).first()
        if student:
            selected.append(student)
    batch.students = selected
    db.commit()
    db.refresh(batch)
    return batch

def get_batch_students(db: Session, batch_id) -> List[Student]:
    batch = get_batch(db, batch_id)
    if not batch:
        return []
    return batch.students
