import os
import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pymongo.database import Database

from app.db.database import clean_doc, clean_docs, get_db, new_id
from app.core.compression import VIDEO_EXTS, store_compressed_upload
from app.api.dependencies import get_current_user
from app.modules.auth.models import User
from app.modules.recordings import schemas

router = APIRouter()


def _is_staff_or_hr_or_admin(user: User) -> bool:
    role_name = user.role.name if user.role else ""
    return role_name in ["SuperAdmin", "Admin", "HR", "Staff", "Trainer"]


def _notify_users(db: Database, user_ids: List[str], title: str, message: str, notif_type: str = "video_subscription"):
    try:
        docs = [
            {
                "id": new_id(),
                "user_id": str(uid),
                "title": title,
                "message": message,
                "type": notif_type,
                "related_id": None,
                "is_read": False,
                "created_at": datetime.utcnow(),
            }
            for uid in user_ids
        ]
        if docs:
            db["notifications"].insert_many(docs)
    except Exception as e:
        print(f"[Recordings] Warning: could not dispatch notification: {e}")


def _notify_admins_and_hr(db: Database, title: str, message: str):
    try:
        roles = clean_docs(list(db["roles"].find({"name": {"$in": ["SuperAdmin", "Admin", "HR"]}})))
        role_ids = {r["id"] for r in roles}
        targets = [str(u["id"]) for u in db["users"].find({"role_id": {"$in": list(role_ids)}})] if role_ids else []
        _notify_users(db, targets, title, message)
    except Exception as e:
        print(f"[Recordings] Warning finding admin/hr users: {e}")


@router.post("/upload-video")
async def upload_recording_video(
    file: UploadFile = File(...),
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR, Staff, and Admin can upload course recordings.")

    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in VIDEO_EXTS and not (file.content_type and file.content_type.startswith("video/")):
        raise HTTPException(status_code=400, detail=f"Unsupported video format '{ext}'.")

    content = await file.read()
    max_bytes = 250 * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail="Video file size exceeds 250 MB limit.")

    uploads_dir = os.path.join(
        os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))),
        "uploads",
        "recordings",
    )
    saved = store_compressed_upload(
        db=db,
        content=content,
        original_filename=file.filename or "recording.mp4",
        target_dir=uploads_dir,
        filename_prefix="recording",
        url_prefix="http://localhost:8000/uploads/recordings",
        content_type=file.content_type,
        category="course_recording",
        uploaded_by_id=str(current_user.id),
    )

    return {
        "video_url": saved["file_url"],
        "filename": saved["filename"],
        "original_size": saved["original_size"],
        "compressed_size": saved["compressed_size"],
        "saved_percent": saved["saved_percent"],
        "compression_method": saved["compression_method"],
        "message": "Video auto-compressed and uploaded successfully",
    }


