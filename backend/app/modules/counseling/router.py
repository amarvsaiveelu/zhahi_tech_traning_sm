import math
import re
import uuid
from datetime import datetime, date, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database

from app.api.dependencies import require_roles
from app.db.database import clean_doc, clean_docs, get_db, new_id
from app.modules.auth.models import User
from app.modules.counseling import schemas

router = APIRouter()


def _generate_unique_enquiry_no(db: Database) -> str:
    year = datetime.utcnow().year
    prefix = f"ZH-CNS-{year}-"
    last_record = db["counseling_enquiries"].find_one(
        {"enquiry_no": {"$regex": f"^{re.escape(prefix)}"}},
        sort=[("enquiry_no", -1)],
    )
    next_num = 1001
    if last_record and last_record.get("enquiry_no"):
        try:
            next_num = int(last_record["enquiry_no"].split("-")[-1]) + 1
        except ValueError:
            next_num = db["counseling_enquiries"].count_documents({}) + 1001

    candidate = f"{prefix}{next_num}"
    while db["counseling_enquiries"].find_one({"enquiry_no": candidate}):
        next_num += 1
        candidate = f"{prefix}{next_num}"
    return candidate


@router.post("/enquire", response_model=schemas.CounselingOut)
def create_counseling_enquiry(
    payload: schemas.CounselingCreate,
    db: Database = Depends(get_db),
):
    enquiry_no = _generate_unique_enquiry_no(db)
    now = datetime.utcnow()
    doc = {
        "id": new_id(),
        "enquiry_no": enquiry_no,
        "full_name": payload.full_name,
        "email": str(payload.email).strip().lower(),
        "phone": payload.phone,
        "status": "New",
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    db["counseling_enquiries"].insert_one(doc)
    return clean_doc(doc)


@router.get("/", response_model=schemas.CounselingPaginatedOut)
def list_counseling_enquiries(
    search: Optional[str] = None,
    status: Optional[str] = None,
    date_filter: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    query: dict = {}

    if status and status != "ALL":
        query["status"] = status

    if date_filter:
        try:
            parsed_date = date.fromisoformat(date_filter)
            start_dt = datetime.combine(parsed_date, datetime.min.time())
            end_dt = start_dt + timedelta(days=1)
            query["created_at"] = {"$gte": start_dt, "$lt": end_dt}
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")

    if search and search.strip():
        regex = {"$regex": re.escape(search.strip()), "$options": "i"}
        query["$or"] = [
            {"full_name": regex},
            {"email": regex},
            {"phone": regex},
            {"enquiry_no": regex},
        ]

    total = db["counseling_enquiries"].count_documents(query)
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1
    offset = (page - 1) * page_size
    items = clean_docs(list(
        db["counseling_enquiries"].find(query).sort("created_at", -1).skip(offset).limit(page_size)
    ))

    agg = list(db["counseling_enquiries"].aggregate([
        {"$group": {"_id": "$status", "count": {"$sum": 1}}}
    ]))
    counts_map = {row["_id"]: row["count"] for row in agg}
    stats = {
        "total": sum(counts_map.values()),
        "New": counts_map.get("New", 0),
        "Contacted": counts_map.get("Contacted", 0),
        "Follow-up Required": counts_map.get("Follow-up Required", 0),
        "Counseling Completed": counts_map.get("Counseling Completed", 0),
        "Converted to Admission": counts_map.get("Converted to Admission", 0),
        "Closed": counts_map.get("Closed", 0),
    }

    return schemas.CounselingPaginatedOut(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        stats=stats,
    )


@router.get("/{enquiry_id}", response_model=schemas.CounselingOut)
def get_counseling_enquiry(
    enquiry_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    enquiry = clean_doc(db["counseling_enquiries"].find_one({"id": str(enquiry_id)}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")
    return enquiry


@router.patch("/{enquiry_id}", response_model=schemas.CounselingOut)
def update_counseling_enquiry(
    enquiry_id: uuid.UUID,
    payload: schemas.CounselingUpdate,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    eid = str(enquiry_id)
    enquiry = clean_doc(db["counseling_enquiries"].find_one({"id": eid}))
    if not enquiry:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")

    updates: dict = {"updated_at": datetime.utcnow()}
    if payload.full_name is not None:
        updates["full_name"] = payload.full_name
    if payload.email is not None:
        updates["email"] = str(payload.email).strip().lower()
    if payload.phone is not None:
        updates["phone"] = payload.phone
    if payload.status is not None:
        updates["status"] = payload.status
    if payload.notes is not None:
        updates["notes"] = payload.notes

    db["counseling_enquiries"].update_one({"id": eid}, {"$set": updates})
    return clean_doc(db["counseling_enquiries"].find_one({"id": eid}))


@router.delete("/{enquiry_id}")
def delete_counseling_enquiry(
    enquiry_id: uuid.UUID,
    db: Database = Depends(get_db),
    current_user: User = Depends(require_roles(["SuperAdmin", "Admin", "HR"])),
):
    res = db["counseling_enquiries"].delete_one({"id": str(enquiry_id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Counseling enquiry not found")
    return {"message": "Counseling enquiry deleted successfully"}
