import uuid
from datetime import datetime, date
import pytest
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.database import get_db
from app.api.dependencies import get_current_user
from app.modules.auth.models import Role, User
from app.modules.counseling.router import router as counseling_router

test_app = FastAPI()
test_app.include_router(counseling_router, prefix="/api/v1/counseling")


@pytest.fixture()
def test_db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(test_db):
    def override_get_db():
        try:
            yield test_db
        finally:
            pass

    def override_get_current_user(authorization: str | None = Header(default=None)):
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Not authenticated",
            )
        user_id_str = authorization.removeprefix("Bearer ").strip()
        user = test_db.query(User).filter(User.id == uuid.UUID(user_id_str)).first()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid user",
            )
        return user

    test_app.dependency_overrides[get_db] = override_get_db
    test_app.dependency_overrides[get_current_user] = override_get_current_user
    with TestClient(test_app) as c:
        yield c
    test_app.dependency_overrides.clear()


def _create_user_with_role(db, role_name: str, email: str) -> dict:
    role = db.query(Role).filter(Role.name == role_name).first()
    if not role:
        role = Role(name=role_name, permissions=[])
        db.add(role)
        db.commit()
        db.refresh(role)

    user = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password="hashed-test-password",
        first_name=role_name,
        last_name="User",
        is_active=True,
        role_id=role.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"Authorization": f"Bearer {user.id}"}


def test_public_counseling_enquire_success_and_unique_ids(client):
    res1 = client.post(
        "/api/v1/counseling/enquire",
        json={
            "full_name": "Arun Kumar",
            "email": "Arun.Kumar@Example.com",
            "phone": "+91 98765 43210",
        },
    )
    assert res1.status_code == 200
    d1 = res1.json()
    assert d1["enquiry_no"].startswith(f"ZH-CNS-{datetime.utcnow().year}-")
    assert d1["full_name"] == "Arun Kumar"
    assert d1["email"] == "arun.kumar@example.com"
    assert d1["phone"] == "+91 98765 43210"
    assert d1["status"] == "New"
    assert "created_at" in d1

    res2 = client.post(
        "/api/v1/counseling/enquire",
        json={
            "full_name": "Priya Devi",
            "email": "priya@example.com",
            "phone": "9876543211",
        },
    )
    assert res2.status_code == 200
    d2 = res2.json()
    assert d2["enquiry_no"] != d1["enquiry_no"]


def test_public_counseling_enquire_validation_errors(client):
    # Invalid email
    r1 = client.post(
        "/api/v1/counseling/enquire",
        json={"full_name": "Arun Kumar", "email": "not-an-email", "phone": "9876543210"},
    )
    assert r1.status_code == 422

    # Short name
    r2 = client.post(
        "/api/v1/counseling/enquire",
        json={"full_name": "A", "email": "a@example.com", "phone": "9876543210"},
    )
    assert r2.status_code == 422

    # Invalid phone (too short)
    r3 = client.post(
        "/api/v1/counseling/enquire",
        json={"full_name": "Arun Kumar", "email": "a@example.com", "phone": "12345"},
    )
    assert r3.status_code == 422


def test_counseling_rbac_admin_hr_allowed_others_denied(client, test_db):
    admin_headers = _create_user_with_role(test_db, "Admin", "admin@test.com")
    hr_headers = _create_user_with_role(test_db, "HR", "hr@test.com")
    student_headers = _create_user_with_role(test_db, "Student", "student@test.com")
    staff_headers = _create_user_with_role(test_db, "Staff", "staff@test.com")

    # Unauthenticated
    assert client.get("/api/v1/counseling/").status_code == 401

    # Non-Admin / Non-HR roles denied
    assert client.get("/api/v1/counseling/", headers=student_headers).status_code == 403
    assert client.get("/api/v1/counseling/", headers=staff_headers).status_code == 403

    # Admin and HR allowed
    assert client.get("/api/v1/counseling/", headers=admin_headers).status_code == 200
    assert client.get("/api/v1/counseling/", headers=hr_headers).status_code == 200


def test_counseling_list_search_filter_pagination_update_delete(client, test_db):
    admin_headers = _create_user_with_role(test_db, "Admin", "admin2@test.com")
    hr_headers = _create_user_with_role(test_db, "HR", "hr2@test.com")

    # Create 3 enquiries
    created = []
    for name, email, phone in [
        ("Karthik Raja", "karthik@example.com", "9000000001"),
        ("Divya Bharathi", "divya@example.com", "9000000002"),
        ("Suresh Babu", "suresh@example.com", "9000000003"),
    ]:
        r = client.post(
            "/api/v1/counseling/enquire",
            json={"full_name": name, "email": email, "phone": phone},
        )
        assert r.status_code == 200
        created.append(r.json())

    # Pagination check (page_size=2)
    page1 = client.get("/api/v1/counseling/?page=1&page_size=2", headers=hr_headers)
    assert page1.status_code == 200
    p1_data = page1.json()
    assert p1_data["total"] == 3
    assert p1_data["total_pages"] == 2
    assert len(p1_data["items"]) == 2
    assert p1_data["stats"]["total"] == 3
    assert p1_data["stats"]["New"] == 3

    # Update status via HR across all allowed statuses
    target_id = created[0]["id"]
    for st in [
        "Contacted",
        "Follow-up Required",
        "Counseling Completed",
        "Converted to Admission",
        "Closed",
    ]:
        upd = client.patch(
            f"/api/v1/counseling/{target_id}",
            json={"status": st, "notes": f"Moved to {st}"},
            headers=hr_headers,
        )
        assert upd.status_code == 200
        assert upd.json()["status"] == st
        assert upd.json()["notes"] == f"Moved to {st}"

    # Invalid status rejected
    bad_upd = client.patch(
        f"/api/v1/counseling/{target_id}",
        json={"status": "InvalidStatus"},
        headers=admin_headers,
    )
    assert bad_upd.status_code == 422

    # Search by name, email, phone
    s_name = client.get("/api/v1/counseling/?search=Divya", headers=admin_headers).json()
    assert s_name["total"] == 1
    assert s_name["items"][0]["email"] == "divya@example.com"

    s_phone = client.get("/api/v1/counseling/?search=9000000003", headers=hr_headers).json()
    assert s_phone["total"] == 1
    assert s_phone["items"][0]["full_name"] == "Suresh Babu"

    # Filter by status
    f_closed = client.get("/api/v1/counseling/?status=Closed", headers=admin_headers).json()
    assert f_closed["total"] == 1
    assert f_closed["items"][0]["id"] == target_id

    # Filter by today's date
    today_str = date.today().isoformat()
    f_date = client.get(f"/api/v1/counseling/?date_filter={today_str}", headers=admin_headers).json()
    assert f_date["total"] == 3

    # Get single detail
    detail = client.get(f"/api/v1/counseling/{target_id}", headers=hr_headers)
    assert detail.status_code == 200
    assert detail.json()["id"] == target_id

    # Delete via Admin
    del_res = client.delete(f"/api/v1/counseling/{target_id}", headers=admin_headers)
    assert del_res.status_code == 200
    assert client.get(f"/api/v1/counseling/{target_id}", headers=admin_headers).status_code == 404
