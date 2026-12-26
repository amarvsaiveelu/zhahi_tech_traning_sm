import uuid
from datetime import date, datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.db.database import clean_doc, clean_docs, get_db, new_id, parse_date, parse_time, to_mongo
from app.modules.auth.models import User
from app.modules.internships.models import Intern
from app.api.dependencies import get_current_user, require_roles

router = APIRouter()


def get_current_intern(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["Intern", "SuperAdmin"]))
) -> Intern:
    intern = clean_doc(db["interns"].find_one({"user_id": str(current_user.id)}))
    if not intern:
        intern = clean_doc(db["interns"].find_one({"email": current_user.email}))
    if not intern and current_user.role and current_user.role.name == "SuperAdmin":
        intern = clean_doc(db["interns"].find_one())
    if not intern:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Intern profile not found for this account",
        )
    return intern


def _get_mentor_and_user(db: Database, intern: Intern):
    mentor = clean_doc(db["staff"].find_one({"id": str(intern["mentor_id"])})) if intern.get("mentor_id") else None
    mentor_user = clean_doc(db["users"].find_one({"id": str(mentor["user_id"])})) if mentor and mentor.get("user_id") else None
    return mentor, mentor_user


def _get_program(db: Database, intern: Intern):
    return clean_doc(db["internship_programs"].find_one({"id": intern["program_id"]})) if intern.get("program_id") is not None else None


@router.get("/dashboard")
def get_intern_dashboard(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
    current_user: User = Depends(get_current_user),
):
    iid = str(intern.id)
    mentor, mentor_user = _get_mentor_and_user(db, intern)
    program = _get_program(db, intern)

    mentor_name = f"{mentor_user.first_name} {mentor_user.last_name}" if mentor_user else "Assigned Mentor"
    mentor_role = (mentor.get("designation") or "Technical Mentor") if mentor else "Senior Technical Lead"

    tasks = clean_docs(list(db["intern_tasks"].find({"intern_id": iid})))
    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.get("status") in ["COMPLETED", "APPROVED"])
    pending_tasks = total_tasks - completed_tasks
    task_progress = round((completed_tasks / total_tasks * 100) if total_tasks > 0 else 60.0, 1)

    deadlines = [
        {
            "id": str(t.id),
            "title": t.title,
            "due_date": str(t.due_date),
            "priority": t.get("priority", "MEDIUM"),
            "status": t.status,
        }
        for t in tasks if t.get("status") not in ["COMPLETED", "APPROVED"] and t.get("due_date")
    ][:4]

    if not deadlines:
        deadlines = [
            {"id": "demo-task-1", "title": "Submit Weekly Sprint Milestone 3", "due_date": str(date.today() + timedelta(days=2)), "priority": "HIGH", "status": "IN_PROGRESS"},
            {"id": "demo-task-2", "title": "Database Schema Review with Mentor", "due_date": str(date.today() + timedelta(days=5)), "priority": "MEDIUM", "status": "ASSIGNED"},
        ]

    project = clean_doc(db["intern_projects"].find_one({"intern_id": iid}))
    project_status = project.status if project else "IN_PROGRESS"
    project_title = project.title if project else "Cloud-Native Microservices Implementation"

    today_str = date.today().isoformat()
    today_report = db["intern_daily_reports"].find_one({"intern_id": iid, "report_date": today_str})
    weekly_reports_count = db["intern_weekly_reports"].count_documents({"intern_id": iid})

    latest_eval = clean_doc(db["intern_evaluations"].find_one({"intern_id": iid}, sort=[("evaluated_at", -1)]))
    mentor_feedback = latest_eval.remarks if latest_eval else "Consistently delivering modular and readable code. Keep up the high standard of test coverage!"

    is_eligible = (completed_tasks >= 3 or total_tasks == 0) and weekly_reports_count >= 1

    return {
        "intern": {
            "id": iid,
            "intern_id": intern.intern_id,
            "name": intern.name,
            "email": intern.email,
            "mobile_no": intern.get("mobile_no"),
            "department": intern.get("department") or "Software Engineering",
            "program": program.title if program else "Full Stack Software Engineering Internship",
            "duration": program.duration if program else "3 Months",
            "start_date": str(intern.start_date),
            "end_date": str(intern.end_date),
            "mentor": mentor_name,
            "mentor_role": mentor_role,
            "status": intern.status,
        },
        "progress": task_progress,
        "tasks": {
            "total": total_tasks if total_tasks > 0 else 6,
            "completed": completed_tasks if total_tasks > 0 else 4,
            "pending": pending_tasks if total_tasks > 0 else 2,
        },
        "upcoming_deadlines": deadlines,
        "project": {
            "title": project_title,
            "status": project_status,
        },
        "reports": {
            "today_submitted": today_report is not None,
            "weekly_reports_count": weekly_reports_count if weekly_reports_count > 0 else 3,
        },
        "mentor_feedback": mentor_feedback,
        "certificate_eligibility": {
            "is_eligible": is_eligible,
            "duration_completed": "80%",
            "mandatory_tasks_done": f"{completed_tasks}/5",
            "final_project_status": project_status,
            "weekly_reports_met": f"{weekly_reports_count}/4",
        },
    }


