from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date
from app.db.database import get_db
from app.modules.auth.models import User
from app.api.dependencies import get_current_user
from app.modules.ai import schemas, services
from app.modules.staff.models import Staff
from app.modules.staff.models_task import Task
from app.modules.attendance.models import Attendance
from app.modules.students.models import Student
from app.modules.courses.models import Course
from app.modules.batches.models import Batch, batch_student

router = APIRouter()


@router.post("/chat", response_model=schemas.ChatResponse)
def ai_chat(
    *,
    db: Session = Depends(get_db),
    request: schemas.ChatRequest,
    current_user: User = Depends(get_current_user),
):
    result = services.process_ai_message(db, request.message, str(current_user.id))
    return schemas.ChatResponse(
        reply=result["reply"],
        action_taken=result.get("action_taken"),
        action_data=result.get("action_data"),
        suggestions=result.get("suggestions", []),
    )


@router.get("/quick-actions", response_model=schemas.QuickActionsResponse)
def get_quick_actions(
    current_user: User = Depends(get_current_user),
):
    actions = [
        schemas.QuickAction(
            id="get_dashboard",
            label="Institute Overview",
            icon="dashboard",
            description="View total students, staff, courses, batches, and today's stats",
            example="Show me the institute overview",
        ),
        schemas.QuickAction(
            id="get_reports",
            label="Pending Tasks",
            icon="task_alt",
            description="View all pending tasks and work assignments",
            example="Show pending tasks",
        ),
        schemas.QuickAction(
            id="get_attendance",
            label="Today's Attendance",
            icon="event_available",
            description="Check today's attendance across all batches",
            example="Check today's attendance",
        ),
        schemas.QuickAction(
            id="get_students",
            label="Student List",
            icon="school",
            description="View all enrolled students and their details",
            example="Show all students",
        ),
        schemas.QuickAction(
            id="get_staff",
            label="Staff Directory",
            icon="group",
            description="View all staff members, departments, and designations",
            example="Show staff list",
        ),
        schemas.QuickAction(
            id="get_courses",
            label="Course Catalog",
            icon="menu_book",
            description="View courses, fees, and duration details",
            example="Show all courses",
        ),
        schemas.QuickAction(
            id="get_batches",
            label="Active Batches",
            icon="class",
            description="View active batches, enrollment, and trainers",
            example="Show active batches",
        ),
        schemas.QuickAction(
            id="get_low_attendance",
            label="At-Risk Students",
            icon="warning",
            description="Students with attendance below 75%",
            example="Show at-risk students",
        ),
        schemas.QuickAction(
            id="get_ai_insights",
            label="AI Insights",
            icon="psychology",
            description="AI-powered analysis and recommendations",
            example="Give me AI insights",
        ),
        schemas.QuickAction(
            id="create_task",
            label="Create Task",
            icon="add_task",
            description="Assign a new task to a staff member",
            example="Create a task for Ravi to review course materials",
        ),
        schemas.QuickAction(
            id="get_daily_reports",
            label="Daily Reports",
            icon="assignment",
            description="View daily topic reports from staff",
            example="Show daily topic reports",
        ),
    ]
    return schemas.QuickActionsResponse(actions=actions)


@router.get("/context", response_model=schemas.SystemContextResponse)
def get_system_context(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    ctx = services._gather_system_context(db)
    return schemas.SystemContextResponse(
        total_students=ctx["total_students"],
        total_staff=ctx["total_staff"],
        total_courses=ctx["total_courses"],
        total_batches=ctx["total_batches"],
        total_tasks=ctx["total_tasks"],
        pending_tasks=ctx["pending_tasks"],
        completed_tasks=ctx["completed_tasks"],
        today_present=ctx["today_present"],
        today_absent=ctx["today_absent"],
        low_attendance_count=ctx["low_attendance_count"],
        recent_students=ctx["recent_students"],
        active_batches=ctx["active_batches"],
        staff_list=ctx["staff_list"],
        courses=ctx["courses"],
        total_fees_collected=ctx["total_fees_collected"],
        total_fees_pending=ctx["total_fees_pending"],
        students_with_pending_fees=ctx["students_with_pending_fees"],
        today_staff_present=ctx["today_staff_present"],
        total_staff_count=ctx["total_staff_count"],
        pending_leave_requests=ctx["pending_leave_requests"],
    )
