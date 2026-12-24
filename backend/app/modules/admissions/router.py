import os
import time
import uuid
import shutil
from datetime import datetime, timedelta
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.db.database import get_db
from app.core import security
from app.core.email import send_real_time_email
from app.api.dependencies import get_current_user, require_roles
from app.modules.auth.models import User, Role
from app.modules.students.models import Student
from app.modules.internships.models import Intern, InternshipProgram
from app.modules.admissions import models, schemas

router = APIRouter()

UPLOADS_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(__file__)))), "uploads")
os.makedirs(UPLOADS_DIR, exist_ok=True)


# ==========================================
# PUBLIC ADMISSION ENDPOINTS
# ==========================================

@router.post("/upload-file")
async def upload_admission_document(file: UploadFile = File(...)):
    """
    Public file upload for payment screenshots, ID proof, Aadhaar, photo (Max 10 MB).
    """
    max_bytes = 10 * 1024 * 1024
    content = await file.read()
    if len(content) > max_bytes:
        raise HTTPException(status_code=400, detail="File size exceeds 10 MB limit.")

    ext = os.path.splitext(file.filename or "")[1].lower() or ".jpg"
    safe_filename = f"admission_{int(time.time())}_{uuid.uuid4().hex[:8]}{ext}"
    target_path = os.path.join(UPLOADS_DIR, safe_filename)

    with open(target_path, "wb") as buffer:
        buffer.write(content)

    return {
        "file_url": f"http://localhost:8000/uploads/{safe_filename}",
        "filename": safe_filename,
        "message": "File uploaded successfully"
    }


@router.post("/enquire", response_model=schemas.AdmissionEnquiryOut)
def submit_admission_enquiry(
    enquiry_in: schemas.EnquiryCreate,
    db: Session = Depends(get_db)
):
    """
    Public endpoint for visitors to submit initial enquiry / course interest.
    """
    enquiry_count = db.query(models.AdmissionEnquiry).count()
    enquiry_no = f"ZH-ENQ-2026-{enquiry_count + 1001}"
    token = uuid.uuid4().hex

    enquiry = models.AdmissionEnquiry(
        enquiry_no=enquiry_no,
        token=token,
        applicant_type=enquiry_in.applicant_type.upper(),
        course_or_program=enquiry_in.course_or_program,
        full_name=enquiry_in.full_name,
        email=enquiry_in.email,
        phone=enquiry_in.phone,
        dob=enquiry_in.dob,
        college_or_company=enquiry_in.college_or_company,
        degree_qualification=enquiry_in.degree_qualification,
        department=enquiry_in.department,
        graduation_year=enquiry_in.graduation_year,
        experience=enquiry_in.experience,
        address=enquiry_in.address,
        start_date=enquiry_in.start_date,
        end_month=enquiry_in.end_month,
        aadhaar_card_url=enquiry_in.aadhaar_card_url,
        student_id_proof_url=enquiry_in.student_id_proof_url,
        passport_photo_url=enquiry_in.passport_photo_url,
        preferred_mode=enquiry_in.preferred_mode,
        preferred_timing=enquiry_in.preferred_timing,
        message=enquiry_in.message,
        status="NEW",
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)

    # Log initial acknowledgment email
    ack_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"Thank you for reaching out to Zhahi Tech Training!\n\n"
        f"We have received your enquiry for: {enquiry.course_or_program} ({enquiry.applicant_type}).\n"
        f"Your Enquiry Reference Number is: {enquiry.enquiry_no}.\n\n"
        f"Our admissions team will review your application and send you the official approval, "
        f"program fee details, and secure payment link shortly.\n\n"
        f"If you have immediate questions, feel free to call our admissions desk at +91 81229 75751 / +91 81228 11818.\n\n"
        f"Warm regards,\n"
        f"Admissions Office\n"
        f"Zhahi Tech Training, Bungalowmedu, Theni"
    )

    email_log = models.AdmissionEmailLog(
        enquiry_id=enquiry.id,
        recipient_email=enquiry.email,
        subject=f"Enquiry Acknowledgment – Zhahi Tech Training ({enquiry.enquiry_no})",
        email_type="ENQUIRY_ACK",
        body_text=ack_body,
    )
    db.add(email_log)
    db.commit()
    db.refresh(enquiry)

    # Notify Admins of the new registration enquiry
    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="📨 New Admission Enquiry",
        message=f"{enquiry.full_name} submitted an enquiry for {enquiry.course_or_program} ({enquiry.applicant_type})",
        notif_type="enquiry",
        related_id=str(enquiry.id)
    )

    return enquiry


