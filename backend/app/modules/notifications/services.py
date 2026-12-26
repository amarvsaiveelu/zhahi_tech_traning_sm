from datetime import datetime
from typing import Optional
from uuid import UUID
from pymongo.database import Database
from app.db.database import clean_doc, clean_docs, new_id
from app.modules.notifications.models import Notification
from app.modules.notifications.schemas import NotificationCreate


def create_notification(db: Database, notif_in: NotificationCreate) -> Notification:
    doc = {
        "id": new_id(),
        "user_id": str(notif_in.user_id),
        "title": notif_in.title,
        "message": notif_in.message,
        "type": notif_in.type or "info",
        "related_id": notif_in.related_id,
        "is_read": False,
        "created_at": datetime.utcnow(),
    }
    db["notifications"].insert_one(doc)
    return clean_doc(doc)


def get_user_notifications(db: Database, user_id: UUID, limit: int = 20) -> list[Notification]:
    return clean_docs(list(
        db["notifications"].find({"user_id": str(user_id)}).sort("created_at", -1).limit(limit)
    ))


def get_unread_count(db: Database, user_id: UUID) -> int:
    return db["notifications"].count_documents({"user_id": str(user_id), "is_read": False})


def mark_as_read(db: Database, notif_id: UUID, user_id: UUID) -> Optional[Notification]:
    nid = str(notif_id)
    uid = str(user_id)
    res = db["notifications"].update_one({"id": nid, "user_id": uid}, {"$set": {"is_read": True}})
    if res.matched_count == 0:
        return None
    return clean_doc(db["notifications"].find_one({"id": nid}))


def mark_all_read(db: Database, user_id: UUID) -> int:
    res = db["notifications"].update_many(
        {"user_id": str(user_id), "is_read": False},
        {"$set": {"is_read": True}},
    )
    return res.modified_count


def notify_admins(
    db: Database,
    title: str,
    message: str,
    notif_type: str = "general",
    related_id: Optional[str] = None,
) -> int:
    try:
        roles = clean_docs(list(db["roles"].find()))
        admin_role_ids = {
            r["id"] for r in roles
            if r["name"] in ("SuperAdmin", "Admin") or "*" in (r.get("permissions") or [])
        }
        admins = list(db["users"].find({"is_active": True}))
        target_admins = [u for u in admins if u.get("role_id") in admin_role_ids]

        docs = [
            {
                "id": new_id(),
                "user_id": str(admin["id"]),
                "title": title,
                "message": message,
                "type": notif_type,
                "related_id": related_id,
                "is_read": False,
                "created_at": datetime.utcnow(),
            }
            for admin in target_admins
        ]
        if docs:
            db["notifications"].insert_many(docs)
        return len(docs)
    except Exception as e:
        print(f"Error in notify_admins: {e}")
        return 0


def notify_staff_and_management(
    db: Database,
    title: str,
    message: str,
    notif_type: str = "resource_request",
    related_id: Optional[str] = None,
) -> int:
    try:
        roles = clean_docs(list(db["roles"].find()))
        role_ids = {
            r["id"] for r in roles
            if r["name"] in ("SuperAdmin", "Admin", "HR", "Staff") or "*" in (r.get("permissions") or [])
        }
        users = list(db["users"].find({"is_active": True}))
        targets = [u for u in users if u.get("role_id") in role_ids]

        docs = [
            {
                "id": new_id(),
                "user_id": str(user["id"]),
                "title": title,
                "message": message,
                "type": notif_type,
                "related_id": related_id,
                "is_read": False,
                "created_at": datetime.utcnow(),
            }
            for user in targets
        ]
        if docs:
            db["notifications"].insert_many(docs)
        return len(docs)
    except Exception as e:
        print(f"Error in notify_staff_and_management: {e}")
        return 0
