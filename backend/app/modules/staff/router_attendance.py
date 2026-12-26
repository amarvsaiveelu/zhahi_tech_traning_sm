from fastapi import APIRouter, Depends, HTTPException, Query
from pymongo.database import Database
from uuid import UUID
from fastapi.responses import StreamingResponse

from app.db.database import clean_doc, get_db
from app.modules.auth.models import User
from app.modules.staff.models import Staff
from app.api.dependencies import get_current_user, require_permissions
from app.modules.staff import schemas_attendance, services_attendance

router = APIRouter()


def _is_admin(user: User) -> bool:
    if not user.role:
        return False
    return user.role.name in ("SuperAdmin", "Admin") or "*" in (user.role.permissions or [])


def _get_staff_for_user(db: Database, user: User) -> Staff:
    staff = clean_doc(db["staff"].find_one({"user_id": str(user.id)}))
    if not staff:
        raise HTTPException(status_code=404, detail="Staff profile not found for this user")
    return staff


@router.post("/check-in")
def check_in(
    *,
    db: Database = Depends(get_db),
    body: schemas_attendance.CheckInRequest,
    current_user: User = Depends(get_current_user)
):
    staff_id = body.staff_id
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        staff_id = staff.id
    record = services_attendance.staff_check_in(db, staff_id=staff_id, notes=body.notes)
    return {
        "message": "Checked in successfully",
        "status": record.status,
        "login_time": record.login_time.strftime("%H:%M:%S") if record.get("login_time") else None,
        "minutes_late": record.get("minutes_late", 0),
    }


@router.post("/check-out")
def check_out(
    *,
    db: Database = Depends(get_db),
    body: schemas_attendance.CheckOutRequest,
    current_user: User = Depends(get_current_user)
):
    staff_id = body.staff_id
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        staff_id = staff.id
    record = services_attendance.staff_check_out(db, staff_id=staff_id)
    return {
        "message": "Checked out successfully",
        "logout_time": record.logout_time.strftime("%H:%M:%S") if record.get("logout_time") else None,
    }


@router.get("/today")
def get_today_attendance(
    *,
    db: Database = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        records = services_attendance.get_today_staff_attendance(db)
        return [r for r in records if str(r.get("staff_id")) == str(staff.id)]
    return services_attendance.get_today_staff_attendance(db)


@router.get("/history/{staff_id}")
def get_attendance_history(
    *,
    db: Database = Depends(get_db),
    staff_id: UUID,
    days: int = 30,
    current_user: User = Depends(get_current_user)
):
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        if str(staff_id) != str(staff.id):
            raise HTTPException(status_code=403, detail="Not authorized")
    records = services_attendance.get_staff_attendance_history(db, staff_id=staff_id, days=days)
    result = []
    for r in records:
        staff = clean_doc(db["staff"].find_one({"id": str(r.staff_id)}))
        name = ""
        if staff and staff.get("user_id"):
            u = clean_doc(db["users"].find_one({"id": str(staff["user_id"])}))
            if u:
                name = f"{u.first_name} {u.last_name}"
        result.append({
            "id": str(r.id),
            "date": str(r.date),
            "login_time": r.login_time.strftime("%H:%M:%S") if r.get("login_time") else None,
            "logout_time": r.logout_time.strftime("%H:%M:%S") if r.get("logout_time") else None,
            "status": r.status,
            "minutes_late": r.get("minutes_late", 0),
            "staff_name": name,
        })
    return result


@router.get("/report")
def get_attendance_report(
    *,
    db: Database = Depends(get_db),
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(get_current_user)
):
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        report = services_attendance.get_monthly_attendance_report(db, year=year, month=month)
        return [r for r in report if str(r.get("staff_id")) == str(staff.id)]
    return services_attendance.get_monthly_attendance_report(db, year=year, month=month)


@router.get("/report/download")
def download_attendance_report(
    *,
    db: Database = Depends(get_db),
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(get_current_user)
):
    if not _is_admin(current_user):
        staff = _get_staff_for_user(db, current_user)
        report = services_attendance.get_monthly_attendance_report(db, year=year, month=month)
        report = [r for r in report if str(r.get("staff_id")) == str(staff.id)]
        excel_bytes = services_attendance.generate_attendance_excel_from_data(db, report, year=year, month=month)
    else:
        excel_bytes = services_attendance.generate_attendance_excel(db, year=year, month=month)
    month_name = f"{year}-{month:02d}"
    return StreamingResponse(
        excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=attendance_report_{month_name}.xlsx"},
    )


@router.post("/preferences", response_model=schemas_attendance.StaffPreferenceResponse)
def set_preference(
    *,
    db: Database = Depends(get_db),
    body: schemas_attendance.StaffPreferenceCreate,
    current_user: User = Depends(require_permissions(["*"]))
):
    return services_attendance.set_staff_preference(db, preference_in=body, updated_by=current_user.id)


@router.get("/preferences/{staff_id}", response_model=schemas_attendance.StaffPreferenceResponse)
def get_preference(
    *,
    db: Database = Depends(get_db),
    staff_id: UUID,
    current_user: User = Depends(require_permissions(["*"]))
):
    pref = services_attendance.get_staff_preference(db, staff_id=staff_id)
    if not pref:
        raise HTTPException(status_code=404, detail="No preference set for this staff")
    return pref


@router.put("/attendance/{id}")
@router.put("/{id}")
def manual_update_attendance(
    *,
    db: Database = Depends(get_db),
    id: UUID,
    body: schemas_attendance.AttendanceUpdate,
    current_user: User = Depends(require_permissions(["*"]))
):
    record = services_attendance.manual_update_attendance(
        db, attendance_id=id, update_data=body
    )
    return {
        "id": str(record.id),
        "staff_id": str(record.staff_id),
        "date": str(record.date),
        "login_time": record.login_time.strftime("%H:%M:%S") if record.get("login_time") else None,
        "logout_time": record.logout_time.strftime("%H:%M:%S") if record.get("logout_time") else None,
        "status": record.status,
        "notes": record.get("notes"),
    }