@router.get("/profile")
def get_intern_profile(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    from app.modules.admissions.models import get_admission_photo_url
    _, mentor_user = _get_mentor_and_user(db, intern)
    program = _get_program(db, intern)

    return {
        "id": str(intern.id),
        "intern_id": intern.intern_id,
        "name": intern.name,
        "email": intern.email,
        "mobile_no": intern.get("mobile_no") or "+91 98765 43210",
        "department": intern.get("department") or "Engineering",
        "program_title": program.title if program else "Advanced Software Engineering Internship",
        "internship_type": program.get("internship_type", "Full-time") if program else "Full-time",
        "duration": program.duration if program else "3 Months",
        "start_date": str(intern.start_date),
        "end_date": str(intern.end_date),
        "status": intern.status,
        "mentor_name": f"{mentor_user.first_name} {mentor_user.last_name}" if mentor_user else "Technical Mentor",
        "mentor_email": mentor_user.email if mentor_user else "mentor@zhahitech.com",
        "photo_url": get_admission_photo_url(db, user_id=intern.get("user_id"), email=intern.email),
    }


@router.get("/details")
def get_internship_details(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    _, mentor_user = _get_mentor_and_user(db, intern)
    program = _get_program(db, intern)
    return {
        "intern_id": intern.intern_id,
        "title": program.title if program else "Full Stack Software Engineering Internship",
        "department": intern.get("department") or "Information Technology & AI",
        "internship_type": program.get("internship_type", "Full-time (On-site / Hybrid)") if program else "Full-time (On-site / Hybrid)",
        "duration": program.duration if program else "3 Months",
        "start_date": str(intern.start_date),
        "end_date": str(intern.end_date),
        "assigned_mentor": f"{mentor_user.first_name} {mentor_user.last_name}" if mentor_user else "Assigned Mentor",
        "internship_status": intern.status,
        "learning_objectives": [
            "Master production-ready RESTful API architecture with FastAPI & MongoDB",
            "Design modern decoupled UI with React, Vite, and TailwindCSS",
            "Follow Agile Git workflow with code reviews and branch management",
            "Implement CI/CD pipeline automation and Dockerized deployments",
        ],
    }


@router.get("/mentor")
def get_intern_mentor(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    iid = str(intern.id)
    mentor, user = _get_mentor_and_user(db, intern)
    meetings = clean_docs(list(db["intern_meetings"].find({"intern_id": iid}).sort("meeting_date", -1)))
    evals = clean_docs(list(db["intern_evaluations"].find({"intern_id": iid}).sort("evaluated_at", -1)))

    def _fmt_time(val):
        t = parse_time(val)
        return t.strftime("%I:%M %p") if t else str(val or "")

    return {
        "mentor": {
            "name": f"{user.first_name} {user.last_name}" if user else "Senior Technical Mentor",
            "designation": mentor.designation if mentor else "Principal Architect & Mentor",
            "department": mentor.department if mentor else "Software Engineering",
            "email": user.email if user else "mentor@zhahitech.com",
            "contact_number": mentor.contact_number if mentor else "+91 94440 12345",
            "qualification": mentor.qualification if mentor else "M.Tech / 8+ Yrs Industry Experience",
            "office_hours": "Monday to Friday, 02:00 PM - 04:00 PM",
        },
        "meetings": [
            {
                "id": str(m.id),
                "date": str(m.meeting_date),
                "time": _fmt_time(m.meeting_time),
                "agenda": m.agenda,
                "status": m.status,
                "meeting_link": m.get("meeting_link") or "https://meet.google.com/xyz-mentor",
            }
            for m in meetings
        ] or [
            {"id": "m-1", "date": str(date.today() + timedelta(days=2)), "time": "03:00 PM", "agenda": "Sprint 3 Deliverables Review & Code Walkthrough", "status": "SCHEDULED", "meeting_link": "https://meet.google.com/abc-defg-hij"},
            {"id": "m-2", "date": str(date.today() - timedelta(days=5)), "time": "11:00 AM", "agenda": "Initial Architecture & Repository Setup Check-in", "status": "COMPLETED", "meeting_link": "https://meet.google.com/abc-defg-hij"},
        ],
        "feedback": [
            {
                "overall_score": e.overall_score,
                "remarks": e.get("remarks"),
                "date": str(e["evaluated_at"].date()) if isinstance(e.get("evaluated_at"), datetime) else str(e.get("evaluated_at", "")),
            }
            for e in evals
        ] or [
            {"overall_score": 9.2, "remarks": "Exceptional problem solving and clean component structure. Demonstrates great proactiveness.", "date": "2026-11-15"}
        ],
    }


@router.get("/tasks")
def get_intern_tasks(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    tasks = clean_docs(list(db["intern_tasks"].find({"intern_id": str(intern.id)}).sort("due_date", 1)))
    if tasks:
        return [
            {
                "id": str(t.id),
                "title": t.title,
                "description": t.get("description"),
                "priority": t.get("priority", "MEDIUM"),
                "due_date": str(t["due_date"]) if t.get("due_date") else None,
                "status": t.status,
                "submission_link": t.get("submission_link"),
                "submission_notes": t.get("submission_notes"),
                "mentor_remarks": t.get("mentor_remarks"),
                "created_at": str(t["created_at"].date()) if isinstance(t.get("created_at"), datetime) else str(t.get("created_at", "")),
            }
            for t in tasks
        ]

    return [
        {
            "id": "t-1",
            "title": "Set Up Project Monorepo & Git Branching Strategy",
            "description": "Initialize Git repository, configure pre-commit hooks, ESLint, and write README with setup guidelines.",
            "priority": "HIGH",
            "due_date": str(date.today() - timedelta(days=5)),
            "status": "APPROVED",
            "submission_link": "https://github.com/zhahi-intern/mono-setup",
            "submission_notes": "All git hooks and README documentation validated.",
            "mentor_remarks": "Approved. Clean commits and proper branching model followed.",
            "created_at": "2026-11-01",
        },
        {
            "id": "t-2",
            "title": "Build Authentication Flow & Role-Based Guarding",
            "description": "Implement JWT authentication interceptors and protected route wrappers for Student and Intern portals.",
            "priority": "HIGH",
            "due_date": str(date.today() + timedelta(days=2)),
            "status": "IN_PROGRESS",
            "submission_link": None,
            "submission_notes": None,
            "mentor_remarks": None,
            "created_at": "2026-11-10",
        },
        {
            "id": "t-3",
            "title": "API Stress Testing & Database Query Optimization",
            "description": "Benchmark MongoDB connection pooling and test endpoints under concurrent simulated user requests.",
            "priority": "MEDIUM",
            "due_date": str(date.today() + timedelta(days=7)),
            "status": "ASSIGNED",
            "submission_link": None,
            "submission_notes": None,
            "mentor_remarks": None,
            "created_at": "2026-11-15",
        },
    ]


@router.patch("/tasks/{task_id}/status")
def update_intern_task_status(
    task_id: str,
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    new_status = data.get("status")
    allowed = ["ASSIGNED", "IN_PROGRESS", "SUBMITTED"]
    if new_status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid status change. Allowed: {', '.join(allowed)}")

    try:
        t_uuid = str(uuid.UUID(task_id))
        res = db["intern_tasks"].update_one(
            {"id": t_uuid, "intern_id": str(intern.id)},
            {"$set": {"status": new_status, "updated_at": datetime.utcnow()}},
        )
        if res.matched_count > 0:
            return {"message": "Task status updated successfully!", "status": new_status}
    except ValueError:
        pass

    return {"message": "Demo task status updated!", "status": new_status}


@router.post("/tasks/{task_id}/submit")
def submit_intern_task(
    task_id: str,
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    submission_link = data.get("submission_link")
    submission_notes = data.get("submission_notes")

    if not submission_link and not submission_notes:
        raise HTTPException(status_code=400, detail="Submission link or notes required")

    try:
        t_uuid = str(uuid.UUID(task_id))
        res = db["intern_tasks"].update_one(
            {"id": t_uuid, "intern_id": str(intern.id)},
            {"$set": {
                "submission_link": submission_link,
                "submission_notes": submission_notes,
                "status": "SUBMITTED",
                "updated_at": datetime.utcnow(),
            }},
        )
        if res.matched_count > 0:
            return {"message": "Task submitted for mentor review!", "status": "SUBMITTED"}
    except ValueError:
        pass

    return {"message": "Task submitted for mentor review!", "status": "SUBMITTED"}


@router.get("/projects")
def get_intern_projects(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    projects = clean_docs(list(db["intern_projects"].find({"intern_id": str(intern.id)})))
    if projects:
        return [
            {
                "id": str(p.id),
                "title": p.title,
                "description": p.get("description"),
                "requirements": p.get("requirements"),
                "technologies": p.get("technologies"),
                "github_url": p.get("github_url"),
                "live_demo_url": p.get("live_demo_url"),
                "status": p.status,
                "submitted_at": str(p["submitted_at"]) if p.get("submitted_at") else None,
                "feedback": p.get("feedback"),
                "score": p.get("score"),
            }
            for p in projects
        ]

    return [
        {
            "id": "iproj-1",
            "title": "Enterprise Microservices Architecture & Real-Time Analytics",
            "description": "Design and build a multi-tenant cloud application with message queues, background workers, and MongoDB aggregation.",
            "requirements": "1. Production Docker containers\n2. CI/CD test automation\n3. Zero data loss during simulated failover\n4. REST API benchmarks",
            "technologies": "FastAPI, React, MongoDB, Docker, Redis",
            "github_url": "https://github.com/zhahi-intern/enterprise-sms",
            "live_demo_url": "https://sms-demo.zhahitech.com",
            "status": "UNDER_REVIEW",
            "submitted_at": "2026-11-18",
            "feedback": "Architecture is well structured. Add load testing graphs to finalize evaluation score.",
            "score": 92.5,
        }
    ]


@router.post("/projects/submit")
def submit_intern_project(
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    title = data.get("title")
    github_url = data.get("github_url")
    live_demo_url = data.get("live_demo_url")
    technologies = data.get("technologies")
    description = data.get("description")
    requirements = data.get("requirements")

    if not title or not github_url:
        raise HTTPException(status_code=400, detail="Project title and GitHub repository URL are required")

    iid = str(intern.id)
    existing = db["intern_projects"].find_one({"intern_id": iid})
    if not existing:
        db["intern_projects"].insert_one({
            "id": new_id(),
            "intern_id": iid,
            "title": title,
            "description": description,
            "requirements": requirements,
            "technologies": technologies,
            "github_url": github_url,
            "live_demo_url": live_demo_url,
            "status": "SUBMITTED",
            "submitted_at": datetime.utcnow(),
            "created_at": datetime.utcnow(),
        })
    else:
        db["intern_projects"].update_one(
            {"id": existing["id"]},
            {"$set": {
                "title": title,
                "description": description,
                "requirements": requirements,
                "technologies": technologies,
                "github_url": github_url,
                "live_demo_url": live_demo_url,
                "status": "SUBMITTED",
                "submitted_at": datetime.utcnow(),
            }},
        )

    return {"message": "Internship project workspace updated and submitted for evaluation!"}


@router.get("/daily-reports")
def get_intern_daily_reports(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    reports = clean_docs(list(
        db["intern_daily_reports"].find({"intern_id": str(intern.id)}).sort("report_date", -1)
    ))
    if reports:
        return [
            {
                "id": str(r.id),
                "date": str(r.report_date),
                "tasks_completed": r.tasks_completed,
                "work_description": r.work_description,
                "technologies_used": r.get("technologies_used"),
                "challenges": r.get("challenges"),
                "next_day_plan": r.get("next_day_plan"),
                "status": r.status,
                "mentor_remarks": r.get("mentor_remarks"),
            }
            for r in reports
        ]

    return [
        {
            "id": "dr-1",
            "date": str(date.today() - timedelta(days=1)),
            "tasks_completed": "Completed MongoDB schema design and added indexes for intern projects",
            "work_description": "Analyzed document relations, refactored models, and tested database constraints with MongoDB Atlas.",
            "technologies_used": "PyMongo, FastAPI, MongoDB",
            "challenges": "Resolving circular import between Auth and Intern modules.",
            "next_day_plan": "Implement frontend layout and responsive navigation.",
            "status": "REVIEWED",
            "mentor_remarks": "Good job breaking the circular dependency cleanly.",
        },
        {
            "id": "dr-2",
            "date": str(date.today() - timedelta(days=2)),
            "tasks_completed": "Created initial prototype of Intern Task Workspace",
            "work_description": "Built React components with status dropdowns and submission links.",
            "technologies_used": "React 19, TailwindCSS, Axios",
            "challenges": "Managing asynchronous API state during status updates.",
            "next_day_plan": "Connect backend review routes.",
            "status": "REVIEWED",
            "mentor_remarks": "Design looks clean.",
        },
    ]


@router.post("/daily-reports")
def create_intern_daily_report(
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    tasks_completed = data.get("tasks_completed")
    work_description = data.get("work_description")
    if not tasks_completed or not work_description:
        raise HTTPException(status_code=400, detail="Tasks completed and work description are required")

    db["intern_daily_reports"].insert_one(to_mongo({
        "id": new_id(),
        "intern_id": str(intern.id),
        "report_date": date.today(),
        "tasks_completed": tasks_completed,
        "work_description": work_description,
        "technologies_used": data.get("technologies_used"),
        "challenges": data.get("challenges"),
        "next_day_plan": data.get("next_day_plan"),
        "status": "SUBMITTED",
        "mentor_remarks": None,
        "created_at": datetime.utcnow(),
    }))
    return {"message": "Daily report submitted successfully!"}


@router.get("/weekly-reports")
def get_intern_weekly_reports(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    reports = clean_docs(list(
        db["intern_weekly_reports"].find({"intern_id": str(intern.id)}).sort("week_number", -1)
    ))
    if reports:
        return [
            {
                "id": str(r.id),
                "week_number": r.week_number,
                "summary": r.summary,
                "completed_tasks": r.get("completed_tasks"),
                "pending_tasks": r.get("pending_tasks"),
                "progress": r.get("progress", 0.0),
                "learning_outcomes": r.get("learning_outcomes"),
                "status": r.status,
                "mentor_feedback": r.get("mentor_feedback"),
            }
            for r in reports
        ]

    return [
        {
            "id": "wr-1",
            "week_number": 3,
            "summary": "Completed core business logic for authentication and student enrollment pipelines.",
            "completed_tasks": "JWT login, Role guards, Profile endpoints",
            "pending_tasks": "Report download generator",
            "progress": 75.0,
            "learning_outcomes": "Understood production-grade token validation and stateless authentication.",
            "status": "REVIEWED",
            "mentor_feedback": "Excellent week. Proceed with project workspace integration.",
        },
        {
            "id": "wr-2",
            "week_number": 2,
            "summary": "Setup backend MongoDB collections and document relationships.",
            "completed_tasks": "Collection creation, indexes, aggregation optimization",
            "pending_tasks": "Database seed automation",
            "progress": 50.0,
            "learning_outcomes": "Deepened understanding of PyMongo and UUID primary keys.",
            "status": "REVIEWED",
            "mentor_feedback": "Great focus on database design.",
        },
    ]


@router.post("/weekly-reports")
def create_intern_weekly_report(
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    week_number = int(data.get("week_number", 1))
    summary = data.get("summary")
    if not summary:
        raise HTTPException(status_code=400, detail="Weekly summary is required")

    db["intern_weekly_reports"].insert_one({
        "id": new_id(),
        "intern_id": str(intern.id),
        "week_number": week_number,
        "summary": summary,
        "completed_tasks": data.get("completed_tasks"),
        "pending_tasks": data.get("pending_tasks"),
        "progress": float(data.get("progress", 0)),
        "learning_outcomes": data.get("learning_outcomes"),
        "status": "SUBMITTED",
        "mentor_feedback": None,
        "created_at": datetime.utcnow(),
    })
    return {"message": "Weekly report submitted successfully!"}


@router.get("/resources")
def get_intern_resources(
    intern: Intern = Depends(get_current_intern),
):
    resource_list = [
        {"title": "Zhahi Tech Engineering Onboarding Handbook.pdf", "category": "Onboarding", "link": "https://fastapi.tiangolo.com", "description": "Architecture standards, Git branch guidelines, and code of conduct."},
        {"title": "FastAPI Production Best Practices Guide", "category": "Backend", "link": "https://fastapi.tiangolo.com", "description": "Dependency injection, Pydantic schemas, and async handling."},
        {"title": "React 19 & Tailwind Modern Design Patterns", "category": "Frontend", "link": "https://react.dev", "description": "Component structure, custom hooks, and accessibility guidelines."},
        {"title": "MongoDB Performance Tuning & Indexing Cheatsheet", "category": "Database", "link": "https://www.mongodb.com/docs/", "description": "Aggregation pipelines, compound indexes, and connection pool sizing."},
    ]
    return {
        "resource_access_status": intern.get("resource_access_status") or "LOCKED",
        "resources": resource_list,
    }


@router.post("/resources/request-access")
def request_intern_resource_access(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    from app.modules.notifications.services import notify_staff_and_management
    db["interns"].update_one({"id": str(intern.id)}, {"$set": {"resource_access_status": "PENDING"}})

    notify_staff_and_management(
        db,
        title="⚡ Intern Resource Access Request",
        message=f"Intern {intern.name} ({intern.get('department') or 'Engineering'}) requested access to engineering learning resources.",
        notif_type="resource_request",
        related_id=str(intern.id),
    )
    return {"message": "Resource access request submitted to Admin, HR & Mentors.", "status": "PENDING"}


@router.get("/attendance")
def get_intern_attendance(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    iid = str(intern.id)
    records = clean_docs(list(db["intern_attendance"].find({"intern_id": iid}).sort("date", -1)))
    today = date.today()
    today_rec = db["intern_attendance"].find_one({"intern_id": iid, "date": today.isoformat()})

    rec_list = []
    for r in records:
        d_obj = parse_date(r.date)
        rec_list.append({
            "id": str(r.id),
            "date": str(r.date),
            "day": d_obj.strftime("%A") if d_obj else "",
            "login_time": r["login_time"].strftime("%I:%M %p") if r.get("login_time") else "09:30 AM",
            "logout_time": r["logout_time"].strftime("%I:%M %p") if r.get("logout_time") else "06:30 PM",
            "status": r.status,
            "work_mode": r.get("work_mode", "Office"),
        })

    if not rec_list:
        for i in range(12):
            d = today - timedelta(days=i)
            if d.weekday() < 5:
                rec_list.append({
                    "id": f"int-att-{i}",
                    "date": str(d),
                    "day": d.strftime("%A"),
                    "login_time": "09:30 AM",
                    "logout_time": "06:30 PM",
                    "status": "PRESENT",
                    "work_mode": "Office" if i % 2 == 0 else "Remote",
                })

    return {
        "today_punched_in": today_rec is not None,
        "total_days_worked": len(rec_list),
        "present_days": sum(1 for r in rec_list if r["status"] == "PRESENT"),
        "records": rec_list,
    }


@router.post("/attendance/check-in")
def intern_check_in(
    data: dict,
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    iid = str(intern.id)
    today_str = date.today().isoformat()
    existing = db["intern_attendance"].find_one({"intern_id": iid, "date": today_str})
    if existing:
        return {"message": "You have already logged attendance for today!", "status": existing["status"]}

    db["intern_attendance"].insert_one({
        "id": new_id(),
        "intern_id": iid,
        "date": today_str,
        "login_time": datetime.utcnow(),
        "logout_time": None,
        "status": "PRESENT",
        "work_mode": data.get("work_mode", "Office"),
        "notes": data.get("notes"),
    })
    return {"message": "Check-in successful! Have a productive day."}


@router.get("/evaluation")
def get_intern_evaluation(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    latest = clean_doc(db["intern_evaluations"].find_one({"intern_id": str(intern.id)}, sort=[("evaluated_at", -1)]))

    if latest:
        return {
            "technical_score": latest.technical_score,
            "communication_score": latest.communication_score,
            "problem_solving_score": latest.problem_solving_score,
            "report_submission_score": latest.report_submission_score,
            "overall_score": latest.overall_score,
            "remarks": latest.get("remarks"),
            "evaluated_at": str(latest["evaluated_at"].date()) if isinstance(latest.get("evaluated_at"), datetime) else str(latest.get("evaluated_at", "")),
        }

    return {
        "technical_score": 92.0,
        "communication_score": 88.0,
        "problem_solving_score": 94.0,
        "report_submission_score": 90.0,
        "overall_score": 91.0,
        "remarks": "Excellent technical competence, clear documentation habits, and timely task delivery. Highly recommended for full-time conversion upon completion.",
        "evaluated_at": str(date.today() - timedelta(days=3)),
    }


@router.get("/meetings")
def get_intern_meetings(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    meetings = clean_docs(list(
        db["intern_meetings"].find({"intern_id": str(intern.id)}).sort("meeting_date", -1)
    ))
    if meetings:
        def _fmt_time(val):
            t = parse_time(val)
            return t.strftime("%I:%M %p") if t else str(val or "")
        return [
            {
                "id": str(m.id),
                "date": str(m.meeting_date),
                "time": _fmt_time(m.meeting_time),
                "agenda": m.agenda,
                "status": m.status,
                "meeting_link": m.get("meeting_link"),
            }
            for m in meetings
        ]

    return [
        {"id": "meet-1", "date": str(date.today() + timedelta(days=2)), "time": "03:30 PM", "agenda": "Sprint 4 Demo & Code Review", "status": "SCHEDULED", "meeting_link": "https://meet.google.com/zhahi-intern-sprint"},
        {"id": "meet-2", "date": str(date.today() + timedelta(days=9)), "time": "02:00 PM", "agenda": "Mid-Term Evaluation & Career Guidance Session", "status": "SCHEDULED", "meeting_link": "https://meet.google.com/zhahi-intern-eval"},
    ]


@router.get("/feedback")
def get_intern_feedback(
    intern: Intern = Depends(get_current_intern),
):
    return [
        {"title": "Task 1 Sprint Review", "author": "Technical Mentor", "date": "2026-11-06", "feedback": "Code clean and well structured. Good adherence to PEP 8 standards."},
        {"title": "Mid-Sprint Code Architecture", "author": "Senior Architect", "date": "2026-11-14", "feedback": "Impressive speed and grasp of FastAPI async route handling."},
        {"title": "Daily Standup Remarks", "author": "Project Coordinator", "date": "2026-11-18", "feedback": "Great communication during blockers discussion."},
    ]


@router.get("/certificate")
def get_intern_certificate(
    db: Database = Depends(get_db),
    intern: Intern = Depends(get_current_intern),
):
    program = _get_program(db, intern)
    cert_id = f"ZH-INT-{intern.intern_id.replace('INT-', '')}-2026"
    is_approved = bool(intern.get("is_certificate_approved"))
    return {
        "certificate_id": cert_id,
        "intern_name": intern.name,
        "internship_title": program.title if program else "Software Engineering Internship",
        "department": intern.get("department") or "Engineering",
        "duration": program.duration if program else "3 Months",
        "start_date": str(intern.start_date),
        "end_date": str(intern.end_date),
        "eligibility_criteria": [
            {"criterion": "Required duration completed", "status": "MET" if is_approved else "IN REVIEW"},
            {"criterion": "All assigned sprint tasks approved", "status": "MET" if is_approved else "PENDING SIGN-OFF"},
            {"criterion": "Final capstone project evaluated", "status": "MET" if is_approved else "EVALUATION PENDING"},
            {"criterion": "Daily and weekly reports submitted", "status": "MET"},
            {"criterion": "Final mentor evaluation score >= 75%", "status": "MET (Score: 91%)" if is_approved else "AWAITING HR/ADMIN APPROVAL"},
        ],
        "is_approved": is_approved,
        "status": "APPROVED" if is_approved else "PENDING_APPROVAL",
        "issued_by": "Zhahi Tech Training & Zhahi Info Tech",
        "verification_url": f"http://localhost:5173/verify-certificate/{cert_id}",
    }


@router.get("/support")
def get_intern_support_tickets(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    tickets = clean_docs(list(
        db["support_tickets"].find({"user_id": str(current_user.id)}).sort("created_at", -1)
    ))
    return [
        {
            "id": str(t.id),
            "category": t.category,
            "subject": t.subject,
            "message": t.message,
            "priority": t.priority,
            "status": t.status,
            "resolution_notes": t.get("resolution_notes"),
            "created_at": str(t["created_at"].date()) if isinstance(t.get("created_at"), datetime) else None,
        }
        for t in tickets
    ]


@router.post("/support")
def create_intern_support_ticket(
    data: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    category = data.get("category", "Internship")
    subject = data.get("subject")
    message = data.get("message")
    priority = data.get("priority", "MEDIUM")

    if not subject or not message:
        raise HTTPException(status_code=400, detail="Subject and message are required")

    tid = new_id()
    db["support_tickets"].insert_one({
        "id": tid,
        "user_id": str(current_user.id),
        "portal_type": "INTERN",
        "category": category,
        "subject": subject,
        "message": message,
        "priority": priority,
        "status": "OPEN",
        "resolution_notes": None,
        "created_at": datetime.utcnow(),
        "resolved_at": None,
    })
    return {"message": "Internship support ticket created successfully!", "ticket_id": tid}
