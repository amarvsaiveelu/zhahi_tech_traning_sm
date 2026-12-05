import os
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.database import get_db
from app.api.dependencies import get_current_user
from app.modules.auth.models import User

# Ensure all models are registered before any query
import app.modules.staff.models
import app.modules.students.models
import app.modules.students.models_fee
import app.modules.students.models_leave
import app.modules.courses.models
import app.modules.batches.models
import app.modules.attendance.models
import app.modules.staff.models_attendance
import app.modules.staff.models_task
import app.modules.notifications.models
import app.modules.batches.models_report
import app.modules.students.models_portal
import app.modules.internships.models
import app.modules.admissions.models
import app.modules.counseling.models
import app.modules.placements.models
import app.modules.recordings.models

# Routers
from app.modules.auth.router import router as auth_router
from app.modules.auth.hr_router import router as hr_router
from app.modules.students.router import router as students_router
from app.modules.students.router_fee import router as fee_router
from app.modules.students.router_leave import router as leave_router
from app.modules.students.router_portal import router as student_portal_router
from app.modules.staff.router import router as staff_router
from app.modules.staff.router_attendance import router as staff_attendance_router
from app.modules.courses.router import router as courses_router
from app.modules.batches.router import router as batches_router
from app.modules.batches.router_schedule import router as schedule_router
from app.modules.batches.router_report import router as report_router
from app.modules.attendance.router import router as attendance_router
from app.modules.staff.router_task import router as task_router
from app.modules.ai.router import router as ai_router
from app.modules.notifications.router import router as notifications_router
from app.modules.internships.router import router as internships_router
from app.modules.internships.router_portal import router as intern_portal_router
from app.modules.admissions.router import router as admissions_router
from app.modules.counseling.router import router as counseling_router
from app.modules.placements.router import router as placements_router
from app.modules.approvals.router import router as approvals_router
from app.modules.recordings.router import router as recordings_router


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    redirect_slashes=False,
)
settings.validate_production_settings()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files
uploads_dir = os.path.join(os.path.dirname(os.path.dirname(__file__)), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

@app.middleware("http")
async def add_no_cache_headers(request, call_next):
    response = await call_next(request)
    if "/api/" in str(request.url):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

# Register all routers
app.include_router(auth_router,            prefix=f"{settings.API_V1_STR}/auth",            tags=["auth"])
app.include_router(hr_router,              prefix=f"{settings.API_V1_STR}/hr",              tags=["hr"])
app.include_router(students_router,        prefix=f"{settings.API_V1_STR}/students",        tags=["students"])
app.include_router(fee_router,             prefix=f"{settings.API_V1_STR}/fees",            tags=["fees"])
app.include_router(leave_router,           prefix=f"{settings.API_V1_STR}/leaves",          tags=["leaves"])
app.include_router(staff_router,           prefix=f"{settings.API_V1_STR}/staff",           tags=["staff"])
app.include_router(staff_attendance_router,prefix=f"{settings.API_V1_STR}/staff-attendance", tags=["staff-attendance"])
app.include_router(courses_router,         prefix=f"{settings.API_V1_STR}/courses",         tags=["courses"])
app.include_router(batches_router,         prefix=f"{settings.API_V1_STR}/batches",         tags=["batches"])
app.include_router(schedule_router,        prefix=f"{settings.API_V1_STR}/schedules",       tags=["schedules"])
app.include_router(report_router,          prefix=f"{settings.API_V1_STR}/batches",          tags=["daily-reports"])
app.include_router(attendance_router,      prefix=f"{settings.API_V1_STR}/attendance",      tags=["attendance"])
app.include_router(task_router,            prefix=f"{settings.API_V1_STR}/tasks",           tags=["tasks"])
app.include_router(ai_router,              prefix=f"{settings.API_V1_STR}/ai",              tags=["ai"])
app.include_router(notifications_router,   prefix=f"{settings.API_V1_STR}/notifications",   tags=["notifications"])
app.include_router(student_portal_router,   prefix=f"{settings.API_V1_STR}/student-portal", tags=["student-portal"])
app.include_router(internships_router,      prefix=f"{settings.API_V1_STR}/internships",    tags=["internships-management"])
app.include_router(intern_portal_router,    prefix=f"{settings.API_V1_STR}/intern-portal",  tags=["intern-portal"])
app.include_router(admissions_router,       prefix=f"{settings.API_V1_STR}/admissions",     tags=["admissions"])
app.include_router(counseling_router,       prefix=f"{settings.API_V1_STR}/counseling",     tags=["counseling"])
app.include_router(placements_router,       prefix=f"{settings.API_V1_STR}/placements",     tags=["placements"])
app.include_router(approvals_router,        prefix=f"{settings.API_V1_STR}/approvals",      tags=["approvals"])
app.include_router(recordings_router,       prefix=f"{settings.API_V1_STR}/recordings",     tags=["recordings"])


# Dashboard Stats Endpoint
@app.get(f"{settings.API_V1_STR}/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.modules.students.models import Student
    from app.modules.staff.models import Staff
    from app.modules.courses.models import Course
    from app.modules.batches.models import Batch, batch_student
    from app.modules.attendance.models import Attendance
    from app.modules.auth.models import User as UserModel
    from datetime import date
    from sqlalchemy import func, select

    total_students = db.query(Student).count()
    total_staff = db.query(Staff).count()
    total_courses = db.query(Course).count()
    total_batches = db.query(Batch).count()

    # Today's attendance
    today = date.today()
    today_present = db.query(Attendance).filter(
        Attendance.date == today, Attendance.status == "PRESENT"
    ).count()
    today_total = db.query(Attendance).filter(Attendance.date == today).count()
    attendance_pct = round((today_present / today_total * 100) if today_total > 0 else 0, 1)

    # Recent enrollments (last 5 students)
    recent_students = (
        db.query(Student, UserModel)
        .join(UserModel, Student.user_id == UserModel.id)
        .order_by(Student.id.desc())
        .limit(5)
        .all()
    )
    recent_enrollments = [
        {
            "id": str(s.id),
            "name": s.name or f"{u.first_name} {u.last_name}",
            "email": u.email,
        }
        for s, u in recent_students
    ]

    # Batch occupancy
    batches = db.query(Batch).filter(Batch.is_active == True).all()
    batch_occupancy = []
    for b in batches:
        enrolled = db.execute(
            select(func.count()).select_from(batch_student).where(
                batch_student.c.batch_id == b.id
            )
        ).scalar() or 0
        pct = round((enrolled / b.max_students * 100) if b.max_students > 0 else 0, 1)
        batch_occupancy.append({
            "batch_name": b.name,
            "enrolled": enrolled,
            "max_students": b.max_students,
            "percentage": pct,
        })

    # Low attendance count (< 75% overall)
    low_attendance_count = 0
    all_students = db.query(Student).all()
    for s in all_students:
        total = db.query(Attendance).filter(Attendance.student_id == s.id).count()
        present = db.query(Attendance).filter(
            Attendance.student_id == s.id, Attendance.status == "PRESENT"
        ).count()
        if total > 0 and (present / total) < 0.75:
            low_attendance_count += 1

    return {
        "total_students": total_students,
        "total_staff": total_staff,
        "total_courses": total_courses,
        "total_batches": total_batches,
        "today_attendance_pct": attendance_pct,
        "role": current_user.role.name if current_user.role else "Unknown",
        "recent_enrollments": recent_enrollments,
        "batch_occupancy": batch_occupancy,
        "monthly_fees_collected": 0,
        "low_attendance_students": low_attendance_count,
    }

@app.get("/")
def root():
    return {"message": f"Welcome to {settings.PROJECT_NAME} API"}

@app.get("/health", tags=["health"])
def health_check(db: Session = Depends(get_db)):
    """Lightweight readiness check for load balancers and deployment monitoring."""
    from sqlalchemy import text
    db.execute(text("SELECT 1"))
    return {"status": "healthy", "service": settings.PROJECT_NAME, "environment": settings.ENVIRONMENT}

@app.on_event("startup")
async def migrate_database():
    from app.db.database import engine
    from sqlalchemy import inspect, text as sql_text
    inspector = inspect(engine)
    columns = [c["name"] for c in inspector.get_columns("staff")]
    if "profile_image" not in columns:
        with engine.connect() as conn:
            conn.execute(sql_text("ALTER TABLE staff ADD COLUMN profile_image VARCHAR"))
            conn.commit()
    tables = inspector.get_table_names()
    if "interns" in tables:
        intern_cols = [c["name"] for c in inspector.get_columns("interns")]
        with engine.connect() as conn:
            if "mode" not in intern_cols:
                conn.execute(sql_text("ALTER TABLE interns ADD COLUMN mode VARCHAR DEFAULT 'Training mode'"))
            if "batch_id" not in intern_cols:
                col_type = "UUID" if engine.dialect.name == "postgresql" else "CHAR(32)"
                conn.execute(sql_text(f"ALTER TABLE interns ADD COLUMN batch_id {col_type}"))
            conn.commit()
    if "batch_daily_reports" not in tables:
        from app.modules.batches.models_report import BatchDailyReport
        from app.db.base import Base
        Base.metadata.create_all(bind=engine)