@router.get("/verify-token/{token}", response_model=schemas.AdmissionEnquiryOut)
def verify_admission_token(token: str, db: Session = Depends(get_db)):
    """
    Public endpoint: verify token and load application data for final registration & payment.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.token == token).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Invalid or expired admission registration link")
    return enquiry


@router.post("/submit-registration/{token}")
def submit_completed_registration(
    token: str,
    reg_in: schemas.RegistrationSubmit,
    db: Session = Depends(get_db)
):
    """
    Public endpoint: applicant submits personal details, payment UTR/screenshot, Aadhaar, ID proof, photo.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.token == token).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Invalid admission link")

    if reg_in.dob is not None:
        enquiry.dob = reg_in.dob
    if reg_in.gender is not None:
        enquiry.gender = reg_in.gender
    if reg_in.address is not None:
        enquiry.address = reg_in.address
    if reg_in.guardian_name is not None:
        enquiry.guardian_name = reg_in.guardian_name
    if reg_in.guardian_phone is not None:
        enquiry.guardian_phone = reg_in.guardian_phone
    enquiry.payment_method = reg_in.payment_method
    enquiry.payment_utr_ref = reg_in.payment_utr_ref
    if reg_in.payment_screenshot_url:
        enquiry.payment_screenshot_url = reg_in.payment_screenshot_url
    if reg_in.aadhaar_card_url:
        enquiry.aadhaar_card_url = reg_in.aadhaar_card_url
    if reg_in.student_id_proof_url:
        enquiry.student_id_proof_url = reg_in.student_id_proof_url
    if reg_in.passport_photo_url:
        enquiry.passport_photo_url = reg_in.passport_photo_url
    enquiry.submitted_documents_at = datetime.utcnow()
    enquiry.status = "PAYMENT_SUBMITTED"

    # Log payment submission email
    sub_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"We have received your payment submission and verification documents for {enquiry.course_or_program}.\n"
        f"Transaction Reference: {enquiry.payment_utr_ref or 'Uploaded Screenshot'}\n\n"
        f"Our admin team is currently verifying your payment and identity documents. "
        f"Once verified, your official portal login credentials (username and password) "
        f"will be sent to this email address ({enquiry.email}).\n\n"
        f"Thank you for choosing Zhahi Tech Training!\n"
        f"Admissions Desk | +91 81229 75751"
    )
    email_log = models.AdmissionEmailLog(
        enquiry_id=enquiry.id,
        recipient_email=enquiry.email,
        subject=f"Payment Proof Received for Review – Zhahi Tech ({enquiry.enquiry_no})",
        email_type="PAYMENT_RECEIVED",
        body_text=sub_body,
    )
    db.add(email_log)
    db.commit()
    db.refresh(enquiry)

    # Notify Admins of payment submission
    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="💳 Payment & Documents Submitted",
        message=f"{enquiry.full_name} submitted fee payment proof & documents for {enquiry.course_or_program} ({enquiry.enquiry_no})",
        notif_type="admission_payment",
        related_id=str(enquiry.id)
    )

    return {
        "message": "Payment and registration documents submitted successfully! Our team will verify and issue your credentials.",
        "enquiry_no": enquiry.enquiry_no,
        "status": enquiry.status
    }


# ==========================================
# ADMIN MANAGEMENT ENDPOINTS
# ==========================================

