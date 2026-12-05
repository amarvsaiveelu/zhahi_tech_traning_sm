from typing import Optional
from sqlalchemy.orm import Session
from app.modules.notifications.models import Notification
from app.modules.notifications.schemas import NotificationCreate
from uuid import UUID

def create_notification(db: Session, notif_in: NotificationCreate) -> Notification:
    notif = Notification(
        user_id=notif_in.user_id,
        title=notif_in.title,
        message=notif_in.message,
        type=notif_in.type,
        related_id=notif_in.related_id,
    )
    db.add(notif)
    db.commit()
    db.refresh(notif)
    return notif

def get_user_notifications(db: Session, user_id: UUID, limit: int = 20) -> list[Notification]:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
        .all()
    )

def get_unread_count(db: Session, user_id: UUID) -> int:
    return (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .count()
    )

def mark_as_read(db: Session, notif_id: UUID, user_id: UUID) -> Optional[Notification]:
    notif = db.query(Notification).filter(
        Notification.id == notif_id,
        Notification.user_id == user_id
    ).first()
    if not notif:
        return None
    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif

def mark_all_read(db: Session, user_id: UUID) -> int:
    count = (
        db.query(Notification)
        .filter(Notification.user_id == user_id, Notification.is_read == False)
        .update({Notification.is_read: True})
    )
    db.commit()
    return count

def notify_admins(
    db: Session,
    title: str,
    message: str,
    notif_type: str = "general",
    related_id: Optional[str] = None
) -> int:
    """
    Reliably dispatches a notification to all active SuperAdmins, Admins, and authorized staff.
    """
    from app.modules.auth.models import User, Role
    try:
        admin_roles = db.query(Role).filter(Role.name.in_(["SuperAdmin", "Admin"])).all()
        admin_role_ids = [r.id for r in admin_roles]
        
        # Query active admins or users with wildcard permissions
        admins = db.query(User).filter(User.is_active == True).all()
        target_admins = [
            u for u in admins 
            if (u.role_id in admin_role_ids) or (u.role and ("*" in (u.role.permissions or [])))
        ]
        
        count = 0
        for admin in target_admins:
            notif = Notification(
                user_id=admin.id,
                title=title,
                message=message,
                type=notif_type,
                related_id=related_id,
                is_read=False,
            )
            db.add(notif)
            count += 1
            
        if count > 0:
            db.commit()
        return count
    except Exception as e:
        print(f"Error in notify_admins: {e}")
        return 0


def notify_staff_and_management(
    db: Session,
    title: str,
    message: str,
    notif_type: str = "resource_request",
    related_id: Optional[str] = None
) -> int:
    """
    Dispatches notifications to Admin, HR, and Staff members.
    """
    from app.modules.auth.models import User, Role
    try:
        roles = db.query(Role).filter(Role.name.in_(["SuperAdmin", "Admin", "HR", "Staff"])).all()
        role_ids = [r.id for r in roles]

        users = db.query(User).filter(User.is_active == True).all()
        targets = [
            u for u in users
            if (u.role_id in role_ids) or (u.role and ("*" in (u.role.permissions or [])))
        ]

        count = 0
        for user in targets:
            notif = Notification(
                user_id=user.id,
                title=title,
                message=message,
                type=notif_type,
                related_id=related_id,
                is_read=False,
            )
            db.add(notif)
            count += 1

        if count > 0:
            db.commit()
        return count
    except Exception as e:
        print(f"Error in notify_staff_and_management: {e}")
        return 0


