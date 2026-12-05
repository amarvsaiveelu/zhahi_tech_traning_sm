import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.db.database import get_db
from app.api.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.students.models import Student
from app.modules.courses.models import Course
from app.modules.notifications.models import Notification
from app.modules.recordings import models, schemas

router = APIRouter()

def _is_staff_or_hr_or_admin(user: User) -> bool:
    role_name = user.role.name if user.role else ""
    return role_name in ["SuperAdmin", "Admin", "HR", "Staff", "Trainer"]

def _notify_users(db: Session, target_users: List[User], title: str, message: str, notif_type: str = "video_subscription"):
    try:
        for u in target_users:
            n = Notification(
                user_id=u.id,
                title=title,
                message=message,
                type=notif_type
            )
            db.add(n)
        db.commit()
    except Exception as e:
        db.rollback()
        print(f"[Recordings] Warning: could not dispatch notification: {e}")

def _notify_admins_and_hr(db: Session, title: str, message: str):
    try:
        targets = [u for u in db.query(User).all() if u.role and u.role.name in ["SuperAdmin", "Admin", "HR"]]
        _notify_users(db, targets, title, message)
    except Exception as e:
        print(f"[Recordings] Warning finding admin/hr users: {e}")


# ─────────────────────────────────────────────────────────────
# 1. COURSE RECORDINGS (CRUD)
# ─────────────────────────────────────────────────────────────

