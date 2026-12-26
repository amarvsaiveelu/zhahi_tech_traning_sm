import os
import re
import time
import uuid
from datetime import datetime, timedelta
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pymongo.database import Database

from app.db.database import clean_doc, clean_docs, get_db, new_id, to_mongo
from app.core import security
from app.core.compression import VIDEO_EXTS, store_compressed_upload
from app.core.email import send_real_time_email
from app.api.dependencies import get_current_user, require_roles
from app.modules.auth.models import User
from app.modules.auth.services import get_or_create_role
from app.modules.admissions import models, schemas

router = APIRouter()

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)


def _attach_email_logs(db: Database, enquiry_doc):
    if not enquiry_doc:
        return None
    logs = clean_docs(list(
        db["admission_email_logs"].find({"enquiry_id": str(enquiry_doc["id"])}).sort("sent_at", -1)
    ))
    enquiry_doc["email_logs"] = logs
    return enquiry_doc


@router.post("/upload-file")
async def upload_admission_document(
    file: UploadFile = File(...),
    db: Database = Depends(get_db),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    is_video = ext in VIDEO_EXTS or bool(file.content_type and file.content_type.startswith("video/"))
    max_bytes = (100 if is_video else 10) * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        limit_mb = 100 if is_video else 10
        raise HTTPException(status_code=400, detail=f"File size exceeds {limit_mb} MB limit.")

    saved = store_compressed_upload(
        db=db,
        content=content,
        original_filename=file.filename or "upload.jpg",
        target_dir=UPLOADS_DIR,
        filename_prefix="admission",
        url_prefix="http://localhost:8000/uploads",
        content_type=file.content_type,
        category="admission",
    )

    return {
        "file_url": saved["file_url"],
        "filename": saved["filename"],
        "original_size": saved["original_size"],
        "compressed_size": saved["compressed_size"],
        "saved_percent": saved["saved_percent"],
        "compression_method": saved["compression_method"],
        "message": "File auto-compressed and uploaded successfully",
    }


@router.post("/enquire", response_model=schemas.AdmissionEnquiryOut)
def submit_admission_enquiry(
    enquiry_in: schemas.EnquiryCreate,
    db: Database = Depends(get_db),
):
    enquiry_count = db["admission_enquiries"].count_documents({})
    enquiry_no = f"ZH-ENQ-2026-{enquiry_count + 1001}"
    token = uuid.uuid4().hex
    now = datetime.utcnow()

    enquiry_doc = {
        "id": new_id(),
        "enquiry_no": enquiry_no,
        "token": token,
        "applicant_type": enquiry_in.applicant_type.upper(),
        "course_or_program": enquiry_in.course_or_program,
        "full_name": enquiry_in.full_name,
        "email": enquiry_in.email,
        "phone": enquiry_in.phone,
        "dob": enquiry_in.dob,
        "college_or_company": enquiry_in.college_or_company,
        "degree_qualification": enquiry_in.degree_qualification,
        "department": enquiry_in.department,
        "graduation_year": enquiry_in.graduation_year,
        "experience": enquiry_in.experience,
        "address": enquiry_in.address,
        "start_date": enquiry_in.start_date,
        "end_month": enquiry_in.end_month,
        "aadhaar_card_url": enquiry_in.aadhaar_card_url,
        "student_id_proof_url": enquiry_in.student_id_proof_url,
        "passport_photo_url": enquiry_in.passport_photo_url,
        "preferred_mode": enquiry_in.preferred_mode,
        "preferred_timing": enquiry_in.preferred_timing,
        "message": enquiry_in.message,
        "status": "NEW",
        "approved_fee_amount": 0.0,
        "payment_link_or_upi": None,
        "admin_contact_phone": None,
        "admin_remarks": None,
        "approved_at": None,
        "gender": None,
        "guardian_name": None,
        "guardian_phone": None,
        "payment_method": None,
        "payment_utr_ref": None,
        "payment_screenshot_url": None,
        "submitted_documents_at": None,
        "provisioned_user_id": None,
        "provisioned_username": None,
        "provisioned_password_clear": None,
        "credentials_sent_at": None,
        "created_at": now,
        "updated_at": now,
    }
    db["admission_enquiries"].insert_one(enquiry_doc)

    ack_body = (
        f"Dear {enquiry_doc['full_name']},\n\n"
        f"Thank you for reaching out to Zhahi Tech Training!\n\n"
        f"We have received your enquiry for: {enquiry_doc['course_or_program']} ({enquiry_doc['applicant_type']}).\n"
        f"Your Enquiry Reference Number is: {enquiry_doc['enquiry_no']}.\n\n"
        f"Our admissions team will review your application and send you the official approval, "
        f"program fee details, and secure payment link shortly.\n\n"
        f"If you have immediate questions, feel free to call our admissions desk at +91 81229 75751 / +91 81228 11818.\n\n"
        f"Warm regards,\n"
        f"Admissions Office\n"
        f"Zhahi Tech Training, Bungalowmedu, Theni"
    )

    db["admission_email_logs"].insert_one({
        "id": new_id(),
        "enquiry_id": enquiry_doc["id"],
        "recipient_email": enquiry_doc["email"],
        "subject": f"Enquiry Acknowledgment – Zhahi Tech Training ({enquiry_doc['enquiry_no']})",
        "email_type": "ENQUIRY_ACK",
        "body_text": ack_body,
        "sent_at": datetime.utcnow(),
    })

    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="📨 New Admission Enquiry",
        message=f"{enquiry_doc['full_name']} submitted an enquiry for {enquiry_doc['course_or_program']} ({enquiry_doc['applicant_type']})",
        notif_type="enquiry",
        related_id=enquiry_doc["id"],
    )

    return _attach_email_logs(db, clean_doc(enquiry_doc))


