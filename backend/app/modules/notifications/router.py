from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID
from app.db.database import get_db
from app.modules.auth.models import User
from app.api.dependencies import get_current_user, require_roles
from app.modules.notifications import schemas, services
from app.modules.notifications.models import Notification
from app.core.email import send_real_time_email, is_smtp_configured

router = APIRouter()

@router.get("/", response_model=schemas.NotificationList)
def get_notifications(
    db: Session = Depends(get_db),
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
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    notif = services.mark_as_read(db, notif_id, current_user.id)
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Marked as read"}

@router.put("/read-all")
def mark_all_read(
    db: Session = Depends(get_db),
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
    db: Session = Depends(get_db),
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
        notified = 0
        for r in recipients:
            uid_str = r.get("user_id")
            if uid_str:
                try:
                    uid = UUID(str(uid_str))
                    db.add(Notification(
                        user_id=uid,
                        title=subject,
                        message=message,
                        type="email",
                        is_read=False,
                    ))
                    notified += 1
                except ValueError:
                    pass
            else:
                email = (r.get("email") or "").strip()
                if email:
                    u = db.query(User).filter(User.email == email).first()
                    if u:
                        db.add(Notification(
                            user_id=u.id,
                            title=subject,
                            message=message,
                            type="email",
                            is_read=False,
                        ))
                        notified += 1
        if notified > 0:
            db.commit()

    return result