@router.get("/courses")
def get_recording_courses(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all available courses for recordings filter"""
    courses = db.query(Course).filter(Course.is_active == True).all()
    # Also get distinct course_names from recordings
    distinct_names = [r[0] for r in db.query(models.CourseRecording.course_name).distinct().all() if r[0]]
    existing_course_names = [c.name for c in courses]
    combined = list(dict.fromkeys(existing_course_names + distinct_names))
    return [{"id": i, "name": name} for i, name in enumerate(combined, 1)]


@router.get("/", response_model=List[schemas.RecordingOut])
def list_recordings(
    course_name: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    List recordings course-wise.
    If student has NOT unlocked subscription, video_url is locked and hidden.
    """
    query = db.query(models.CourseRecording).filter(models.CourseRecording.is_active == True)
    if course_name and course_name != "ALL":
        query = query.filter(models.CourseRecording.course_name == course_name)
    
    recordings = query.order_by(models.CourseRecording.session_number.asc(), models.CourseRecording.created_at.desc()).all()

    # Determine lock status for current user
    is_privileged = _is_staff_or_hr_or_admin(current_user)
    is_unlocked = False

    if is_privileged:
        is_unlocked = True
    else:
        # Check student subscription approval
        student = db.query(Student).filter(Student.user_id == current_user.id).first()
        if student:
            approved_sub = db.query(models.VideoSubscriptionRequest).filter(
                models.VideoSubscriptionRequest.student_id == student.id,
                models.VideoSubscriptionRequest.status == "APPROVED"
            ).first()
            if approved_sub:
                is_unlocked = True

    results = []
    for r in recordings:
        results.append(schemas.RecordingOut(
            id=r.id,
            course_id=r.course_id,
            course_name=r.course_name,
            session_number=r.session_number,
            title=r.title,
            description=r.description,
            video_url=r.video_url if is_unlocked else None,
            duration=r.duration,
            thumbnail_url=r.thumbnail_url,
            is_locked=not is_unlocked,
            created_at=r.created_at
        ))
    return results


@router.post("/", response_model=schemas.RecordingOut)
def create_recording(
    payload: schemas.RecordingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR, Staff, and Admin can add course recordings.")
    
    rec = models.CourseRecording(
        course_id=payload.course_id,
        course_name=payload.course_name,
        session_number=payload.session_number or 1,
        title=payload.title,
        description=payload.description,
        video_url=payload.video_url,
        duration=payload.duration or "45 Mins",
        thumbnail_url=payload.thumbnail_url,
        uploaded_by_id=current_user.id
    )
    db.add(rec)
    db.commit()
    db.refresh(rec)
    return schemas.RecordingOut(
        id=rec.id,
        course_id=rec.course_id,
        course_name=rec.course_name,
        session_number=rec.session_number,
        title=rec.title,
        description=rec.description,
        video_url=rec.video_url,
        duration=rec.duration,
        thumbnail_url=rec.thumbnail_url,
        is_locked=False,
        created_at=rec.created_at
    )


@router.put("/{recording_id}", response_model=schemas.RecordingOut)
def update_recording(
    recording_id: uuid.UUID,
    payload: schemas.RecordingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    rec = db.query(models.CourseRecording).filter(models.CourseRecording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")

    if payload.course_id is not None: rec.course_id = payload.course_id
    if payload.course_name is not None: rec.course_name = payload.course_name
    if payload.session_number is not None: rec.session_number = payload.session_number
    if payload.title is not None: rec.title = payload.title
    if payload.description is not None: rec.description = payload.description
    if payload.video_url is not None: rec.video_url = payload.video_url
    if payload.duration is not None: rec.duration = payload.duration
    if payload.thumbnail_url is not None: rec.thumbnail_url = payload.thumbnail_url
    if payload.is_active is not None: rec.is_active = payload.is_active

    db.commit()
    db.refresh(rec)
    return schemas.RecordingOut(
        id=rec.id,
        course_id=rec.course_id,
        course_name=rec.course_name,
        session_number=rec.session_number,
        title=rec.title,
        description=rec.description,
        video_url=rec.video_url,
        duration=rec.duration,
        thumbnail_url=rec.thumbnail_url,
        is_locked=False,
        created_at=rec.created_at
    )


@router.delete("/{recording_id}")
def delete_recording(
    recording_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    rec = db.query(models.CourseRecording).filter(models.CourseRecording.id == recording_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")
    
    db.delete(rec)
    db.commit()
    return {"message": "Recording deleted successfully"}


# ─────────────────────────────────────────────────────────────
# 2. SUBSCRIPTION & PAYMENT APPROVAL WORKFLOW
# ─────────────────────────────────────────────────────────────

@router.get("/subscription-status")
def get_subscription_status(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get the current student's video subscription request status"""
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        # If admin/staff/hr testing, return unlocked
        if _is_staff_or_hr_or_admin(current_user):
            return {
                "status": "APPROVED",
                "is_unlocked": True,
                "amount": 500.0,
                "request": None
            }
        raise HTTPException(status_code=404, detail="Student profile not found")

    sub = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.student_id == student.id
    ).order_by(desc(models.VideoSubscriptionRequest.created_at)).first()

    if not sub:
        return {
            "status": "LOCKED",
            "is_unlocked": False,
            "amount": 500.0,
            "request": None
        }

    return {
        "status": sub.status,
        "is_unlocked": sub.status == "APPROVED",
        "amount": sub.amount,
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }


@router.post("/request-access")
def student_request_access(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Step 1: Student clicks video / unlocks -> message & notification sent to Admin and HR.
    """
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=400, detail="Only registered students can request recorded video subscriptions.")

    # Check existing active or pending request
    existing = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.student_id == student.id
    ).order_by(desc(models.VideoSubscriptionRequest.created_at)).first()

    if existing and existing.status == "APPROVED":
        return {"message": "You already have an active subscription!", "status": "APPROVED"}

    if existing and existing.status in ["REQUESTED", "QR_SENT", "PAYMENT_SUBMITTED"]:
        return {
            "message": f"Your subscription request is already in status: {existing.status}",
            "status": existing.status,
            "request": schemas.SubscriptionRequestOut.from_orm(existing)
        }

    # Create new subscription request
    sub = models.VideoSubscriptionRequest(
        student_id=student.id,
        user_id=current_user.id,
        student_name=student.name,
        student_email=student.email,
        course_name=student.course_name,
        amount=500.0,
        status="REQUESTED"
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    # Notify Admin and HR
    _notify_admins_and_hr(
        db,
        title="🎥 New Video Subscription Request (₹500)",
        message=f"Student {student.name} ({student.email} • {student.course_name}) has requested access to Course Recordings. Please send the ₹500 Payment QR."
    )

    return {
        "message": "Access requested successfully! Admin & HR have been notified to send you the ₹500 payment QR.",
        "status": "REQUESTED",
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }


@router.get("/requests", response_model=List[schemas.SubscriptionRequestOut])
def list_subscription_requests(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Admin & HR: View all video subscription requests"""
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    query = db.query(models.VideoSubscriptionRequest)
    if status_filter and status_filter != "ALL":
        query = query.filter(models.VideoSubscriptionRequest.status == status_filter)

    return query.order_by(desc(models.VideoSubscriptionRequest.updated_at)).all()


@router.post("/requests/{request_id}/send-qr")
def hr_send_payment_qr(
    request_id: uuid.UUID,
    payload: schemas.SendQRPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Step 2: Admin or HR sends the ₹500 Payment QR to the student.
    """
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    sub = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.id == request_id
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    sub.status = "QR_SENT"
    sub.qr_code_url = payload.qr_code_url
    sub.qr_notes = payload.qr_notes or "Scan QR to pay ₹500 via Google Pay / PhonePe / UPI and submit UTR ref."
    sub.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(sub)

    # Notify student
    student_user = db.query(User).filter(User.id == sub.user_id).first()
    if student_user:
        _notify_users(
            db,
            [student_user],
            title="💳 Payment QR Sent: Course Recordings (₹500)",
            message="HR has dispatched your ₹500 Payment QR code. Please scan to pay, then submit your transaction UTR & screenshot to unlock recordings."
        )

    return {
        "message": "Payment QR sent successfully to student!",
        "status": "QR_SENT",
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }


@router.post("/submit-payment")
def student_submit_payment(
    payload: schemas.SubmitPaymentPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Step 3: Student pays ₹500 and submits UTR reference + screenshot.
    """
    student = db.query(Student).filter(Student.user_id == current_user.id).first()
    if not student:
        raise HTTPException(status_code=400, detail="Student profile not found")

    sub = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.student_id == student.id
    ).order_by(desc(models.VideoSubscriptionRequest.created_at)).first()

    if not sub:
        sub = models.VideoSubscriptionRequest(
            student_id=student.id,
            user_id=current_user.id,
            student_name=student.name,
            student_email=student.email,
            course_name=student.course_name or "Course Recordings",
            amount=500.0,
            status="PAYMENT_SUBMITTED"
        )
        db.add(sub)
    else:
        sub.status = "PAYMENT_SUBMITTED"
    sub.payment_utr = payload.payment_utr
    sub.payment_screenshot = payload.payment_screenshot
    sub.payment_submitted_at = datetime.utcnow()
    sub.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(sub)

    # Notify Admin & HR
    _notify_admins_and_hr(
        db,
        title="💰 ₹500 Payment Submitted for Recordings",
        message=f"Student {student.name} ({student.email}) submitted ₹500 payment proof (UTR: {payload.payment_utr}). Please verify and approve access."
    )

    return {
        "message": "Payment proof submitted successfully! Admin & HR will verify and approve your access.",
        "status": "PAYMENT_SUBMITTED",
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }


@router.post("/requests/{request_id}/approve")
def hr_approve_subscription(
    request_id: uuid.UUID,
    payload: schemas.ApproveRejectPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Step 4: Admin or HR verifies payment and APPROVES subscription.
    Videos unlock immediately for the student!
    """
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    sub = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.id == request_id
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    sub.status = "APPROVED"
    sub.admin_notes = payload.admin_notes or "Payment verified. Full video recording access granted."
    sub.approved_by = current_user.email
    sub.approved_at = datetime.utcnow()
    sub.updated_at = datetime.utcnow()

    # Also unlock student's resource_access_status if not already
    student = db.query(Student).filter(Student.id == sub.student_id).first()
    if student:
        student.resource_access_status = "APPROVED"

    db.commit()
    db.refresh(sub)

    # Notify student
    student_user = db.query(User).filter(User.id == sub.user_id).first()
    if student_user:
        _notify_users(
            db,
            [student_user],
            title="🎉 Course Recordings Unlocked!",
            message="Your ₹500 subscription payment has been verified and approved by HR. You now have full lifetime access to all recorded sessions!"
        )

    return {
        "message": "Subscription approved! Recorded classes are now unlocked for this student.",
        "status": "APPROVED",
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }


@router.post("/requests/{request_id}/reject")
def hr_reject_subscription(
    request_id: uuid.UUID,
    payload: schemas.RejectPayload,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Admin or HR rejects with remarks (e.g. invalid UTR).
    """
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    sub = db.query(models.VideoSubscriptionRequest).filter(
        models.VideoSubscriptionRequest.id == request_id
    ).first()
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    sub.status = "REJECTED"
    sub.admin_notes = payload.reason
    sub.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(sub)

    # Notify student
    student_user = db.query(User).filter(User.id == sub.user_id).first()
    if student_user:
        _notify_users(
            db,
            [student_user],
            title="⚠️ Video Subscription Payment Rejected",
            message=f"Your ₹500 payment verification was not approved. Reason: {payload.reason}. Please resubmit or contact HR."
        )

    return {
        "message": "Subscription rejected.",
        "status": "REJECTED",
        "request": schemas.SubscriptionRequestOut.from_orm(sub)
    }
