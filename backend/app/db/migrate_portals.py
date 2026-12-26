import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from app.db.database import db
from app.modules.auth.services import get_or_create_role


def migrate():
    print("Ensuring MongoDB roles for portals...")
    get_or_create_role(db, "Intern", permissions=["intern:access", "read:self"])
    student_role = get_or_create_role(db, "Student", permissions=["student:access", "read:self"])
    perms = list(student_role.get("permissions") or [])
    if "student:access" not in perms:
        perms.append("student:access")
        db["roles"].update_one({"id": student_role["id"]}, {"$set": {"permissions": perms}})
        print("Updated Student role permissions.")
    print("Migration complete!")


if __name__ == "__main__":
    migrate()
