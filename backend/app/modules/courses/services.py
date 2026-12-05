from typing import List, Optional
from sqlalchemy.orm import Session
from app.modules.courses.models import Course
from app.modules.courses.schemas import CourseCreate, CourseUpdate

def get_courses(db: Session, skip: int = 0, limit: int = 100) -> List[Course]:
    return db.query(Course).offset(skip).limit(limit).all()

def get_course(db: Session, course_id: int) -> Optional[Course]:
    return db.query(Course).filter(Course.id == course_id).first()

def _calc_final_fees(fees: float, offer_fees: Optional[float]) -> float:
    if offer_fees and offer_fees > 0:
        return fees - offer_fees
    return fees

def create_course(db: Session, course_in: CourseCreate) -> Course:
    data = course_in.model_dump()
    data["final_fees"] = _calc_final_fees(data["fees"], data.get("offer_fees"))
    course = Course(**data)
    db.add(course)
    db.commit()
    db.refresh(course)
    return course

def update_course(db: Session, db_course: Course, course_in: CourseUpdate) -> Course:
    update_data = course_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_course, field, value)
    db_course.final_fees = _calc_final_fees(db_course.fees, db_course.offer_fees)
    db.add(db_course)
    db.commit()
    db.refresh(db_course)
    return db_course

def delete_course(db: Session, course_id: int) -> bool:
    course = get_course(db, course_id)
    if not course:
        return False

    from app.modules.batches.services import delete_batch
    from app.modules.students.models_portal import CourseMaterial, StudentAssignment, StudentAssessment

    # 1. Clean up course-level portal items
    db.query(CourseMaterial).filter(CourseMaterial.course_id == course.id).delete()
    db.query(StudentAssignment).filter(StudentAssignment.course_id == course.id).delete()
    db.query(StudentAssessment).filter(StudentAssessment.course_id == course.id).delete()

    # 2. Clean up associated batches (which cleans up their schedules, reports, attendances)
    for b in list(course.batches):
        delete_batch(db, b.id)

    db.delete(course)
    db.commit()
    return True
