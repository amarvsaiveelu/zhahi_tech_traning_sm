import mongomock
import pytest
from fastapi import FastAPI, Header, HTTPException, status
from fastapi.testclient import TestClient

from app.db.database import get_db, new_id
from app.api.dependencies import get_current_user
from app.modules.auth.services import get_or_create_role, get_user_by_email
from app.modules.batches.router import router as batches_router

test_app = FastAPI()
test_app.include_router(batches_router, prefix="/api/v1/batches")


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

    def override_get_current_user(x_test_user: str = Header(default="admin@test.com")):
        user = get_user_by_email(test_db, x_test_user)
        if not user:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Test user not found")
        return user

    test_app.dependency_overrides[get_db] = override_get_db
    test_app.dependency_overrides[get_current_user] = override_get_current_user
    with TestClient(test_app) as c:
        yield c
    test_app.dependency_overrides.clear()


def _create_user(db, email: str, role_name: str):
    role = get_or_create_role(db, role_name, permissions=["*"] if role_name == "Admin" else [])
    db["users"].insert_one({
        "id": new_id(),
        "email": email,
        "hashed_password": "x",
        "first_name": role_name,
        "last_name": "User",
        "is_active": True,
        "role_id": role["id"],
    })
    return {"x-test-user": email}


def test_default_venues_and_admin_hr_crud(client, test_db):
    admin_headers = _create_user(test_db, "admin@test.com", "Admin")
    hr_headers = _create_user(test_db, "hr@test.com", "HR")
    staff_headers = _create_user(test_db, "staff@test.com", "Trainer")

    # Default venues should be Zhahi, LD, MR
    res = client.get("/api/v1/batches/venues", headers=staff_headers)
    assert res.status_code == 200
    assert [v["name"] for v in res.json()] == ["Zhahi", "LD", "MR"]

    # Non-Admin / non-HR cannot add or update
    res = client.post("/api/v1/batches/venues", json={"name": "NewCampus"}, headers=staff_headers)
    assert res.status_code == 403

    # HR can add a venue
    res = client.post("/api/v1/batches/venues", json={"name": "Chennai"}, headers=hr_headers)
    assert res.status_code == 200
    created_id = res.json()["id"]
    assert res.json()["name"] == "Chennai"

    # Duplicate venue rejected
    res = client.post("/api/v1/batches/venues", json={"name": "zhahi"}, headers=admin_headers)
    assert res.status_code == 400

    # Admin can update a venue
    res = client.put(f"/api/v1/batches/venues/{created_id}", json={"name": "Chennai Campus"}, headers=admin_headers)
    assert res.status_code == 200
    assert res.json()["name"] == "Chennai Campus"

    # HR can update a venue too
    res = client.put(f"/api/v1/batches/venues/{created_id}", json={"name": "Chennai Hub"}, headers=hr_headers)
    assert res.status_code == 200
    assert res.json()["name"] == "Chennai Hub"
