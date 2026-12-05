from pydantic import BaseModel
from typing import Optional, List, Dict, Any

class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessage]] = []

class ActionData(BaseModel):
    action: str
    parameters: Dict[str, Any] = {}
    result: Any = None

class ChatResponse(BaseModel):
    reply: str
    action_taken: Optional[str] = None
    action_data: Optional[Dict[str, Any]] = None
    suggestions: Optional[List[str]] = []

class QuickAction(BaseModel):
    id: str
    label: str
    icon: str
    description: str
    example: str

class QuickActionsResponse(BaseModel):
    actions: List[QuickAction]

class SystemContextResponse(BaseModel):
    total_students: int
    total_staff: int
    total_courses: int
    total_batches: int
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    today_present: int
    today_absent: int
    low_attendance_count: int
    recent_students: List[Dict[str, Any]]
    active_batches: List[Dict[str, Any]]
    staff_list: List[Dict[str, Any]]
    courses: List[Dict[str, Any]]
    total_fees_collected: float = 0.0
    total_fees_pending: float = 0.0
    students_with_pending_fees: int = 0
    today_staff_present: int = 0
    total_staff_count: int = 0
    pending_leave_requests: int = 0