@router.get("/verify-token/{token}", response_model=schemas.AdmissionEnquiryOut)
def verify_admission_token(token: str, db: Database = Depends(get_db)):
    enquiry = clean_doc(db["admission_enquiries"].find_one({"token": token}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Invalid or expired admission registration link")
    return _attach_email_logs(db, enquiry)


@router.post("/submit-registration/{token}")
def submit_completed_registration(
    token: str,
    reg_in: schemas.RegistrationSubmit,
    db: Database = Depends(get_db),
):
    enquiry = clean_doc(db["admission_enquiries"].find_one({"token": token}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Invalid admission link")

    updates = {
        "payment_method": reg_in.payment_method,
        "payment_utr_ref": reg_in.payment_utr_ref,
        "submitted_documents_at": datetime.utcnow(),
        "status": "PAYMENT_SUBMITTED",
        "updated_at": datetime.utcnow(),
    }
    if reg_in.dob is not None:
        updates["dob"] = reg_in.dob
    if reg_in.gender is not None:
        updates["gender"] = reg_in.gender
    if reg_in.address is not None:
        updates["address"] = reg_in.address
    if reg_in.guardian_name is not None:
        updates["guardian_name"] = reg_in.guardian_name
    if reg_in.guardian_phone is not None:
        updates["guardian_phone"] = reg_in.guardian_phone
    if reg_in.payment_screenshot_url:
        updates["payment_screenshot_url"] = reg_in.payment_screenshot_url
    if reg_in.aadhaar_card_url:
        updates["aadhaar_card_url"] = reg_in.aadhaar_card_url
    if reg_in.student_id_proof_url:
        updates["student_id_proof_url"] = reg_in.student_id_proof_url
    if reg_in.passport_photo_url:
        updates["passport_photo_url"] = reg_in.passport_photo_url

    db["admission_enquiries"].update_one({"id": str(enquiry["id"])}, {"$set": updates})

    sub_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"We have received your payment submission and verification documents for {enquiry.course_or_program}.\n"
        f"Transaction Reference: {reg_in.payment_utr_ref or 'Uploaded Screenshot'}\n\n"
        f"Our admin team is currently verifying your payment and identity documents. "
        f"Once verified, your official portal login credentials (username and password) "
        f"will be sent to this email address ({enquiry.email}).\n\n"
        f"Thank you for choosing Zhahi Tech Training!\n"
        f"Admissions Desk | +91 81229 75751"
    )
    db["admission_email_logs"].insert_one({
        "id": new_id(),
        "enquiry_id": str(enquiry.id),
        "recipient_email": enquiry.email,
        "subject": f"Payment Proof Received for Review – Zhahi Tech ({enquiry.enquiry_no})",
        "email_type": "PAYMENT_RECEIVED",
        "body_text": sub_body,
        "sent_at": datetime.utcnow(),
    })

    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="💳 Payment & Documents Submitted",
        message=f"{enquiry.full_name} submitted fee payment proof & documents for {enquiry.course_or_program} ({enquiry.enquiry_no})",
        notif_type="admission_payment",
        related_id=str(enquiry.id),
    )

    return {
        "message": "Payment and registration documents submitted successfully! Our team will verify and issue your credentials.",
        "enquiry_no": enquiry.enquiry_no,
        "status": "PAYMENT_SUBMITTED",
    }


@router.get("/enquiries", response_model=List[schemas.AdmissionEnquiryOut])
def get_all_enquiries(
    status: Optional[str] = None,
    applicant_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    query: dict = {}
    if status and status != "ALL":
        query["status"] = status
    if applicant_type and applicant_type != "ALL":
        query["applicant_type"] = applicant_type.upper()
    if search:
        regex = {"$regex": re.escape(search), "$options": "i"}
        query["$or"] = [
            {"full_name": regex},
            {"email": regex},
            {"phone": regex},
            {"enquiry_no": regex},
            {"course_or_program": regex},
        ]

    enquiries = clean_docs(list(db["admission_enquiries"].find(query).sort("created_at", -1)))
    if not enquiries:
        return []
    eids = [str(e["id"]) for e in enquiries]
    logs = clean_docs(list(
        db["admission_email_logs"].find({"enquiry_id": {"$in": eids}}).sort("sent_at", -1)
    ))
    logs_map: dict = {}
    for log in logs:
        logs_map.setdefault(str(log["enquiry_id"]), []).append(log)
    for e in enquiries:
        e["email_logs"] = logs_map.get(str(e["id"]), [])
    return enquiries


@router.get("/enquiries/{enquiry_id}", response_model=schemas.AdmissionEnquiryOut)
def get_enquiry_details(
    enquiry_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": str(enquiry_id)}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return _attach_email_logs(db, enquiry)


@router.post("/enquiries/{enquiry_id}/approve", response_model=schemas.AdmissionEnquiryOut)
def approve_enquiry_and_send_payment(
    enquiry_id: uuid.UUID,
    data: schemas.AdminApproveEnquiry,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    eid = str(enquiry_id)
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    app_type = data.applicant_type.upper() if data.applicant_type else enquiry.applicant_type
    approved_fee = float(data.approved_fee_amount)
    upi = data.payment_link_or_upi or "zhahitech@upi"
    phone = data.admin_contact_phone or "+91 81229 75751"

    db["admission_enquiries"].update_one(
        {"id": eid},
        {"$set": {
            "applicant_type": app_type,
            "approved_fee_amount": approved_fee,
            "payment_link_or_upi": upi,
            "admin_contact_phone": phone,
            "admin_remarks": data.admin_remarks,
            "approved_at": datetime.utcnow(),
            "status": "APPROVED_PENDING_PAYMENT",
            "updated_at": datetime.utcnow(),
        }},
    )

    registration_link = f"http://localhost:5173/admission/complete/{enquiry.token}"
    approval_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"Congratulations! We are delighted to inform you that your application for the "
        f"{enquiry.course_or_program} ({app_type}) program at Zhahi Tech Training "
        f"has been APPROVED.\n\n"
        f"--- ADMISSION FEE & PAYMENT DETAILS ---\n"
        f"• Approved Fee Amount: ₹{approved_fee:,.2f}\n"
        f"• Payment UPI ID: {upi}\n"
        f"• Official Contact / Helpline: {phone}\n\n"
        f"--- NEXT STEP: COMPLETE YOUR REGISTRATION & UPLOAD PROOFS ---\n"
        f"Please click the secure link below to review your details, submit your payment reference/screenshot, "
        f"and upload your Aadhaar, student ID proof, and photo:\n\n"
        f"👉 Complete Registration: {registration_link}\n\n"
        f"Admin Notes: {data.admin_remarks or 'None'}\n\n"
        f"If you need any guidance during payment, please call {phone}.\n\n"
        f"Warm regards,\n"
        f"Admissions Committee\n"
        f"Zhahi Tech Training, Bungalowmedu, Theni, Tamil Nadu 625531\n"
        f"Phone: +91 81229 75751 | Email: info@zhahi.in"
    )

    db["admission_email_logs"].insert_one({
        "id": new_id(),
        "enquiry_id": eid,
        "recipient_email": enquiry.email,
        "subject": f"Admission Approved! Fee Details & Registration Link – Zhahi Tech ({enquiry.enquiry_no})",
        "email_type": "PAYMENT_LINK_APPROVAL",
        "body_text": approval_body,
        "sent_at": datetime.utcnow(),
    })

    return _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid})))


