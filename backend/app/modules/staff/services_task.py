from typing import List, Optional
from datetime import datetime
from uuid import UUID
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, new_id, to_mongo
from app.modules.staff.models_task import Task
from app.modules.staff.schemas_task import TaskCreate, TaskUpdate


def get_task(db: Database, task_id: UUID) -> Optional[Task]:
    return clean_doc(db["tasks"].find_one({"id": str(task_id)}))


def get_tasks(db: Database, skip: int = 0, limit: int = 100) -> List[Task]:
    return clean_docs(list(db["tasks"].find().skip(skip).limit(limit)))


def get_staff_tasks(db: Database, staff_id: UUID) -> List[Task]:
    return clean_docs(list(db["tasks"].find({"assigned_to_id": str(staff_id)})))


def create_task(db: Database, task_in: TaskCreate, creator_id: UUID) -> Task:
    task_id = new_id()
    task_doc = to_mongo({
        "id": task_id,
        "title": task_in.title,
        "description": task_in.description,
        "assigned_to_id": str(task_in.assigned_to_id),
        "created_by_id": str(creator_id),
        "due_date": task_in.due_date,
        "status": task_in.status or "PENDING",
        "created_at": datetime.utcnow(),
        "is_ai_generated": "false",
    })
    db["tasks"].insert_one(task_doc)

    staff = db["staff"].find_one({"id": str(task_in.assigned_to_id)})
    if staff and staff.get("user_id"):
        from app.modules.notifications.services import create_notification
        from app.modules.notifications.schemas import NotificationCreate
        create_notification(db, NotificationCreate(
            user_id=staff["user_id"],
            title="New Task Assigned",
            message=f"New task assigned: {task_in.title}",
            type="task",
            related_id=task_id,
        ))

    return clean_doc(task_doc)


def update_task(db: Database, db_task: Task, task_in: TaskUpdate) -> Task:
    update_data = to_mongo(task_in.model_dump(exclude_unset=True))
    if update_data:
        db["tasks"].update_one({"id": str(db_task["id"])}, {"$set": update_data})
    return get_task(db, db_task["id"])


def delete_task(db: Database, task_id: UUID) -> bool:
    res = db["tasks"].delete_one({"id": str(task_id)})
    return res.deleted_count > 0
