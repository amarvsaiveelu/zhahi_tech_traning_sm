import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.db.database import engine, SessionLocal
from app.db.base import Base
from app.modules.auth.models import Role, User
import app.modules.students.models
import app.modules.students.models_fee
import app.modules.students.models_leave
import app.modules.students.models_portal
import app.modules.staff.models
import app.modules.staff.models_attendance
import app.modules.staff.models_task
import app.modules.courses.models
import app.modules.batches.models
import app.modules.batches.models_schedule
import app.modules.batches.models_report
import app.modules.attendance.models
import app.modules.notifications.models
import app.modules.internships.models

def migrate():
    print("Creating all tables in PostgreSQL if not exist...")
    Base.metadata.create_all(bind=engine)
    print("Tables created successfully.")

    db = SessionLocal()
    try:
        # Check / create Intern role
        intern_role = db.query(Role).filter(Role.name == "Intern").first()
        if not intern_role:
            print("Creating Intern role...")
            intern_role = Role(name="Intern", permissions=["intern:access", "read:self"])
            db.add(intern_role)
            db.commit()
            print("Intern role created!")
        else:
            print("Intern role already exists.")

        # Ensure Student role has read:self and student:access
        student_role = db.query(Role).filter(Role.name == "Student").first()
        if not student_role:
            print("Creating Student role...")
            student_role = Role(name="Student", permissions=["student:access", "read:self"])
            db.add(student_role)
            db.commit()
        else:
            perms = student_role.permissions or []
            if "student:access" not in perms:
                perms.append("student:access")
                student_role.permissions = perms
                db.commit()
                print("Updated Student role permissions.")

        print("Migration complete!")
    finally:
        db.close()

if __name__ == "__main__":
    migrate()