@router.post("/enquiries/{enquiry_id}/provision-account", response_model=schemas.AdmissionEnquiryOut)
def provision_student_or_intern_account(
    enquiry_id: uuid.UUID,
    data: schemas.AdminProvisionAccount,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    eid = str(enquiry_id)
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    username = (data.username or enquiry.email).strip().lower()
    raw_password = (data.password or f"Zhahi@{int(time.time()) % 10000:04d}").strip()
    hashed_pwd = security.get_password_hash(raw_password)

    role_name = "Intern" if enquiry.applicant_type == "INTERN" else "Student"
    target_role = get_or_create_role(
        db, role_name, permissions=[f"{role_name.lower()}:access", "read:self"]
    )

    names = enquiry.full_name.split(" ", 1)
    first_name = names[0]
    last_name = names[1] if len(names) > 1 else "Student"

    user = clean_doc(db["users"].find_one({"email": username}))
    if user:
        uid = str(user["id"])
        db["users"].update_one(
            {"id": uid},
            {"$set": {
                "first_name": first_name,
                "last_name": last_name,
                "role_id": target_role["id"],
                "hashed_password": hashed_pwd,
                "is_active": True,
            }},
        )
    else:
        uid = new_id()
        db["users"].insert_one({
            "id": uid,
            "email": username,
            "hashed_password": hashed_pwd,
            "first_name": first_name,
            "last_name": last_name,
            "is_active": True,
            "role_id": target_role["id"],
        })

    if enquiry.applicant_type == "STUDENT":
        student = db["students"].find_one({"user_id": uid})
        if not student:
            parsed_dob = datetime.utcnow().date()
            if enquiry.get("dob"):
                try:
                    parsed_dob = datetime.strptime(enquiry["dob"], "%Y-%m-%d").date()
                except Exception:
                    pass

            db["students"].insert_one(to_mongo({
                "id": new_id(),
                "user_id": uid,
                "name": enquiry.full_name,
                "email": enquiry.email,
                "mobile_no": enquiry.phone,
                "date_of_birth": parsed_dob,
                "address": enquiry.get("address") or "Theni, Tamil Nadu",
                "joining_date": datetime.utcnow().date(),
                "batch": data.batch_name or "Batch-2026-A",
                "course_name": enquiry.course_or_program,
                "mode": enquiry.get("preferred_mode") or "Offline Classroom",
                "total_fees": enquiry.get("approved_fee_amount") or 0.0,
                "paid_fees": enquiry.get("approved_fee_amount") or 0.0,
                "pending_fees": 0.0,
                "status": "Current",
                "payment_type": "monthly",
                "is_certificate_approved": False,
                "resource_access_status": "LOCKED",
            }))
    else:
        intern = db["interns"].find_one({"user_id": uid})
        if not intern:
            intern_count = db["interns"].count_documents({})
            intern_code = f"INT-2026-{intern_count + 101:03d}"
            prog = db["internship_programs"].find_one({
                "title": {"$regex": re.escape(enquiry.course_or_program), "$options": "i"}
            })

            parsed_start = datetime.utcnow().date()
            if enquiry.get("start_date"):
                try:
                    parsed_start = datetime.strptime(enquiry["start_date"], "%Y-%m-%d").date()
                except Exception:
                    pass

            db["interns"].insert_one(to_mongo({
                "id": new_id(),
                "user_id": uid,
                "intern_id": intern_code,
                "name": enquiry.full_name,
                "email": enquiry.email,
                "mobile_no": enquiry.phone,
                "department": enquiry.get("department") or enquiry.course_or_program,
                "program_id": prog["id"] if prog else None,
                "start_date": parsed_start,
                "end_date": parsed_start + timedelta(days=90),
                "status": "ACTIVE",
                "mode": "Training mode",
            }))

    db["admission_enquiries"].update_one(
        {"id": eid},
        {"$set": {
            "provisioned_user_id": uid,
            "provisioned_username": username,
            "provisioned_password_clear": raw_password,
            "credentials_sent_at": datetime.utcnow(),
            "status": "ENROLLED_ACTIVE",
            "updated_at": datetime.utcnow(),
        }},
    )

    portal_name = "Intern Portal" if enquiry.applicant_type == "INTERN" else "Student Portal"
    portal_login_path = "/intern/login" if enquiry.applicant_type == "INTERN" else "/student/login"
    full_login_url = f"http://localhost:5173{portal_login_path}"

    welcome_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"🎉 Congratulations! Your payment has been verified and your admission to Zhahi Tech Training "
        f"has been successfully finalized.\n\n"
        f"Your {portal_name} access is now fully active!\n\n"
        f"--- YOUR PORTAL LOGIN CREDENTIALS ---\n"
        f"• Portal URL: {full_login_url}\n"
        f"• Username (Email): {username}\n"
        f"• Password: {raw_password}\n"
        f"• Role / Portal: {role_name}\n"
        f"• Track / Course: {enquiry.course_or_program}\n\n"
        f"--- HOW TO LOG IN ---\n"
        f"1. Open the portal URL: {full_login_url}\n"
        f"2. Enter your Email and Password as provided above.\n"
        f"3. You can immediately view your course materials, timetable, batch info, attendance, and sprint tasks!\n\n"
        f"Need help? Contact Admissions at +91 81229 75751 or reply to info@zhahi.in.\n\n"
        f"Best regards,\n"
        f"Zhahi Tech Training & Academy\n"
        f"Bungalowmedu, Theni, Tamil Nadu 625531"
    )

    db["admission_email_logs"].insert_one({
        "id": new_id(),
        "enquiry_id": eid,
        "recipient_email": enquiry.email,
        "subject": f"Welcome to Zhahi Tech Training! Your {portal_name} Credentials ({enquiry.enquiry_no})",
        "email_type": "CREDENTIALS_PROVISIONED",
        "body_text": welcome_body,
        "sent_at": datetime.utcnow(),
    })

    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="🎉 Admission Finalized & Account Created",
        message=f"{enquiry.full_name} has been enrolled as active {enquiry.applicant_type} ({username})",
        notif_type="enrollment",
        related_id=eid,
    )

    return _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid})))


