import re
from app.db.database import AttrDict


class AdmissionEnquiry(AttrDict):
    collection_name = "admission_enquiries"


class AdmissionEmailLog(AttrDict):
    collection_name = "admission_email_logs"


def get_admission_photo_url(db, user_id=None, email: str | None = None) -> str | None:
    """Return the latest uploaded passport_photo_url for a provisioned user or email."""
    if user_id:
        match = db["admission_enquiries"].find_one(
            {
                "provisioned_user_id": str(user_id),
                "passport_photo_url": {"$nin": [None, ""]},
            },
            sort=[("created_at", -1)],
        )
        if match and match.get("passport_photo_url"):
            return match["passport_photo_url"]

    if email:
        match = db["admission_enquiries"].find_one(
            {
                "email": {"$regex": f"^{re.escape(email.strip())}$", "$options": "i"},
                "passport_photo_url": {"$nin": [None, ""]},
            },
            sort=[("created_at", -1)],
        )
        if match and match.get("passport_photo_url"):
            return match["passport_photo_url"]

    return None
