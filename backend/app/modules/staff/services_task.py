from typing import List, Optional
from sqlalchemy.orm import Session
from uuid import UUID
from app.modules.staff.models_task import Task
from app.modules.staff.schemas_task import TaskCreate, TaskUpdate
from app.modules.staff.models import Staff

def get_task(db: Session, task_id: UUID) -> Optional[Task]:
    return db.query(Task).filter(Task.id == task_id).first()

def get_tasks(db: Session, skip: int = 0, limit: int = 100) -> List[Task]:
    return db.query(Task).offset(skip).limit(limit).all()

def get_staff_tasks(db: Session, staff_id: UUID) -> List[Task]:
    return db.query(Task).filter(Task.assigned_to_id == staff_id).all()

def create_task(db: Session, task_in: TaskCreate, creator_id: UUID) -> Task:
    db_task = Task(
        title=task_in.title,
        description=task_in.description,
        assigned_to_id=task_in.assigned_to_id,
        created_by_id=creator_id,
        due_date=task_in.due_date,
        status=task_in.status or "PENDING"
    )
    db.add(db_task)
    db.flush()

    # Send notification to assigned staff member
    staff = db.query(Staff).filter(Staff.id == task_in.assigned_to_id).first()
    if staff:
        from app.modules.notifications.services import create_notification
        from app.modules.notifications.schemas import NotificationCreate
        create_notification(db, NotificationCreate(
            user_id=staff.user_id,
            title="New Task Assigned",
            message=f"New task assigned: {task_in.title}",
            type="task",
            related_id=str(db_task.id),
        ))

    db.commit()
    db.refresh(db_task)
    return db_task

def update_task(db: Session, db_task: Task, task_in: TaskUpdate) -> Task:
    update_data = task_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_task, field, value)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

def delete_task(db: Session, task_id: UUID) -> bool:
    db_task = get_task(db, task_id)
    if not db_task:
        return False
    db.delete(db_task)
    db.commit()
    return True
