from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from typing import Any, List
from app.db.database import get_db
from app.modules.courses import schemas, services
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()

@router.get("/", response_model=List[schemas.Course])
def read_courses(db: Database = Depends(get_db), current_user: User = Depends(get_current_user)):
    return services.get_courses(db)

@router.post("/", response_model=schemas.Course)
def create_course(*, db: Database = Depends(get_db), course_in: schemas.CourseCreate, current_user: User = Depends(require_permissions(["*"]))):
    return services.create_course(db, course_in=course_in)

@router.put("/{id}", response_model=schemas.Course)
def update_course(*, db: Database = Depends(get_db), id: int, course_in: schemas.CourseUpdate, current_user: User = Depends(require_permissions(["*"]))):
    course = services.get_course(db, course_id=id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    return services.update_course(db, db_course=course, course_in=course_in)

@router.delete("/{id}")
def delete_course(*, db: Database = Depends(get_db), id: int, current_user: User = Depends(require_permissions(["*"]))):
    success = services.delete_course(db, course_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Course not found")
    return {"message": "Course deleted"}
