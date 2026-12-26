from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database
from uuid import UUID
from app.db.database import get_db, new_id
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_roles
from app.modules.notifications import schemas, services
from app.core.email import send_real_time_email, is_smtp_configured

router = APIRouter()


@router.get("/", response_model=schemas.NotificationList)
def get_notifications(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notifs = services.get_user_notifications(db, current_user.id)
    unread = services.get_unread_count(db, current_user.id)
    return schemas.NotificationList(
        notifications=[schemas.NotificationResponse.model_validate(n) for n in notifs],
        unread_count=unread,
    )


@router.put("/{notif_id}/read")
def mark_read(
    notif_id: UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notif = services.mark_as_read(db, notif_id, current_user.id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Marked as read"}


@router.put("/read-all")
def mark_all_read(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    count = services.mark_all_read(db, current_user.id)
    return {"message": f"{count} notifications marked as read"}


@router.get("/email-status")
def email_status(
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    return {"configured": is_smtp_configured()}


@router.post("/send-email")
def send_email_to_recipients(
    body: dict,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "Staff", "HR"])),
):
    recipients = body.get("recipients") or []
    subject = (body.get("subject") or "").strip()
    message = (body.get("message") or "").strip()
    also_notify = body.get("also_notify", True)

    if not recipients:
        raise HTTPException(status_code=400, detail="Please select at least one recipient")
    if not subject or not message:
        raise HTTPException(status_code=400, detail="Subject and message are required")

    result = send_real_time_email(recipients=recipients, subject=subject, body=message)

    if also_notify:
        docs = []
        for r in recipients:
            uid_str = r.get("user_id")
            if uid_str:
                try:
                    uid = str(UUID(str(uid_str)))
                    docs.append({
                        "id": new_id(),
                        "user_id": uid,
                        "title": subject,
                        "message": message,
                        "type": "email",
                        "related_id": None,
                        "is_read": False,
                        "created_at": datetime.utcnow(),
                    })
                except ValueError:
                    pass
            else:
                email = (r.get("email") or "").strip()
                if email:
                    u = db["users"].find_one({"email": email})
                    if u:
                        docs.append({
                            "id": new_id(),
                            "user_id": str(u["id"]),
                            "title": subject,
                            "message": message,
                            "type": "email",
                            "related_id": None,
                            "is_read": False,
                            "created_at": datetime.utcnow(),
                        })
        if docs:
            db["notifications"].insert_many(docs)

    return result
