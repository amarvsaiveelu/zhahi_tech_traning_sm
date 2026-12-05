from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from uuid import UUID

class NotificationCreate(BaseModel):
    user_id: UUID
    title: str
    message: str
    type: str = "info"
    related_id: Optional[str] = None

class NotificationResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    message: str
    type: str
    related_id: Optional[str] = None
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True

class NotificationList(BaseModel):
    notifications: list[NotificationResponse]
    unread_count: int
