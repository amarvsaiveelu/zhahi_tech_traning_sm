from typing import List, Optional
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, get_next_sequence
from app.modules.courses.models import Course
from app.modules.courses.schemas import CourseCreate, CourseUpdate


def get_courses(db: Database, skip: int = 0, limit: int = 100) -> List[Course]:
    return clean_docs(list(db["courses"].find().skip(skip).limit(limit)))


def get_course(db: Database, course_id: int) -> Optional[Course]:
    return clean_doc(db["courses"].find_one({"id": course_id}))


def _calc_final_fees(fees: float, offer_fees: Optional[float]) -> float:
    if offer_fees and offer_fees > 0:
        return fees - offer_fees
    return fees


def create_course(db: Database, course_in: CourseCreate) -> Course:
    data = course_in.model_dump()
    data["id"] = get_next_sequence(db, "courses")
    data["final_fees"] = _calc_final_fees(data["fees"], data.get("offer_fees"))
    db["courses"].insert_one(data)
    return clean_doc(data)


def update_course(db: Database, db_course: Course, course_in: CourseUpdate) -> Course:
    update_data = course_in.model_dump(exclude_unset=True)
    merged_fees = update_data.get("fees", db_course["fees"])
    merged_offer = update_data.get("offer_fees", db_course.get("offer_fees"))
    update_data["final_fees"] = _calc_final_fees(merged_fees, merged_offer)
    db["courses"].update_one({"id": db_course["id"]}, {"$set": update_data})
    return get_course(db, db_course["id"])


def delete_course(db: Database, course_id: int) -> bool:
    course = get_course(db, course_id)
    if not course:
        return False

    from app.modules.batches.services import delete_batch

    db["course_materials"].delete_many({"course_id": course_id})
    db["student_assignments"].delete_many({"course_id": course_id})
    db["student_assessments"].delete_many({"course_id": course_id})

    for b in list(db["batches"].find({"course_id": course_id}, {"id": 1})):
        delete_batch(db, b["id"])

    db["courses"].delete_one({"id": course_id})
    return True
