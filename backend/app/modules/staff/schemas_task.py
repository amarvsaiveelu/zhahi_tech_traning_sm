from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, List
from uuid import UUID

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    assigned_to_id: UUID
    due_date: Optional[date] = None
    status: Optional[str] = "PENDING"  # PENDING, COMPLETED, CANCELLED

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    assigned_to_id: Optional[UUID] = None
    due_date: Optional[date] = None
    status: Optional[str] = None

class TaskResponse(TaskBase):
    id: UUID
    created_by_id: UUID
    created_at: datetime
    is_ai_generated: Optional[str] = "false"

    class Config:
        from_attributes = True
