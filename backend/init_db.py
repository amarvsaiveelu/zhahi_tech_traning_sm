from app.db.database import db, new_id
from app.modules.auth.services import get_or_create_role
from app.core.security import get_password_hash
from app.core.config import settings


def init_db():
    print("Initializing MongoDB indexes and default roles/admin...")
    db["users"].create_index("id", unique=True)
    db["users"].create_index("email", unique=True)
    db["roles"].create_index("name", unique=True)

    admin_role = get_or_create_role(db, "SuperAdmin", permissions=["*"])
    get_or_create_role(
        db,
        "Staff",
        permissions=["manage:students", "manage:batches", "mark:attendance", "read:courses"],
    )
    get_or_create_role(db, "Student", permissions=["read:self"])
    get_or_create_role(db, "Intern", permissions=["intern:access", "read:self"])
    get_or_create_role(db, "HR", permissions=["manage:placements", "manage:staff"])

    admin_user = db["users"].find_one({"email": "admin@zhahitech.com"})
    if not admin_user:
        print("Creating admin user...")
        db["users"].insert_one({
            "id": new_id(),
            "email": "admin@zhahitech.com",
            "hashed_password": get_password_hash(settings.ADMIN_BOOTSTRAP_PASSWORD),
            "first_name": "Super",
            "last_name": "Admin",
            "role_id": admin_role["id"],
            "is_active": True,
        })
        print("Admin user created: admin@zhahitech.com")
    else:
        print("Admin user already exists. Resetting admin password...")
        db["users"].update_one(
            {"id": admin_user["id"]},
            {"$set": {"hashed_password": get_password_hash("admin123")}},
        )
        print("Admin password reset to: admin123")

    print("Database initialization complete!")


if __name__ == "__main__":
    print("Initializing MongoDB database (zhahisms)...")
    init_db()
