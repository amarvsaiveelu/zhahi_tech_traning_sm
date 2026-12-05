from sqlalchemy.orm import Session
from app.db.database import SessionLocal, engine
from app.db.base import Base

# Import ALL models so SQLAlchemy registers them before create_all
from app.modules.auth.models import Role, User
from app.modules.students.models import Student
from app.modules.students.models_fee import FeePayment
from app.modules.students.models_leave import StudentLeave
from app.modules.staff.models import Staff
from app.modules.staff.models_task import Task
from app.modules.staff.models_attendance import StaffAttendance, StaffPreference
from app.modules.courses.models import Course
from app.modules.batches.models import Batch, batch_student
from app.modules.batches.models_schedule import BatchSchedule
from app.modules.attendance.models import Attendance
from app.modules.notifications.models import Notification
from app.modules.counseling.models import CounselingEnquiry

from app.core.security import get_password_hash
from app.core.config import settings


def init_db():
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    print("Tables created.")

    db: Session = SessionLocal()

    # 1. SuperAdmin Role
    admin_role = db.query(Role).filter(Role.name == "SuperAdmin").first()
    if not admin_role:
        print("Creating SuperAdmin role...")
        admin_role = Role(name="SuperAdmin", permissions=["*"])
        db.add(admin_role)
        db.commit()
        db.refresh(admin_role)
    else:
        print("SuperAdmin role already exists.")

    # 2. Staff Role
    staff_role = db.query(Role).filter(Role.name == "Staff").first()
    if not staff_role:
        print("Creating Staff role...")
        staff_role = Role(name="Staff", permissions=[
            "manage:students", "manage:batches", "mark:attendance", "read:courses"
        ])
        db.add(staff_role)
        db.commit()
        db.refresh(staff_role)
    else:
        print("Staff role already exists.")

    # 3. Student Role
    student_role = db.query(Role).filter(Role.name == "Student").first()
    if not student_role:
        print("Creating Student role...")
        student_role = Role(name="Student", permissions=["read:self"])
        db.add(student_role)
        db.commit()
        db.refresh(student_role)
    else:
        print("Student role already exists.")

    # 4. Admin User
    admin_user = db.query(User).filter(User.email == "admin@zhahitech.com").first()
    if not admin_user:
        print("Creating admin user...")
        admin_user = User(
            email="admin@zhahitech.com",
            hashed_password=get_password_hash(settings.ADMIN_BOOTSTRAP_PASSWORD),
            first_name="Super",
            last_name="Admin",
            role_id=admin_role.id,
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        print("Admin user created: admin@zhahitech.com / admin123")
    else:
        print("Admin user already exists. Resetting admin password...")
        admin_user.hashed_password = get_password_hash("admin123")
        db.commit()
        db.refresh(admin_user)
        print("Admin password reset to: admin123")

    db.close()
    print("Database initialization complete!")


if __name__ == "__main__":
    print("Initializing PostgreSQL database...")
    init_db()
