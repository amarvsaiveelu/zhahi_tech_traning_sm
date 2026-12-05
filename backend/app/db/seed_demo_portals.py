import sys
import os
import uuid
from datetime import date, datetime, timedelta

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.main import app
from app.db.database import SessionLocal
from app.db.base import Base
from app.modules.auth.models import User, Role
from app.modules.students.models import Student
from app.modules.staff.models import Staff


from app.modules.internships.models import (
    InternshipProgram,
    Intern,
    InternTask,
    InternProject,
    InternDailyReport,
    InternWeeklyReport,
    InternEvaluation,
    InternMeeting,
)
from app.core.security import get_password_hash

def seed_demo_accounts():
    db = SessionLocal()
    try:
        # 1. Fetch Roles
        admin_role = db.query(Role).filter(Role.name == "SuperAdmin").first()
        staff_role = db.query(Role).filter(Role.name == "Staff").first()
        student_role = db.query(Role).filter(Role.name == "Student").first()
        intern_role = db.query(Role).filter(Role.name == "Intern").first()

        # 2. Seed/Ensure Staff User
        staff_user = db.query(User).filter(User.email == "staff@zhahitech.com").first()
        if not staff_user:
            staff_user = User(
                email="staff@zhahitech.com",
                hashed_password=get_password_hash("staff123"),
                first_name="Ramesh",
                last_name="Kumar",
                role_id=staff_role.id,
                is_active=True
            )
            db.add(staff_user)
            db.commit()
            db.refresh(staff_user)

        # Ensure Staff Profile
        staff_profile = db.query(Staff).filter(Staff.user_id == staff_user.id).first()
        if not staff_profile:
            staff_profile = Staff(
                user_id=staff_user.id,
                employee_id="STF-001",
                department="Computer Science & Engineering",
                designation="Senior Technical Trainer & Mentor",
                qualification="M.E. Computer Science",
                join_date=date(2023, 6, 1),
                contact_number="+91 98765 00001",
            )
            db.add(staff_profile)
            db.commit()
            db.refresh(staff_profile)

        # 3. Seed/Ensure Student User
        student_user = db.query(User).filter(User.email == "student@zhahitech.com").first()
        if not student_user:
            student_user = User(
                email="student@zhahitech.com",
                hashed_password=get_password_hash("student123"),
                first_name="Karthik",
                last_name="Rajan",
                role_id=student_role.id,
                is_active=True
            )
            db.add(student_user)
            db.commit()
            db.refresh(student_user)

        # Ensure Student Record
        student_rec = db.query(Student).filter(Student.email == "student@zhahitech.com").first()
        if not student_rec:
            student_rec = Student(
                user_id=student_user.id,
                name="Karthik Rajan",
                email="student@zhahitech.com",
                mobile_no="+91 98765 11111",
                date_of_birth=date(2002, 5, 14),
                qualification="B.Tech Information Technology",
                institute_name="PSG College of Technology",
                address="12/4 Anna Nagar, Chennai",
                joining_date=date(2026, 7, 1),
                batch="Batch-2026-A",
                mode="Offline",
                course_name="Full Stack Python & AI",
                time="10:00 AM - 01:00 PM",
                total_fees=35000.0,
                paid_fees=25000.0,
                pending_fees=10000.0,
                status="Current",
                payment_type="Installments",
            )
            db.add(student_rec)
            db.commit()
            db.refresh(student_rec)

        # 4. Seed Internship Program
        program = db.query(InternshipProgram).first()
        if not program:
            program = InternshipProgram(
                title="Full Stack Software Engineering Internship",
                description="Intensive industry internship focusing on production React, FastAPI, PostgreSQL, and Cloud Native deployments.",
                department="Software Engineering",
                duration="3 Months",
                start_date=date(2026, 9, 1),
                end_date=date(2026, 12, 1),
                internship_type="Full-time",
                is_active=True,
            )
            db.add(program)
            db.commit()
            db.refresh(program)

        # 5. Seed/Ensure Intern User
        intern_user = db.query(User).filter(User.email == "intern@zhahitech.com").first()
        if not intern_user:
            intern_user = User(
                email="intern@zhahitech.com",
                hashed_password=get_password_hash("intern123"),
                first_name="Pooja",
                last_name="Sundaram",
                role_id=intern_role.id,
                is_active=True
            )
            db.add(intern_user)
            db.commit()
            db.refresh(intern_user)

        # Ensure Intern Record
        intern_rec = db.query(Intern).filter(Intern.email == "intern@zhahitech.com").first()
        if not intern_rec:
            intern_rec = Intern(
                user_id=intern_user.id,
                intern_id="INT-2026-001",
                program_id=program.id,
                mentor_id=staff_profile.id,
                name="Pooja Sundaram",
                email="intern@zhahitech.com",
                mobile_no="+91 98765 22222",
                department="Software Engineering",
                start_date=date(2026, 9, 1),
                end_date=date(2026, 12, 1),
                status="ACTIVE"
            )
            db.add(intern_rec)
            db.commit()
            db.refresh(intern_rec)

            # Add sample intern tasks
            t1 = InternTask(
                intern_id=intern_rec.id,
                title="Initialize Repository Architecture & ESLint Rules",
                description="Setup repository structure, configure pre-commit hooks and Tailwind styling system.",
                priority="HIGH",
                due_date=date.today() - timedelta(days=10),
                status="COMPLETED",
                submission_link="https://github.com/zhahi-intern/mono-setup",
                submission_notes="Branch setup and all hooks verified.",
                mentor_remarks="Excellent setup. Clean branch structure.",
                assigned_by=staff_user.id
            )
            t2 = InternTask(
                intern_id=intern_rec.id,
                title="Develop Student and Intern Portal Layouts",
                description="Build dedicated independent navigation, sidebar, and dashboard view components.",
                priority="HIGH",
                due_date=date.today() + timedelta(days=2),
                status="IN_PROGRESS",
                assigned_by=staff_user.id
            )
            t3 = InternTask(
                intern_id=intern_rec.id,
                title="Implement Role-Based API Authorization Guards",
                description="Ensure backend enforces 403 Forbidden when cross-portal access is attempted.",
                priority="MEDIUM",
                due_date=date.today() + timedelta(days=5),
                status="ASSIGNED",
                assigned_by=staff_user.id
            )
            db.add_all([t1, t2, t3])

            # Add sample intern project
            proj = InternProject(
                intern_id=intern_rec.id,
                title="TrainMaster ERP: Cloud-Native Microservices & Portals",
                description="Multi-tenant institute ERP with student, intern, and mentor portals.",
                requirements="1. Decoupled portals\n2. Strict RBAC backend\n3. PostgreSQL normalization\n4. Responsive UI",
                technologies="React 19, FastAPI, PostgreSQL, TailwindCSS",
                github_url="https://github.com/zhahi-intern/trainmaster-erp",
                live_demo_url="http://localhost:5173/intern/dashboard",
                status="UNDER_REVIEW",
                submitted_at=datetime.utcnow() - timedelta(days=2),
                score=94.0,
                feedback="Architecture is well separated. Excellent clean code standards."
            )
            db.add(proj)

            # Add sample daily report
            dr = InternDailyReport(
                intern_id=intern_rec.id,
                report_date=date.today() - timedelta(days=1),
                tasks_completed="Configured independent routes and verified PostgreSQL tables",
                work_description="Worked on backend routers and frontend layouts for student and intern portals.",
                technologies_used="React, FastAPI, SQLAlchemy",
                challenges="Separating RBAC dependencies without code duplication.",
                next_day_plan="Complete frontend page modules and test end-to-end.",
                status="REVIEWED",
                mentor_remarks="Good progress."
            )
            db.add(dr)

            # Add sample weekly report
            wr = InternWeeklyReport(
                intern_id=intern_rec.id,
                week_number=3,
                summary="Implemented complete backend API contracts for both portals and verified database constraints.",
                completed_tasks="Database migration, portal routers, test fixtures",
                pending_tasks="Frontend UI polishing",
                progress=80.0,
                learning_outcomes="Gained solid mastery over SQLAlchemy declarative relationships and FastAPI dependency injection.",
                status="REVIEWED",
                mentor_feedback="Very strong performance this week."
            )
            db.add(wr)

            # Add sample evaluation
            ev = InternEvaluation(
                intern_id=intern_rec.id,
                mentor_id=staff_profile.id,
                technical_score=94.0,
                communication_score=90.0,
                problem_solving_score=92.0,
                report_submission_score=95.0,
                overall_score=92.8,
                remarks="Consistently delivers high quality, modular and well-documented work."
            )
            db.add(ev)

            # Add sample meeting
            mt = InternMeeting(
                intern_id=intern_rec.id,
                mentor_id=staff_profile.id,
                meeting_date=date.today() + timedelta(days=2),
                meeting_time=datetime.strptime("15:30", "%H:%M").time(),
                agenda="Sprint 3 Code Review & Milestone Check-in",
                meeting_link="https://meet.google.com/zhahi-intern-review",
                status="SCHEDULED"
            )
            db.add(mt)

            db.commit()

        print("Demo accounts and records seeded successfully!")
        print("  SuperAdmin: admin@zhahitech.com / admin123")
        print("  Staff:      staff@zhahitech.com / staff123")
        print("  Student:    student@zhahitech.com / student123")
        print("  Intern:     intern@zhahitech.com / intern123")

    finally:
        db.close()

if __name__ == "__main__":
    seed_demo_accounts()
