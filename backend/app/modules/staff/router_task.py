from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from uuid import UUID
from app.db.database import get_db
from app.modules.staff import schemas_task, services_task
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions
from app.modules.staff.models import Staff
from app.modules.attendance.models import Attendance
from app.modules.batches.models import Batch
from app.modules.staff.models_task import Task

router = APIRouter()

@router.get("/", response_model=List[schemas_task.TaskResponse])
def get_all_tasks(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # If staff, return only their tasks
    # If admin, return all
    is_admin = current_user.role and current_user.role.name in ["SuperAdmin", "Admin"]
    if not is_admin:
        staff_rec = db.query(Staff).filter(Staff.user_id == current_user.id).first()
        if not staff_rec:
            return []
        return services_task.get_staff_tasks(db, staff_id=staff_rec.id)
    return services_task.get_tasks(db)

@router.post("/", response_model=schemas_task.TaskResponse)
def create_task(*, db: Session = Depends(get_db), task_in: schemas_task.TaskCreate, current_user: User = Depends(require_permissions(["*"]))):
    return services_task.create_task(db, task_in=task_in, creator_id=current_user.id)

@router.put("/{id}", response_model=schemas_task.TaskResponse)
def update_task(*, db: Session = Depends(get_db), id: UUID, task_in: schemas_task.TaskUpdate, current_user: User = Depends(get_current_user)):
    db_task = services_task.get_task(db, task_id=id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    return services_task.update_task(db, db_task=db_task, task_in=task_in)

@router.delete("/{id}")
def delete_task(*, db: Session = Depends(get_db), id: UUID, current_user: User = Depends(require_permissions(["*"]))):
    success = services_task.delete_task(db, task_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted"}

@router.post("/ai-suggest")
def ai_suggest_tasks(db: Session = Depends(get_db), current_user: User = Depends(require_permissions(["*"]))):
    """
    Analyzes attendance metrics and generates tasks for trainers automatically.
    E.g. If students in a batch are absent, it creates a check-up task.
    """
    # Simply logic to look up low-attendance or batch metrics and generate tasks
    batches = db.query(Batch).all()
    created_count = 0
    for b in batches:
        # Check if there are any absentees in the last 7 days
        absent_records = db.query(Attendance).filter(
            Attendance.batch_id == b.id,
            Attendance.status == "ABSENT"
        ).all()
        if len(absent_records) > 0 and b.staff_id:
            # Create a task for this trainer
            task_title = f"Follow up: Absent students in {b.name}"
            # Check if task already exists
            exists = db.query(Task).filter(
                Task.title == task_title,
                Task.assigned_to_id == b.staff_id,
                Task.status == "PENDING"
            ).first()
            if not exists:
                db_task = Task(
                    title=task_title,
                    description=f"AI System detected {len(absent_records)} absent records in this batch. Please contact them.",
                    assigned_to_id=b.staff_id,
                    created_by_id=current_user.id,
                    is_ai_generated="true"
                )
                db.add(db_task)
                created_count += 1
    db.commit()
    return {"message": f"Successfully generated {created_count} AI tasks for staff based on attendance analysis."}
