import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Any, List
from fastapi.responses import StreamingResponse
from app.db.database import get_db
from app.modules.batches import schemas, services
from app.modules.batches.models import Batch, batch_student
from app.modules.staff.models import Staff
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions
from app.modules.staff import services_attendance

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


@router.get("/")
def read_batches(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if _is_admin(current_user):
        batch_list = services.get_batches(db)
    else:
        staff = db.query(Staff).filter(Staff.user_id == current_user.id).first()
        if not staff:
            return []
        batch_list = db.query(Batch).filter(Batch.staff_id == staff.id).all()

    result = []
    for b in batch_list:
        enrolled = db.query(
            batch_student.c.student_id
        ).filter(batch_student.c.batch_id == b.id).all()
        student_ids = [e[0] for e in enrolled]
        students = []
        if student_ids:
            from app.modules.students.models import Student
            stu_objs = db.query(Student).filter(Student.id.in_(student_ids)).all()
            for s in stu_objs:
                name = s.name or (f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown")
                students.append({"id": str(s.id), "name": name})
        trainer_name = ""
        if b.trainer and b.trainer.user:
            trainer_name = f"{b.trainer.user.first_name} {b.trainer.user.last_name}"
        intern_list = [
            {"id": str(i.id), "name": i.name, "mode": i.mode or "Training mode"}
            for i in getattr(b, "interns", []) or []
        ]
        result.append({
            "id": str(b.id),
            "name": b.name,
            "course_id": b.course_id,
            "staff_id": str(b.staff_id) if b.staff_id else None,
            "start_date": str(b.start_date),
            "end_date": str(b.end_date),
            "max_students": b.max_students,
            "is_active": b.is_active,
            "course": {"id": b.course.id, "name": b.course.name} if b.course else None,
            "trainer": trainer_name,
            "student_count": len(students),
            "students": students,
            "intern_count": len(intern_list),
            "interns": intern_list,
        })
    return result


@router.post("/", response_model=schemas.Batch)
def create_batch(
    *,
    db: Session = Depends(get_db),
    batch_in: schemas.BatchCreate,
    current_user: User = Depends(get_current_user)
):
    return services.create_batch(db, batch_in=batch_in)


@router.put("/{id}", response_model=schemas.Batch)
def update_batch(
    *,
    db: Session = Depends(get_db),
    id: uuid.UUID,
    batch_in: schemas.BatchUpdate,
    current_user: User = Depends(get_current_user)
):
    db_batch = services.get_batch(db, batch_id=id)
    if not db_batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    return services.update_batch(db, db_batch=db_batch, batch_in=batch_in)


@router.delete("/{id}")
def delete_batch(
    *,
    db: Session = Depends(get_db),
    id: uuid.UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    success = services.delete_batch(db, batch_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"message": "Batch deleted"}


@router.post("/{id}/enroll")
def enroll_students(
    *,
    db: Session = Depends(get_db),
    id: uuid.UUID,
    body: schemas.EnrollStudents,
    current_user: User = Depends(get_current_user)
):
    batch = services.get_batch(db, batch_id=id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    if not _is_admin(current_user):
        staff = db.query(Staff).filter(Staff.user_id == current_user.id).first()
        if not staff or batch.staff_id != staff.id:
            raise HTTPException(status_code=403, detail="Not authorized to modify this batch")
    batch = services.enroll_students(db, batch_id=id, student_ids=body.student_ids)
    return {"message": f"Enrolled {len(body.student_ids)} students"}


@router.post("/{id}/assign")
def assign_to_batch(
    *,
    db: Session = Depends(get_db),
    id: uuid.UUID,
    body: dict,
    current_user: User = Depends(get_current_user)
):
    """Assign selected students and/or interns to this batch without removing existing members."""
    batch = services.get_batch(db, batch_id=id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    if not _is_admin(current_user):
        staff = db.query(Staff).filter(Staff.user_id == current_user.id).first()
        if not staff or batch.staff_id != staff.id:
            raise HTTPException(status_code=403, detail="Not authorized to modify this batch")

    from app.modules.students.models import Student
    from app.modules.internships.models import Intern
    from app.modules.notifications.models import Notification

    student_ids = body.get("student_ids") or []
    intern_ids = body.get("intern_ids") or []
    venue = (body.get("venue") or "").strip() or None

    existing_student_ids = {s.id for s in batch.students}
    s_count = 0
    for sid_str in student_ids:
        try:
            sid = uuid.UUID(str(sid_str))
        except ValueError:
            continue
        student = db.query(Student).filter(Student.id == sid).first()
        if student:
            student.batch = batch.name
            if student.id not in existing_student_ids:
                batch.students.append(student)
                existing_student_ids.add(student.id)
            if student.user_id:
                db.add(Notification(
                    user_id=student.user_id,
                    title=f"Batch Assigned: {batch.name}",
                    message=f"You have been assigned to batch '{batch.name}'." + (f" Venue: {venue}." if venue else ""),
                    type="batch_assignment",
                    related_id=str(batch.id),
                    is_read=False,
                ))
            s_count += 1

    i_count = 0
    for iid_str in intern_ids:
        try:
            iid = uuid.UUID(str(iid_str))
        except ValueError:
            continue
        intern = db.query(Intern).filter(Intern.id == iid).first()
        if intern:
            intern.batch_id = batch.id
            if venue:
                intern.venue = venue
            if intern.user_id:
                db.add(Notification(
                    user_id=intern.user_id,
                    title=f"Batch Assigned: {batch.name}",
                    message=f"You have been assigned to batch '{batch.name}'" + (f" at Venue: {venue}." if venue else "."),
                    type="batch_assignment",
                    related_id=str(batch.id),
                    is_read=False,
                ))
            i_count += 1

    db.commit()
    return {
        "message": f"Assigned {s_count} student(s) and {i_count} intern(s) to {batch.name}" + (f" (Venue: {venue})" if venue else ""),
        "student_count": s_count,
        "intern_count": i_count,
        "batch_name": batch.name,
        "venue": venue,
    }


@router.get("/{id}/students")
def get_batch_students(
    *,
    db: Session = Depends(get_db),
    id: uuid.UUID,
    current_user: User = Depends(get_current_user)
):
    students = services.get_batch_students(db, batch_id=id)
    result = []
    for s in students:
        name = ""
        if s.user:
            name = f"{s.user.first_name} {s.user.last_name}".strip()
        result.append({
            "id": str(s.id),
            "name": s.name or name,
            "email": s.email,
            "mobile_no": s.mobile_no,
        })
    return result


@router.get("/{batch_id}/report")
def get_batch_report(
    *,
    db: Session = Depends(get_db),
    batch_id: uuid.UUID,
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_attendance.get_batch_monthly_report(db, batch_id=batch_id, year=year, month=month)


@router.get("/{batch_id}/report/download")
def download_batch_report(
    *,
    db: Session = Depends(get_db),
    batch_id: uuid.UUID,
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(require_permissions(["*"]))
):
    excel_bytes = services_attendance.generate_batch_excel(db, batch_id=batch_id, year=year, month=month)
    batch = services.get_batch(db, batch_id=batch_id)
    batch_name = batch.name if batch else "unknown"
    month_name = f"{year}-{month:02d}"
    return StreamingResponse(
        excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=batch_report_{batch_name}_{month_name}.xlsx"},
    )