@router.post("/enquiries/{enquiry_id}/reject", response_model=schemas.AdmissionEnquiryOut)
def reject_admission_enquiry(
    enquiry_id: uuid.UUID,
    remarks: str = Form("Application did not meet admission criteria"),
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    eid = str(enquiry_id)
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    db["admission_enquiries"].update_one(
        {"id": eid},
        {"$set": {"status": "REJECTED", "admin_remarks": remarks, "updated_at": datetime.utcnow()}},
    )
    return _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid})))


@router.get("/stats/summary")
def get_admissions_stats(
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    return {
        "total": db["admission_enquiries"].count_documents({}),
        "new": db["admission_enquiries"].count_documents({"status": "NEW"}),
        "pending_payment": db["admission_enquiries"].count_documents({"status": "APPROVED_PENDING_PAYMENT"}),
        "ready_for_provisioning": db["admission_enquiries"].count_documents({"status": "PAYMENT_SUBMITTED"}),
        "enrolled": db["admission_enquiries"].count_documents({"status": "ENROLLED_ACTIVE"}),
    }


def _dispatch_live_email(recipient_name: str, recipient_email: str, subject: str, body_text: str) -> dict:
    result = send_real_time_email(
        recipients=[{"name": recipient_name, "email": recipient_email}],
        subject=subject,
        body=body_text,
    )
    if result.get("sent_count", 0) == 0:
        failed = result.get("failed") or []
        reason = failed[0].get("error") if failed else "Email could not be delivered."
        raise HTTPException(status_code=500, detail=f"Failed to send live email: {reason}")
    return result


@router.post("/enquiries/{enquiry_id}/send-email")
def send_direct_student_email(
    enquiry_id: uuid.UUID,
    data: schemas.EmailLogCreate,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    eid = str(enquiry_id)
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    target_email = str(data.recipient_email or enquiry.email).strip()
    subject = data.subject.strip()
    body_text = data.body_text.strip()
    if not subject or not body_text:
        raise HTTPException(status_code=400, detail="Subject and email body are required.")

    if data.send_live:
        _dispatch_live_email(enquiry.full_name, target_email, subject, body_text)

    log_doc = {
        "id": new_id(),
        "enquiry_id": eid,
        "recipient_email": target_email,
        "subject": subject,
        "email_type": (data.email_type or "CUSTOM_ADMIN_EMAIL").strip(),
        "body_text": body_text,
        "sent_at": datetime.utcnow(),
    }
    db["admission_email_logs"].insert_one(log_doc)

    updated_enquiry = _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid})))
    return {
        "message": "Live email sent and logged." if data.send_live else "Email log saved.",
        "sent_live": data.send_live,
        "log": schemas.EmailLogOut.model_validate(clean_doc(log_doc)),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(updated_enquiry),
    }


