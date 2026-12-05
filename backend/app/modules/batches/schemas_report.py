from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional
from uuid import UUID


class DailyReportCreate(BaseModel):
    date: Optional[date] = None
    topics_covered: str


class DailyReportOut(BaseModel):
    id: UUID
    batch_id: UUID
    batch_name: str
    staff_id: UUID
    staff_name: str
    date: date
    topics_covered: str
    created_at: Optional[datetime] = None
