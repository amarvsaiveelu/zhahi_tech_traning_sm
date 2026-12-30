import os
import logging
from datetime import date, datetime
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pymongo.database import Database
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError, PyMongoError

from app.core.config import settings
from app.db.database import clean_docs, get_db, get_next_sequence
from app.api.dependencies import get_current_user
from app.modules.auth.models import User

# Routers
from app.modules.auth.router import router as auth_router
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

logger = logging.getLogger(__name__)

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


# Register CORSMiddleware AFTER http middleware so it is outermost for normal & error responses
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ServerSelectionTimeoutError)
@app.exception_handler(ConnectionFailure)
async def mongodb_connection_exception_handler(request: Request, exc: PyMongoError):
    logger.error("MongoDB connection error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=503,
        content={
            "detail": "Database connection unavailable. Please verify MongoDB Atlas IP Access List and cluster status."
        },
    )


@app.exception_handler(PyMongoError)
async def mongodb_general_exception_handler(request: Request, exc: PyMongoError):
    logger.error("MongoDB error on %s %s: %s", request.method, request.url.path, exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "A database error occurred. Please try again."},
    )


# Register all routers
app.include_router(auth_router,            prefix=f"{settings.API_V1_STR}/auth",            tags=["auth"])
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


@app.get(f"{settings.API_V1_STR}/dashboard/stats")
def get_dashboard_stats(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    total_students = db["students"].count_documents({})
    total_staff = db["staff"].count_documents({})
    total_courses = db["courses"].count_documents({})
    total_batches = db["batches"].count_documents({})

    today_str = date.today().isoformat()
    today_records = list(db["attendance"].find({"date": today_str}, {"status": 1}))
    today_total = len(today_records)
    today_present = sum(1 for r in today_records if r.get("status") == "PRESENT")
    attendance_pct = round((today_present / today_total * 100) if today_total > 0 else 0, 1)

    recent_docs = clean_docs(list(db["students"].find().sort("_id", -1).limit(5)))
    uids = [str(s["user_id"]) for s in recent_docs if s.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": uids}})))
    } if uids else {}
    recent_enrollments = []
    for s in recent_docs:
        u = users_map.get(str(s.get("user_id")))
        recent_enrollments.append({
            "id": str(s.id),
            "name": s.get("name") or (f"{u.first_name} {u.last_name}" if u else "Unknown"),
            "email": u.email if u else s.get("email", ""),
        })

    batches = clean_docs(list(db["batches"].find({"is_active": True})))
    batch_occupancy = []
    for b in batches:
        enrolled = len(b.get("student_ids") or [])
        max_st = b.get("max_students", 30) or 0
        pct = round((enrolled / max_st * 100) if max_st > 0 else 0, 1)
        batch_occupancy.append({
            "batch_name": b.name,
            "enrolled": enrolled,
            "max_students": max_st,
            "percentage": pct,
        })

    att_agg = list(db["attendance"].aggregate([
        {
            "$group": {
                "_id": "$student_id",
                "total": {"$sum": 1},
                "present": {"$sum": {"$cond": [{"$eq": ["$status", "PRESENT"]}, 1, 0]}},
            }
        }
    ]))
    low_attendance_count = sum(
        1 for r in att_agg if r["total"] > 0 and (r["present"] / r["total"]) < 0.75
    )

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
def health_check(db: Database = Depends(get_db)):
    """Lightweight readiness check for load balancers and deployment monitoring."""
    db.command("ping")
    return {"status": "healthy", "service": settings.PROJECT_NAME, "environment": settings.ENVIRONMENT}


@app.on_event("startup")
async def initialize_mongodb():
    import logging
    from app.db.database import db as mongo_db

    try:
        mongo_db["users"].create_index("id", unique=True)
        mongo_db["users"].create_index("email", unique=True)
        mongo_db["roles"].create_index("name", unique=True)
        mongo_db["students"].create_index("id", unique=True)
        mongo_db["staff"].create_index("id", unique=True)
        mongo_db["courses"].create_index("id", unique=True)
        mongo_db["batches"].create_index("id", unique=True)
        mongo_db["counseling_enquiries"].create_index("enquiry_no", unique=True)
        mongo_db["admission_enquiries"].create_index("token", unique=True)

        if mongo_db["venues"].count_documents({}) == 0:
            for name in ["Zhahi", "LD", "MR"]:
                mongo_db["venues"].insert_one({
                    "id": get_next_sequence(mongo_db, "venues"),
                    "name": name,
                    "is_active": True,
                    "created_at": datetime.utcnow(),
                })
    except Exception as exc:
        logging.getLogger(__name__).warning("MongoDB startup initialization warning: %s", exc)
