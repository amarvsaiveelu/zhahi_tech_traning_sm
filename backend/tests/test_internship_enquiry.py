import io
import uuid
import mongomock
import pytest
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient

from app.db.database import get_db, new_id
from app.api.dependencies import get_current_user
from app.modules.auth.services import get_or_create_role, get_user_by_id
from app.modules.admissions.router import router as admissions_router

test_app = FastAPI()
test_app.include_router(admissions_router, prefix="/api/v1/admissions")


@pytest.fixture()
def test_db():
    client = mongomock.MongoClient()
    db = client["test_zhahisms"]
    yield db
    client.close()


@pytest.fixture()
def client(test_db):
    def override_get_db():
        yield test_db

    def override_get_current_user(authorization: str | None = Header(default=None)):
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated",
            )
        user_id_str = authorization.removeprefix("Bearer ").strip()
        user = get_user_by_id(test_db, user_id_str)
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user")
        return user

    test_app.dependency_overrides[get_db] = override_get_db
    test_app.dependency_overrides[get_current_user] = override_get_current_user
    with TestClient(test_app) as c:
        yield c
    test_app.dependency_overrides.clear()


def _create_admin(db) -> dict:
    role = get_or_create_role(db, "Admin", permissions=[])
    uid = new_id()
    db["users"].insert_one({
        "id": uid,
        "email": "admin@zhahi.in",
        "hashed_password": "hashed-password",
        "first_name": "Admin",
        "last_name": "User",
        "is_active": True,
        "role_id": role["id"],
    })
    return {"Authorization": f"Bearer {uid}"}


def test_intern_enquiry_with_google_form_fields_and_upload(client, test_db):
    admin_headers = _create_admin(test_db)

    # 1. Upload Aadhaar & College ID (< 10 MB)
    up1 = client.post(
        "/api/v1/admissions/upload-file",
        files={"file": ("aadhaar.png", io.BytesIO(b"fake-png-data"), "image/png")},
    )
    assert up1.status_code == 200
    aadhaar_url = up1.json()["file_url"]

    up2 = client.post(
        "/api/v1/admissions/upload-file",
        files={"file": ("college_id.pdf", io.BytesIO(b"fake-pdf-data"), "application/pdf")},
    )
    assert up2.status_code == 200
    college_id_url = up2.json()["file_url"]

    # 2. Oversized upload (> 10 MB) rejected
    big_data = b"x" * (10 * 1024 * 1024 + 1)
    up_big = client.post(
        "/api/v1/admissions/upload-file",
        files={"file": ("huge.bin", io.BytesIO(big_data), "application/octet-stream")},
    )
    assert up_big.status_code == 400

    # 3. Submit INTERN enquiry with all Google Form fields
    res = client.post(
        "/api/v1/admissions/enquire",
        json={
            "applicant_type": "INTERN",
            "full_name": "Kavin Raj",
            "email": "kavin@example.com",
            "phone": "+91 98765 43210",
            "dob": "2004-05-15",
            "degree_qualification": "Under Graduate(UG)",
            "department": "B.E CSE",
            "college_or_company": "Anna University Regional Campus",
            "experience": "Built a React portfolio and Python CLI tool",
            "address": "12, Gandhi Nagar, Theni, Tamil Nadu 625531",
            "course_or_program": "Full Stack Web Engineering Intern",
            "start_date": "2026-06-01",
            "end_month": "August 2026",
            "aadhaar_card_url": aadhaar_url,
            "student_id_proof_url": college_id_url,
            "passport_photo_url": None,
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["applicant_type"] == "INTERN"
    assert data["dob"] == "2004-05-15"
    assert data["degree_qualification"] == "Under Graduate(UG)"
    assert data["department"] == "B.E CSE"
    assert data["experience"] == "Built a React portfolio and Python CLI tool"
    assert data["address"] == "12, Gandhi Nagar, Theni, Tamil Nadu 625531"
    assert data["start_date"] == "2026-06-01"
    assert data["end_month"] == "August 2026"
    assert data["aadhaar_card_url"] == aadhaar_url
    assert data["student_id_proof_url"] == college_id_url

    # 4. Admin can fetch it with all new fields intact
    list_res = client.get("/api/v1/admissions/enquiries?applicant_type=INTERN", headers=admin_headers)
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 1
    assert items[0]["department"] == "B.E CSE"
    assert items[0]["start_date"] == "2026-06-01"
    assert items[0]["end_month"] == "August 2026"

    # 5. Completing registration preserves pre-uploaded documents when not re-uploaded
    reg_res = client.post(
        f"/api/v1/admissions/submit-registration/{data['token']}",
        json={
            "payment_method": "UPI / GPay",
            "payment_utr_ref": "UTR123456789",
        },
    )
    assert reg_res.status_code == 200
    detail_res = client.get(f"/api/v1/admissions/enquiries/{data['id']}", headers=admin_headers)
    assert detail_res.status_code == 200
    assert detail_res.json()["aadhaar_card_url"] == aadhaar_url
    assert detail_res.json()["student_id_proof_url"] == college_id_url
    assert detail_res.json()["dob"] == "2004-05-15"