@router.put("/email-logs/{log_id}")
def update_email_audit_log(
    log_id: uuid.UUID,
    data: schemas.EmailLogUpdate,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    lid = str(log_id)
    email_log = clean_doc(db["admission_email_logs"].find_one({"id": lid}))
    if not email_log:
        raise HTTPException(status_code=404, detail="Email audit log not found")

    eid = str(email_log["enquiry_id"])
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))

    updates: dict = {}
    if data.recipient_email is not None:
        updates["recipient_email"] = str(data.recipient_email).strip()
    if data.subject is not None:
        subject = data.subject.strip()
        if not subject:
            raise HTTPException(status_code=400, detail="Subject cannot be empty.")
        updates["subject"] = subject
    if data.body_text is not None:
        body_text = data.body_text.strip()
        if not body_text:
            raise HTTPException(status_code=400, detail="Email body cannot be empty.")
        updates["body_text"] = body_text
    if data.email_type is not None and data.email_type.strip():
        updates["email_type"] = data.email_type.strip()

    if data.send_live:
        recipient_name = enquiry.full_name if enquiry else "Student"
        _dispatch_live_email(
            recipient_name,
            updates.get("recipient_email", email_log.recipient_email),
            updates.get("subject", email_log.subject),
            updates.get("body_text", email_log.body_text),
        )
        updates["sent_at"] = datetime.utcnow()

    if updates:
        db["admission_email_logs"].update_one({"id": lid}, {"$set": updates})

    updated_log = clean_doc(db["admission_email_logs"].find_one({"id": lid}))
    updated_enquiry = _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid}))) if enquiry else None

    return {
        "message": "Email log updated and sent live." if data.send_live else "Email log updated.",
        "sent_live": data.send_live,
        "log": schemas.EmailLogOut.model_validate(updated_log),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(updated_enquiry) if updated_enquiry else None,
    }


@router.post("/email-logs/{log_id}/resend")
def resend_email_audit_log(
    log_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    lid = str(log_id)
    email_log = clean_doc(db["admission_email_logs"].find_one({"id": lid}))
    if not email_log:
        raise HTTPException(status_code=404, detail="Email audit log not found")

    eid = str(email_log["enquiry_id"])
    enquiry = clean_doc(db["admission_enquiries"].find_one({"id": eid}))
    recipient_name = enquiry.full_name if enquiry else "Student"

    _dispatch_live_email(recipient_name, email_log.recipient_email, email_log.subject, email_log.body_text)
    db["admission_email_logs"].update_one({"id": lid}, {"$set": {"sent_at": datetime.utcnow()}})

    updated_log = clean_doc(db["admission_email_logs"].find_one({"id": lid}))
    updated_enquiry = _attach_email_logs(db, clean_doc(db["admission_enquiries"].find_one({"id": eid}))) if enquiry else None

    return {
        "message": f"Live email sent to {email_log.recipient_email}.",
        "sent_live": True,
        "log": schemas.EmailLogOut.model_validate(updated_log),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(updated_enquiry) if updated_enquiry else None,
    }