@router.get("/courses")
def get_recording_courses(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    courses = clean_docs(list(db["courses"].find({"is_active": True})))
    distinct_names = [n for n in db["course_recordings"].distinct("course_name") if n]
    existing_course_names = [c["name"] for c in courses]
    combined = list(dict.fromkeys(existing_course_names + distinct_names))
    return [{"id": i, "name": name} for i, name in enumerate(combined, 1)]


@router.get("/", response_model=List[schemas.RecordingOut])
def list_recordings(
    course_name: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query: dict = {"is_active": True}
    if course_name and course_name != "ALL":
        query["course_name"] = course_name

    recordings = clean_docs(list(
        db["course_recordings"].find(query).sort([("session_number", 1), ("created_at", -1)])
    ))

    is_privileged = _is_staff_or_hr_or_admin(current_user)
    is_unlocked = is_privileged

    if not is_privileged:
        student = db["students"].find_one({"user_id": str(current_user.id)})
        if student:
            approved_sub = db["video_subscription_requests"].find_one({
                "student_id": str(student["id"]),
                "status": "APPROVED",
            })
            if approved_sub:
                is_unlocked = True

    return [
        schemas.RecordingOut(
            id=r["id"],
            course_id=r.get("course_id"),
            course_name=r["course_name"],
            session_number=r.get("session_number", 1),
            title=r["title"],
            description=r.get("description"),
            video_url=r["video_url"] if is_unlocked else None,
            duration=r.get("duration", "45 Mins"),
            thumbnail_url=r.get("thumbnail_url"),
            is_locked=not is_unlocked,
            created_at=r["created_at"],
        )
        for r in recordings
    ]


@router.post("/", response_model=schemas.RecordingOut)
def create_recording(
    payload: schemas.RecordingCreate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only HR, Staff, and Admin can add course recordings.")

    doc = {
        "id": new_id(),
        "course_id": payload.course_id,
        "course_name": payload.course_name,
        "session_number": payload.session_number or 1,
        "title": payload.title,
        "description": payload.description,
        "video_url": payload.video_url,
        "duration": payload.duration or "45 Mins",
        "thumbnail_url": payload.thumbnail_url,
        "uploaded_by_id": str(current_user.id),
        "is_active": True,
        "created_at": datetime.utcnow(),
    }
    db["course_recordings"].insert_one(doc)
    return schemas.RecordingOut(
        id=doc["id"],
        course_id=doc["course_id"],
        course_name=doc["course_name"],
        session_number=doc["session_number"],
        title=doc["title"],
        description=doc["description"],
        video_url=doc["video_url"],
        duration=doc["duration"],
        thumbnail_url=doc["thumbnail_url"],
        is_locked=False,
        created_at=doc["created_at"],
    )


@router.put("/{recording_id}", response_model=schemas.RecordingOut)
def update_recording(
    recording_id: uuid.UUID,
    payload: schemas.RecordingUpdate,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    rid = str(recording_id)
    rec = clean_doc(db["course_recordings"].find_one({"id": rid}))
    if not rec:
        raise HTTPException(status_code=404, detail="Recording not found")

    updates = payload.model_dump(exclude_unset=True)
    if updates:
        db["course_recordings"].update_one({"id": rid}, {"$set": updates})
    rec = clean_doc(db["course_recordings"].find_one({"id": rid}))
    return schemas.RecordingOut(
        id=rec["id"],
        course_id=rec.get("course_id"),
        course_name=rec["course_name"],
        session_number=rec.get("session_number", 1),
        title=rec["title"],
        description=rec.get("description"),
        video_url=rec["video_url"],
        duration=rec.get("duration", "45 Mins"),
        thumbnail_url=rec.get("thumbnail_url"),
        is_locked=False,
        created_at=rec["created_at"],
    )


@router.delete("/{recording_id}")
def delete_recording(
    recording_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    res = db["course_recordings"].delete_one({"id": str(recording_id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recording not found")
    return {"message": "Recording deleted successfully"}


@router.get("/subscription-status")
def get_subscription_status(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = clean_doc(db["students"].find_one({"user_id": str(current_user.id)}))
    if not student:
        if _is_staff_or_hr_or_admin(current_user):
            return {"status": "APPROVED", "is_unlocked": True, "amount": 500.0, "request": None}
        raise HTTPException(status_code=404, detail="Student profile not found")

    sub = clean_doc(db["video_subscription_requests"].find_one(
        {"student_id": str(student["id"])},
        sort=[("created_at", -1)],
    ))

    if not sub:
        return {"status": "LOCKED", "is_unlocked": False, "amount": 500.0, "request": None}

    return {
        "status": sub.status,
        "is_unlocked": sub.status == "APPROVED",
        "amount": sub.amount,
        "request": schemas.SubscriptionRequestOut.model_validate(sub),
    }


@router.post("/request-access")
def student_request_access(
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = clean_doc(db["students"].find_one({"user_id": str(current_user.id)}))
    if not student:
        raise HTTPException(status_code=400, detail="Only registered students can request recorded video subscriptions.")

    sid = str(student["id"])
    existing = clean_doc(db["video_subscription_requests"].find_one(
        {"student_id": sid},
        sort=[("created_at", -1)],
    ))

    if existing and existing.status == "APPROVED":
        return {"message": "You already have an active subscription!", "status": "APPROVED"}

    if existing and existing.status in ["REQUESTED", "QR_SENT", "PAYMENT_SUBMITTED"]:
        return {
            "message": f"Your subscription request is already in status: {existing.status}",
            "status": existing.status,
            "request": schemas.SubscriptionRequestOut.model_validate(existing),
        }

    now = datetime.utcnow()
    sub_doc = {
        "id": new_id(),
        "student_id": sid,
        "user_id": str(current_user.id),
        "student_name": student["name"],
        "student_email": student["email"],
        "course_name": student.get("course_name"),
        "amount": 500.0,
        "status": "REQUESTED",
        "qr_code_url": None,
        "qr_notes": None,
        "payment_utr": None,
        "payment_screenshot": None,
        "payment_submitted_at": None,
        "admin_notes": None,
        "approved_by": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    db["video_subscription_requests"].insert_one(sub_doc)

    _notify_admins_and_hr(
        db,
        title="🎥 New Video Subscription Request (₹500)",
        message=f"Student {student['name']} ({student['email']} • {student.get('course_name')}) has requested access to Course Recordings. Please send the ₹500 Payment QR.",
    )

    return {
        "message": "Access requested successfully! Admin & HR have been notified to send you the ₹500 payment QR.",
        "status": "REQUESTED",
        "request": schemas.SubscriptionRequestOut.model_validate(clean_doc(sub_doc)),
    }


@router.get("/requests", response_model=List[schemas.SubscriptionRequestOut])
def list_subscription_requests(
    status_filter: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    query: dict = {}
    if status_filter and status_filter != "ALL":
        query["status"] = status_filter
    return clean_docs(list(db["video_subscription_requests"].find(query).sort("updated_at", -1)))


@router.post("/requests/{request_id}/send-qr")
def hr_send_payment_qr(
    request_id: uuid.UUID,
    payload: schemas.SendQRPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    rid = str(request_id)
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    db["video_subscription_requests"].update_one(
        {"id": rid},
        {"$set": {
            "status": "QR_SENT",
            "qr_code_url": payload.qr_code_url,
            "qr_notes": payload.qr_notes or "Scan QR to pay ₹500 via Google Pay / PhonePe / UPI and submit UTR ref.",
            "updated_at": datetime.utcnow(),
        }},
    )
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))

    if sub.get("user_id"):
        _notify_users(
            db,
            [str(sub["user_id"])],
            title="💳 Payment QR Sent: Course Recordings (₹500)",
            message="HR has dispatched your ₹500 Payment QR code. Please scan to pay, then submit your transaction UTR & screenshot to unlock recordings.",
        )

    return {
        "message": "Payment QR sent successfully to student!",
        "status": "QR_SENT",
        "request": schemas.SubscriptionRequestOut.model_validate(sub),
    }


@router.post("/submit-payment")
def student_submit_payment(
    payload: schemas.SubmitPaymentPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    student = clean_doc(db["students"].find_one({"user_id": str(current_user.id)}))
    if not student:
        raise HTTPException(status_code=400, detail="Student profile not found")

    sid = str(student["id"])
    sub = clean_doc(db["video_subscription_requests"].find_one(
        {"student_id": sid},
        sort=[("created_at", -1)],
    ))

    now = datetime.utcnow()
    if not sub:
        sub_id = new_id()
        db["video_subscription_requests"].insert_one({
            "id": sub_id,
            "student_id": sid,
            "user_id": str(current_user.id),
            "student_name": student["name"],
            "student_email": student["email"],
            "course_name": student.get("course_name") or "Course Recordings",
            "amount": 500.0,
            "status": "PAYMENT_SUBMITTED",
            "qr_code_url": None,
            "qr_notes": None,
            "payment_utr": payload.payment_utr,
            "payment_screenshot": payload.payment_screenshot,
            "payment_submitted_at": now,
            "admin_notes": None,
            "approved_by": None,
            "approved_at": None,
            "created_at": now,
            "updated_at": now,
        })
    else:
        sub_id = str(sub["id"])
        db["video_subscription_requests"].update_one(
            {"id": sub_id},
            {"$set": {
                "status": "PAYMENT_SUBMITTED",
                "payment_utr": payload.payment_utr,
                "payment_screenshot": payload.payment_screenshot,
                "payment_submitted_at": now,
                "updated_at": now,
            }},
        )

    sub = clean_doc(db["video_subscription_requests"].find_one({"id": sub_id}))

    _notify_admins_and_hr(
        db,
        title="💰 ₹500 Payment Submitted for Recordings",
        message=f"Student {student['name']} ({student['email']}) submitted ₹500 payment proof (UTR: {payload.payment_utr}). Please verify and approve access.",
    )

    return {
        "message": "Payment proof submitted successfully! Admin & HR will verify and approve your access.",
        "status": "PAYMENT_SUBMITTED",
        "request": schemas.SubscriptionRequestOut.model_validate(sub),
    }


@router.post("/requests/{request_id}/approve")
def hr_approve_subscription(
    request_id: uuid.UUID,
    payload: schemas.ApproveRejectPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    rid = str(request_id)
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    now = datetime.utcnow()
    db["video_subscription_requests"].update_one(
        {"id": rid},
        {"$set": {
            "status": "APPROVED",
            "admin_notes": payload.admin_notes or "Payment verified. Full video recording access granted.",
            "approved_by": current_user.email,
            "approved_at": now,
            "updated_at": now,
        }},
    )
    db["students"].update_one({"id": str(sub["student_id"])}, {"$set": {"resource_access_status": "APPROVED"}})
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))

    if sub.get("user_id"):
        _notify_users(
            db,
            [str(sub["user_id"])],
            title="🎉 Course Recordings Unlocked!",
            message="Your ₹500 subscription payment has been verified and approved by HR. You now have full lifetime access to all recorded sessions!",
        )

    return {
        "message": "Subscription approved! Recorded classes are now unlocked for this student.",
        "status": "APPROVED",
        "request": schemas.SubscriptionRequestOut.model_validate(sub),
    }


@router.post("/requests/{request_id}/reject")
def hr_reject_subscription(
    request_id: uuid.UUID,
    payload: schemas.RejectPayload,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not _is_staff_or_hr_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Unauthorized")

    rid = str(request_id)
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))
    if not sub:
        raise HTTPException(status_code=404, detail="Request not found")

    db["video_subscription_requests"].update_one(
        {"id": rid},
        {"$set": {
            "status": "REJECTED",
            "admin_notes": payload.reason,
            "updated_at": datetime.utcnow(),
        }},
    )
    sub = clean_doc(db["video_subscription_requests"].find_one({"id": rid}))

    if sub.get("user_id"):
        _notify_users(
            db,
            [str(sub["user_id"])],
            title="⚠️ Video Subscription Payment Rejected",
            message=f"Your ₹500 payment verification was not approved. Reason: {payload.reason}. Please resubmit or contact HR.",
        )

    return {
        "message": "Subscription rejected.",
        "status": "REJECTED",
        "request": schemas.SubscriptionRequestOut.model_validate(sub),
    }
