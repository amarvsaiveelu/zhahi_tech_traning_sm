from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from typing import List
from uuid import UUID
from app.db.database import get_db, new_id
from app.modules.staff import schemas_task, services_task
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_permissions

router = APIRouter()


@router.get("/", response_model=List[schemas_task.TaskResponse])
def get_all_tasks(db: Database = Depends(get_db), current_user: User = Depends(get_current_user)):
    is_admin = current_user.role and current_user.role.name in ["SuperAdmin", "Admin"]
    if not is_admin:
        staff_rec = db["staff"].find_one({"user_id": str(current_user.id)})
        if not staff_rec:
            return []
        return services_task.get_staff_tasks(db, staff_id=staff_rec["id"])
    return services_task.get_tasks(db)


@router.post("/", response_model=schemas_task.TaskResponse)
def create_task(*, db: Database = Depends(get_db), task_in: schemas_task.TaskCreate, current_user: User = Depends(require_permissions(["*"]))):
    return services_task.create_task(db, task_in=task_in, creator_id=current_user.id)


@router.put("/{id}", response_model=schemas_task.TaskResponse)
def update_task(*, db: Database = Depends(get_db), id: UUID, task_in: schemas_task.TaskUpdate, current_user: User = Depends(get_current_user)):
    db_task = services_task.get_task(db, task_id=id)
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    return services_task.update_task(db, db_task=db_task, task_in=task_in)


@router.delete("/{id}")
def delete_task(*, db: Database = Depends(get_db), id: UUID, current_user: User = Depends(require_permissions(["*"]))):
    success = services_task.delete_task(db, task_id=id)
    if not success:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted"}


@router.post("/ai-suggest")
def ai_suggest_tasks(db: Database = Depends(get_db), current_user: User = Depends(require_permissions(["*"]))):
    """
    Analyzes attendance metrics and generates tasks for trainers automatically.
    """
    batches = list(db["batches"].find())
    created_count = 0
    for b in batches:
        absent_count = db["attendance"].count_documents({
            "batch_id": str(b["id"]),
            "status": "ABSENT",
        })
        if absent_count > 0 and b.get("staff_id"):
            task_title = f"Follow up: Absent students in {b['name']}"
            exists = db["tasks"].find_one({
                "title": task_title,
                "assigned_to_id": str(b["staff_id"]),
                "status": "PENDING",
            })
            if not exists:
                db["tasks"].insert_one({
                    "id": new_id(),
                    "title": task_title,
                    "description": f"AI System detected {absent_count} absent records in this batch. Please contact them.",
                    "assigned_to_id": str(b["staff_id"]),
                    "created_by_id": str(current_user.id),
                    "due_date": None,
                    "status": "PENDING",
                    "created_at": datetime.utcnow(),
                    "is_ai_generated": "true",
                })
                created_count += 1
    return {"message": f"Successfully generated {created_count} AI tasks for staff based on attendance analysis."}