@router.get("/enquiries", response_model=List[schemas.AdmissionEnquiryOut])
def get_all_enquiries(
    status: Optional[str] = None,
    applicant_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: List and filter all admission enquiries and applications.
    """
    query = db.query(models.AdmissionEnquiry).order_by(desc(models.AdmissionEnquiry.created_at))
    if status and status != "ALL":
        query = query.filter(models.AdmissionEnquiry.status == status)
    if applicant_type and applicant_type != "ALL":
        query = query.filter(models.AdmissionEnquiry.applicant_type == applicant_type.upper())
    if search:
        s = f"%{search}%"
        query = query.filter(
            (models.AdmissionEnquiry.full_name.ilike(s)) |
            (models.AdmissionEnquiry.email.ilike(s)) |
            (models.AdmissionEnquiry.phone.ilike(s)) |
            (models.AdmissionEnquiry.enquiry_no.ilike(s)) |
            (models.AdmissionEnquiry.course_or_program.ilike(s))
        )
    return query.all()


@router.get("/enquiries/{enquiry_id}", response_model=schemas.AdmissionEnquiryOut)
def get_enquiry_details(
    enquiry_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: Get full details of an enquiry including documents and email log.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return enquiry


@router.post("/enquiries/{enquiry_id}/approve", response_model=schemas.AdmissionEnquiryOut)
def approve_enquiry_and_send_payment(
    enquiry_id: uuid.UUID,
    data: schemas.AdminApproveEnquiry,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: Approve enquiry, set custom fee amount, payment UPI/link, and generate/log payment request email.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    if data.applicant_type:
        enquiry.applicant_type = data.applicant_type.upper()
    enquiry.approved_fee_amount = float(data.approved_fee_amount)
    enquiry.payment_link_or_upi = data.payment_link_or_upi or "zhahitech@upi"
    enquiry.admin_contact_phone = data.admin_contact_phone or "+91 81229 75751"
    enquiry.admin_remarks = data.admin_remarks
    enquiry.approved_at = datetime.utcnow()
    enquiry.status = "APPROVED_PENDING_PAYMENT"

    # Registration link URL
    registration_link = f"http://localhost:5173/admission/complete/{enquiry.token}"

    approval_body = (
        f"Dear {enquiry.full_name},\n\n"
        f"Congratulations! We are delighted to inform you that your application for the "
        f"{enquiry.course_or_program} ({enquiry.applicant_type}) program at Zhahi Tech Training "
        f"has been APPROVED.\n\n"
        f"--- ADMISSION FEE & PAYMENT DETAILS ---\n"
        f"• Approved Fee Amount: ₹{enquiry.approved_fee_amount:,.2f}\n"
        f"• Payment UPI ID: {enquiry.payment_link_or_upi}\n"
        f"• Official Contact / Helpline: {enquiry.admin_contact_phone}\n\n"
        f"--- NEXT STEP: COMPLETE YOUR REGISTRATION & UPLOAD PROOFS ---\n"
        f"Please click the secure link below to review your details, submit your payment reference/screenshot, "
        f"and upload your Aadhaar, student ID proof, and photo:\n\n"
        f"👉 Complete Registration: {registration_link}\n\n"
        f"Admin Notes: {enquiry.admin_remarks or 'None'}\n\n"
        f"If you need any guidance during payment, please call {enquiry.admin_contact_phone}.\n\n"
        f"Warm regards,\n"
        f"Admissions Committee\n"
        f"Zhahi Tech Training, Bungalowmedu, Theni, Tamil Nadu 625531\n"
        f"Phone: +91 81229 75751 | Email: info@zhahi.in"
    )

    email_log = models.AdmissionEmailLog(
        enquiry_id=enquiry.id,
        recipient_email=enquiry.email,
        subject=f"Admission Approved! Fee Details & Registration Link – Zhahi Tech ({enquiry.enquiry_no})",
        email_type="PAYMENT_LINK_APPROVAL",
        body_text=approval_body,
    )
    db.add(email_log)
    db.commit()
    db.refresh(enquiry)

    return enquiry


@router.post("/enquiries/{enquiry_id}/provision-account", response_model=schemas.AdmissionEnquiryOut)
def provision_student_or_intern_account(
    enquiry_id: uuid.UUID,
    data: schemas.AdminProvisionAccount,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: Verify payment & documents, create User in PostgreSQL with role Student or Intern,
    create Student or Intern record, generate credentials, and dispatch welcome email.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    username = (data.username or enquiry.email).strip().lower()
    raw_password = (data.password or f"Zhahi@{int(time.time()) % 10000:04d}").strip()
    hashed_pwd = security.get_password_hash(raw_password)

    # 1. Determine Target Role
    role_name = "Intern" if enquiry.applicant_type == "INTERN" else "Student"
    target_role = db.query(Role).filter(Role.name == role_name).first()
    if not target_role:
        target_role = Role(name=role_name, permissions=[f"{role_name.lower()}:access", "read:self"])
        db.add(target_role)
        db.commit()
        db.refresh(target_role)

    # 2. Find or Create User
    user = db.query(User).filter(User.email == username).first()
    names = enquiry.full_name.split(" ", 1)
    first_name = names[0]
    last_name = names[1] if len(names) > 1 else "Student"

    if user:
        user.first_name = first_name
        user.last_name = last_name
        user.role_id = target_role.id
        user.hashed_password = hashed_pwd
        user.is_active = True
    else:
        user = User(
            email=username,
            hashed_password=hashed_pwd,
            first_name=first_name,
            last_name=last_name,
            is_active=True,
            role_id=target_role.id
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # 3. Create or Link Student or Intern Record
    if enquiry.applicant_type == "STUDENT":
        student = db.query(Student).filter(Student.user_id == user.id).first()
        if not student:
            # Parse DOB safely
            parsed_dob = datetime.utcnow().date()
            if enquiry.dob:
                try:
                    parsed_dob = datetime.strptime(enquiry.dob, "%Y-%m-%d").date()
                except Exception:
                    pass

            student = Student(
                user_id=user.id,
                name=enquiry.full_name,
                email=enquiry.email,
                mobile_no=enquiry.phone,
                date_of_birth=parsed_dob,
                address=enquiry.address or "Theni, Tamil Nadu",
                joining_date=datetime.utcnow().date(),
                batch=data.batch_name or "Batch-2026-A",
                course_name=enquiry.course_or_program,
                mode=enquiry.preferred_mode or "Offline Classroom",
                total_fees=enquiry.approved_fee_amount or 0.0,
                paid_fees=enquiry.approved_fee_amount or 0.0,
                pending_fees=0.0,
                status="Current"
            )
            db.add(student)
            db.commit()
    else:
        # INTERN
        intern = db.query(Intern).filter(Intern.user_id == user.id).first()
        if not intern:
            intern_count = db.query(Intern).count()
            intern_code = f"INT-2026-{intern_count + 101:03d}"
            
            # Find or default program
            prog = db.query(InternshipProgram).filter(InternshipProgram.title.ilike(f"%{enquiry.course_or_program}%")).first()

            # Parse internship start_date safely if provided
            parsed_start = datetime.utcnow().date()
            if enquiry.start_date:
                try:
                    parsed_start = datetime.strptime(enquiry.start_date, "%Y-%m-%d").date()
                except Exception:
                    pass

            intern = Intern(
                user_id=user.id,
                intern_id=intern_code,
                name=enquiry.full_name,
                email=enquiry.email,
                mobile_no=enquiry.phone,
                department=enquiry.department or enquiry.course_or_program,
                program_id=prog.id if prog else None,
                start_date=parsed_start,
                end_date=(parsed_start + timedelta(days=90)),
                status="ACTIVE"
            )
            db.add(intern)
            db.commit()

    # 4. Update Enquiry record
    enquiry.provisioned_user_id = user.id
    enquiry.provisioned_username = username
    enquiry.provisioned_password_clear = raw_password
    enquiry.credentials_sent_at = datetime.utcnow()
    enquiry.status = "ENROLLED_ACTIVE"

    # 5. Determine portal login URL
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

    email_log = models.AdmissionEmailLog(
        enquiry_id=enquiry.id,
        recipient_email=enquiry.email,
        subject=f"Welcome to Zhahi Tech Training! Your {portal_name} Credentials ({enquiry.enquiry_no})",
        email_type="CREDENTIALS_PROVISIONED",
        body_text=welcome_body,
    )
    db.add(email_log)
    db.commit()
    db.refresh(enquiry)

    # Notify Admins of finalized provisioning
    from app.modules.notifications.services import notify_admins
    notify_admins(
        db,
        title="🎉 Admission Finalized & Account Created",
        message=f"{enquiry.full_name} has been enrolled as active {enquiry.applicant_type} ({username})",
        notif_type="enrollment",
        related_id=str(enquiry.id)
    )

    return enquiry


@router.post("/enquiries/{enquiry_id}/reject", response_model=schemas.AdmissionEnquiryOut)
def reject_admission_enquiry(
    enquiry_id: uuid.UUID,
    remarks: str = Form("Application did not meet admission criteria"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: Reject an enquiry.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    enquiry.status = "REJECTED"
    enquiry.admin_remarks = remarks
    db.commit()
    db.refresh(enquiry)
    return enquiry


@router.get("/stats/summary")
def get_admissions_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"]))
):
    """
    Admin: Quick statistics for the Admissions dashboard.
    """
    total = db.query(models.AdmissionEnquiry).count()
    new_enquiries = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.status == "NEW").count()
    pending_payment = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.status == "APPROVED_PENDING_PAYMENT").count()
    payment_submitted = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.status == "PAYMENT_SUBMITTED").count()
    enrolled = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.status == "ENROLLED_ACTIVE").count()

    return {
        "total": total,
        "new": new_enquiries,
        "pending_payment": pending_payment,
        "ready_for_provisioning": payment_submitted,
        "enrolled": enrolled
    }


def _dispatch_live_email(recipient_name: str, recipient_email: str, subject: str, body_text: str) -> dict:
    """Send a live email via SMTP and raise HTTPException if delivery fails."""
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
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    """
    Admin: Compose and send a direct live email to an enquiry applicant and log it in Email Audit Logs.
    """
    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == enquiry_id).first()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    target_email = str(data.recipient_email or enquiry.email).strip()
    subject = data.subject.strip()
    body_text = data.body_text.strip()
    if not subject or not body_text:
        raise HTTPException(status_code=400, detail="Subject and email body are required.")

    if data.send_live:
        _dispatch_live_email(enquiry.full_name, target_email, subject, body_text)

    email_log = models.AdmissionEmailLog(
        enquiry_id=enquiry.id,
        recipient_email=target_email,
        subject=subject,
        email_type=(data.email_type or "CUSTOM_ADMIN_EMAIL").strip(),
        body_text=body_text,
        sent_at=datetime.utcnow(),
    )
    db.add(email_log)
    db.commit()
    db.refresh(email_log)
    db.refresh(enquiry)

    return {
        "message": "Live email sent and logged." if data.send_live else "Email log saved.",
        "sent_live": data.send_live,
        "log": schemas.EmailLogOut.model_validate(email_log),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(enquiry),
    }


@router.put("/email-logs/{log_id}")
def update_email_audit_log(
    log_id: uuid.UUID,
    data: schemas.EmailLogUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    """
    Admin: Edit an existing Email Audit Log entry and optionally resend it live.
    """
    email_log = db.query(models.AdmissionEmailLog).filter(models.AdmissionEmailLog.id == log_id).first()
    if not email_log:
        raise HTTPException(status_code=404, detail="Email audit log not found")

    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == email_log.enquiry_id).first()

    if data.recipient_email is not None:
        email_log.recipient_email = str(data.recipient_email).strip()
    if data.subject is not None:
        subject = data.subject.strip()
        if not subject:
            raise HTTPException(status_code=400, detail="Subject cannot be empty.")
        email_log.subject = subject
    if data.body_text is not None:
        body_text = data.body_text.strip()
        if not body_text:
            raise HTTPException(status_code=400, detail="Email body cannot be empty.")
        email_log.body_text = body_text
    if data.email_type is not None and data.email_type.strip():
        email_log.email_type = data.email_type.strip()

    if data.send_live:
        recipient_name = enquiry.full_name if enquiry else "Student"
        _dispatch_live_email(recipient_name, email_log.recipient_email, email_log.subject, email_log.body_text)
        email_log.sent_at = datetime.utcnow()

    db.commit()
    db.refresh(email_log)
    if enquiry:
        db.refresh(enquiry)

    return {
        "message": "Email log updated and sent live." if data.send_live else "Email log updated.",
        "sent_live": data.send_live,
        "log": schemas.EmailLogOut.model_validate(email_log),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(enquiry) if enquiry else None,
    }


@router.post("/email-logs/{log_id}/resend")
def resend_email_audit_log(
    log_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin"])),
):
    """
    Admin: Send an existing Email Audit Log live to the student's email address.
    """
    email_log = db.query(models.AdmissionEmailLog).filter(models.AdmissionEmailLog.id == log_id).first()
    if not email_log:
        raise HTTPException(status_code=404, detail="Email audit log not found")

    enquiry = db.query(models.AdmissionEnquiry).filter(models.AdmissionEnquiry.id == email_log.enquiry_id).first()
    recipient_name = enquiry.full_name if enquiry else "Student"

    _dispatch_live_email(recipient_name, email_log.recipient_email, email_log.subject, email_log.body_text)
    email_log.sent_at = datetime.utcnow()
    db.commit()
    db.refresh(email_log)
    if enquiry:
        db.refresh(enquiry)

    return {
        "message": f"Live email sent to {email_log.recipient_email}.",
        "sent_live": True,
        "log": schemas.EmailLogOut.model_validate(email_log),
        "enquiry": schemas.AdmissionEnquiryOut.model_validate(enquiry) if enquiry else None,
    }
