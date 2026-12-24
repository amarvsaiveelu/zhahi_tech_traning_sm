import smtplib
from email.message import EmailMessage
from typing import List, Optional
from fastapi import HTTPException
from app.core.config import settings


def is_smtp_configured() -> bool:
    return bool((settings.SMTP_USER or "").strip() and (settings.SMTP_PASSWORD or "").strip())


def send_real_time_email(
    recipients: List[dict],
    subject: str,
    body: str,
    html_body: Optional[str] = None,
) -> dict:
    """
    Send real-time emails via SMTP to a list of recipients:
    recipients: [{"name": "...", "email": "..."}]
    """
    if not is_smtp_configured():
        raise HTTPException(
            status_code=400,
            detail="SMTP email is not configured. Please set SMTP_USER and SMTP_PASSWORD (Gmail App Password) in backend/.env and restart the backend.",
        )

    from_email = (settings.SMTP_FROM_EMAIL or settings.SMTP_USER).strip()
    from_header = f"{settings.SMTP_FROM_NAME} <{from_email}>" if settings.SMTP_FROM_NAME else from_email

    valid_targets = []
    skipped = []
    seen = set()

    for r in recipients:
        email = (r.get("email") or "").strip()
        name = (r.get("name") or "").strip()
        if not email or "@" not in email or email.endswith("@noemail.zhahi.local"):
            skipped.append({"name": name, "email": email, "reason": "No valid email address"})
            continue
        if email.lower() in seen:
            continue
        seen.add(email.lower())
        valid_targets.append({"name": name, "email": email})

    if not valid_targets:
        raise HTTPException(
            status_code=400,
            detail="None of the selected recipients have a valid email address.",
        )

    sent_to = []
    failed = []

    try:
        if settings.SMTP_PORT == 465:
            server = smtplib.SMTP_SSL(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20)
        else:
            server = smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20)
            if settings.SMTP_USE_TLS:
                server.starttls()

        server.login(settings.SMTP_USER.strip(), settings.SMTP_PASSWORD.strip())

        for target in valid_targets:
            try:
                msg = EmailMessage()
                msg["Subject"] = subject
                msg["From"] = from_header
                msg["To"] = target["email"]
                personalized_body = body.replace("{{name}}", target["name"] or "Student")
                msg.set_content(personalized_body)
                if html_body:
                    msg.add_alternative(html_body.replace("{{name}}", target["name"] or "Student"), subtype="html")
                server.send_message(msg)
                sent_to.append(target["email"])
            except Exception as exc:
                failed.append({"email": target["email"], "error": str(exc)})

        server.quit()
    except smtplib.SMTPAuthenticationError:
        raise HTTPException(
            status_code=400,
            detail="SMTP authentication failed. Check SMTP_USER and SMTP_PASSWORD (use a Gmail App Password, not your regular password).",
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to connect to SMTP server: {str(exc)}")

    return {
        "sent_count": len(sent_to),
        "sent_to": sent_to,
        "skipped": skipped,
        "failed": failed,
    }


def send_realtime_email(
    to_email: str,
    subject: str,
    body: str,
    html_body: Optional[str] = None,
) -> dict:
    """Single-recipient convenience wrapper around send_real_time_email."""
    return send_real_time_email(
        recipients=[{"name": "", "email": to_email}],
        subject=subject,
        body=body,
        html_body=html_body,
    )
