import io
from typing import List, Optional
from datetime import date, datetime, time
from calendar import monthrange
from pymongo.database import Database
from fastapi import HTTPException
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.db.database import clean_doc, clean_docs, new_id, parse_date, parse_time, to_mongo
from app.modules.staff.models import Staff
from app.modules.staff.models_attendance import StaffAttendance, StaffPreference
from app.modules.staff.schemas_attendance import StaffPreferenceCreate


def _get_staff_obj(db: Database, staff_id) -> Staff:
    staff = clean_doc(db["staff"].find_one({"id": str(staff_id)}))
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    return staff


def _get_preference(db: Database, staff_id) -> Optional[StaffPreference]:
    return clean_doc(db["staff_preferences"].find_one({"staff_id": str(staff_id)}))


def _calc_minutes_late(preference: Optional[StaffPreference], login_dt: datetime) -> int:
    if not preference or not preference.get("preferred_login_time"):
        return 0
    pref_time = parse_time(preference["preferred_login_time"])
    if not pref_time:
        return 0
    login_time_obj = login_dt.time()
    if login_time_obj <= pref_time:
        return 0
    delta = datetime.combine(date.min, login_time_obj) - datetime.combine(date.min, pref_time)
    return int(delta.total_seconds() / 60)


def staff_check_in(db: Database, staff_id, notes: Optional[str] = None) -> StaffAttendance:
    _auto_mark_absentees(db)

    _get_staff_obj(db, staff_id)
    sid = str(staff_id)
    today = date.today()
    today_str = today.isoformat()
    now = datetime.now()

    existing = clean_doc(db["staff_attendance"].find_one({
        "staff_id": sid,
        "date": today_str,
    }))

    if existing:
        if existing.get("login_time"):
            raise HTTPException(status_code=400, detail="Already checked in today")
        if existing.get("status") == "Absent":
            raise HTTPException(status_code=400, detail="Check-in deadline passed (10 min past preferred time)")

    preference = _get_preference(db, sid)
    if preference and preference.get("preferred_login_time"):
        pref_login = parse_time(preference["preferred_login_time"])
        cutoff = datetime.combine(today, pref_login)
        mins_past = int((datetime.now() - cutoff).total_seconds() / 60)
        if mins_past >= 10:
            if not existing:
                db["staff_attendance"].insert_one({
                    "id": new_id(),
                    "staff_id": sid,
                    "date": today_str,
                    "login_time": None,
                    "logout_time": None,
                    "status": "Absent",
                    "minutes_late": 0,
                    "notes": "Auto-marked: no check-in within 10 min of preferred time",
                })
            raise HTTPException(status_code=400, detail="Check-in deadline passed (10 min past preferred time)")

    minutes_late = _calc_minutes_late(preference, now)
    status = "Late" if minutes_late > 0 else "Present"

    if existing:
        db["staff_attendance"].update_one(
            {"id": str(existing["id"])},
            {"$set": {"login_time": now, "status": status, "minutes_late": minutes_late}},
        )
        return clean_doc(db["staff_attendance"].find_one({"id": str(existing["id"])}))

    doc = {
        "id": new_id(),
        "staff_id": sid,
        "date": today_str,
        "login_time": now,
        "logout_time": None,
        "status": status,
        "minutes_late": minutes_late,
        "notes": notes,
    }
    db["staff_attendance"].insert_one(doc)
    return clean_doc(doc)


def staff_check_out(db: Database, staff_id) -> StaffAttendance:
    _auto_mark_absentees(db)

    _get_staff_obj(db, staff_id)
    sid = str(staff_id)
    today = date.today()
    today_str = today.isoformat()
    now = datetime.now()

    preference = _get_preference(db, sid)
    if preference and preference.get("preferred_logout_time"):
        pref_logout = parse_time(preference["preferred_logout_time"])
        logout_cutoff = datetime.combine(today, pref_logout)
        mins_past = int((now - logout_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            raise HTTPException(status_code=400, detail="Check-out deadline passed (10 min past preferred time). Try again tomorrow.")

    existing = clean_doc(db["staff_attendance"].find_one({
        "staff_id": sid,
        "date": today_str,
    }))

    if existing and existing.get("logout_time"):
        raise HTTPException(status_code=400, detail="Already checked out today")

    if existing:
        db["staff_attendance"].update_one(
            {"id": str(existing["id"])},
            {"$set": {"logout_time": now, "status": "Present"}},
        )
        return clean_doc(db["staff_attendance"].find_one({"id": str(existing["id"])}))

    doc = {
        "id": new_id(),
        "staff_id": sid,
        "date": today_str,
        "login_time": None,
        "logout_time": now,
        "status": "Present",
        "minutes_late": 0,
        "notes": "Checked out without check-in",
    }
    db["staff_attendance"].insert_one(doc)
    return clean_doc(doc)


def _auto_mark_absentees(db: Database):
    today = date.today()
    today_str = today.isoformat()
    now = datetime.now()
    now_time = now.time()
    all_staff = clean_docs(list(db["staff"].find()))

    for s in all_staff:
        sid = str(s["id"])
        pref = _get_preference(db, sid)
        if not pref:
            continue

        existing = clean_doc(db["staff_attendance"].find_one({
            "staff_id": sid,
            "date": today_str,
        }))

        pref_login = parse_time(pref.get("preferred_login_time"))
        pref_logout = parse_time(pref.get("preferred_logout_time"))

        if not existing:
            if pref_login:
                cutoff = datetime.combine(today, pref_login)
                if now > cutoff:
                    mins_past = int((now - cutoff).total_seconds() / 60)
                    if mins_past >= 10:
                        db["staff_attendance"].insert_one({
                            "id": new_id(),
                            "staff_id": sid,
                            "date": today_str,
                            "login_time": None,
                            "logout_time": None,
                            "status": "Absent",
                            "minutes_late": 0,
                            "notes": "Auto-marked: no check-in within 10 min of preferred time",
                        })
            continue

        if existing and not existing.get("logout_time") and pref_logout:
            if now_time >= pref_logout:
                mins_past = int(
                    (datetime.combine(today, now_time) - datetime.combine(today, pref_logout)).total_seconds() / 60
                )
                if mins_past >= 10:
                    db["staff_attendance"].update_one(
                        {"id": str(existing["id"])},
                        {"$set": {"logout_time": datetime.combine(today, pref_logout)}},
                    )


def get_today_staff_attendance(db: Database) -> List[dict]:
    today = date.today()
    today_str = today.isoformat()
    _auto_mark_absentees(db)

    records = clean_docs(list(db["staff_attendance"].find({"date": today_str})))
    all_staff = clean_docs(list(db["staff"].find()))
    user_ids = [str(s["user_id"]) for s in all_staff if s.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}
    staff_map = {str(s["id"]): s for s in all_staff}

    attended_staff_ids = {str(r["staff_id"]) for r in records}
    result = []

    seen_staff_ids = set()
    for r in records:
        sid = str(r["staff_id"])
        if sid in seen_staff_ids:
            continue
        seen_staff_ids.add(sid)
        staff = staff_map.get(sid)
        u = users_map.get(str(staff.get("user_id"))) if staff else None
        name = f"{u.first_name} {u.last_name}" if u else ""
        pref = _get_preference(db, sid)
        can_checkin, can_checkout = _get_deadline_flags(today, pref, r)
        result.append({
            "id": str(r["id"]),
            "staff_id": sid,
            "staff_name": name,
            "date": str(r["date"]),
            "login_time": r["login_time"].strftime("%H:%M:%S") if r.get("login_time") else None,
            "logout_time": r["logout_time"].strftime("%H:%M:%S") if r.get("logout_time") else None,
            "status": r["status"],
            "minutes_late": r.get("minutes_late", 0),
            "can_checkin": can_checkin,
            "can_checkout": can_checkout,
        })

    for s in all_staff:
        sid = str(s["id"])
        if sid not in attended_staff_ids:
            u = users_map.get(str(s.get("user_id")))
            name = f"{u.first_name} {u.last_name}" if u else "Unknown"
            pref = _get_preference(db, sid)
            can_checkin, can_checkout = _get_deadline_flags(today, pref, None)
            result.append({
                "id": None,
                "staff_id": sid,
                "staff_name": name,
                "date": today_str,
                "login_time": None,
                "logout_time": None,
                "status": "Absent",
                "minutes_late": 0,
                "can_checkin": can_checkin,
                "can_checkout": can_checkout,
            })

    return result


def _get_deadline_flags(today, pref, existing):
    now = datetime.now()
    can_checkin = True
    can_checkout = False

    if not pref:
        return (True, bool(existing and not existing.get("logout_time")) if existing else False)

    pref_login = parse_time(pref.get("preferred_login_time"))
    pref_logout = parse_time(pref.get("preferred_logout_time"))
    login_cutoff = datetime.combine(today, pref_login) if pref_login else None
    logout_cutoff = datetime.combine(today, pref_logout) if pref_logout else None

    if login_cutoff and now > login_cutoff:
        mins_past = int((now - login_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            can_checkin = False
            can_checkout = True

    if logout_cutoff and now > logout_cutoff:
        mins_past = int((now - logout_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            can_checkout = False

    if existing and existing.get("login_time"):
        can_checkin = False
        if not existing.get("logout_time") and logout_cutoff:
            can_checkout = now <= logout_cutoff or int((now - logout_cutoff).total_seconds() / 60) < 10

    if existing and existing.get("logout_time"):
        can_checkout = False

    return (can_checkin, can_checkout)


def get_staff_attendance_history(db: Database, staff_id, days: int = 30) -> List[StaffAttendance]:
    return clean_docs(list(
        db["staff_attendance"].find({"staff_id": str(staff_id)}).sort("date", -1).limit(days)
    ))


def set_staff_preference(db: Database, preference_in: StaffPreferenceCreate, updated_by=None) -> StaffPreference:
    _get_staff_obj(db, preference_in.staff_id)
    sid = str(preference_in.staff_id)

    existing = _get_preference(db, sid)
    if existing:
        update_fields = to_mongo({
            "preferred_login_time": preference_in.preferred_login_time,
            "preferred_logout_time": preference_in.preferred_logout_time,
            "updated_at": datetime.utcnow(),
        })
        if updated_by:
            update_fields["updated_by"] = str(updated_by)
        db["staff_preferences"].update_one({"id": str(existing["id"])}, {"$set": update_fields})
        return _get_preference(db, sid)

    doc = to_mongo({
        "id": new_id(),
        "staff_id": sid,
        "preferred_login_time": preference_in.preferred_login_time,
        "preferred_logout_time": preference_in.preferred_logout_time,
        "updated_by": str(updated_by) if updated_by else None,
        "updated_at": datetime.utcnow(),
    })
    db["staff_preferences"].insert_one(doc)
    return clean_doc(doc)


def get_staff_preference(db: Database, staff_id) -> Optional[StaffPreference]:
    return _get_preference(db, staff_id)


def get_monthly_attendance_report(db: Database, year: int, month: int) -> List[dict]:
    all_staff = clean_docs(list(db["staff"].find()))
    user_ids = [str(s["user_id"]) for s in all_staff if s.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}

    _, last_day = monthrange(year, month)
    start_str = date(year, month, 1).isoformat()
    end_str = date(year, month, last_day).isoformat()

    result = []
    for s in all_staff:
        u = users_map.get(str(s.get("user_id")))
        name = f"{u.first_name} {u.last_name}" if u else "Unknown"
        records = clean_docs(list(
            db["staff_attendance"].find({
                "staff_id": str(s["id"]),
                "date": {"$gte": start_str, "$lte": end_str},
            }).sort("date", 1)
        ))

        daily_data = {}
        for r in records:
            d_obj = parse_date(r.get("date"))
            if d_obj:
                daily_data[d_obj.day] = r

        present = 0
        absent = 0
        halfday = 0
        details = []

        for day in range(1, last_day + 1):
            day_date = date(year, month, day)
            if day_date.weekday() >= 5:
                continue

            rec = daily_data.get(day)
            status = "Absent"
            login_time = None
            logout_time = None

            if rec:
                if rec.get("logout_time"):
                    status = "Present"
                    present += 1
                    login_time = rec.get("login_time")
                    logout_time = rec.get("logout_time")
                elif rec.get("login_time") and not rec.get("logout_time"):
                    status = "Half-Day"
                    halfday += 1
                    login_time = rec.get("login_time")
                    if rec.get("status") == "Half-Day":
                        logout_time = rec.get("login_time")
                else:
                    absent += 1

            details.append({
                "id": str(rec["id"]) if rec else None,
                "day": day,
                "date": day_date,
                "weekday": day_date.strftime("%A"),
                "status": status,
                "login_time": login_time.strftime("%H:%M:%S") if login_time else None,
                "logout_time": logout_time.strftime("%H:%M:%S") if logout_time else None,
                "minutes_late": rec.get("minutes_late", 0) if rec else 0,
            })

        result.append({
            "staff_id": str(s["id"]),
            "staff_name": name,
            "daily_entries": details,
            "present": present,
            "absent": absent,
            "halfday": halfday,
        })

    return result


def generate_attendance_excel(db: Database, year: int, month: int) -> io.BytesIO:
    report_data = get_monthly_attendance_report(db, year, month)
    _, last_day = monthrange(year, month)

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"
    month_name = datetime(year, month, 1).strftime("%B %Y")

    header_font = Font(name="Calibri", bold=True, size=11, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    weekend_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    present_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    absent_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    halfday_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=last_day + 4)
    title_cell = ws.cell(row=1, column=1, value=f"Staff Attendance Report - {month_name}")
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    title_cell.alignment = Alignment(horizontal="center")
    ws.row_dimensions[1].height = 30

    headers = ["S.No", "Staff Name"] + [str(d) for d in range(1, last_day + 1)] + ["Present", "Absent", "Half-Day"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws.row_dimensions[2].height = 22

    for idx, entry in enumerate(report_data, 1):
        row = idx + 2
        ws.cell(row=row, column=1, value=idx).border = thin_border
        ws.cell(row=row, column=2, value=entry["staff_name"]).border = thin_border

        entries_by_day = {e["day"]: e for e in (entry.get("daily_entries") or [])}
        for day in range(1, last_day + 1):
            col = day + 2
            e = entries_by_day.get(day)
            status = e["status"] if e else "Absent"
            cell = ws.cell(row=row, column=col, value=status)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")
            if status == "Weekend":
                cell.fill = weekend_fill
            elif status == "Present":
                cell.fill = present_fill
                cell.value = "P"
            elif status == "Absent":
                cell.fill = absent_fill
                cell.value = "A"
            elif status == "Half-Day":
                cell.fill = halfday_fill
                cell.value = "H"
        for col_offset, val in [(last_day + 3, entry["present"]), (last_day + 4, entry["absent"]), (last_day + 5, entry["halfday"])]:
            cell = ws.cell(row=row, column=col_offset, value=val)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")

    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 28
    for day in range(1, last_day + 1):
        ws.column_dimensions[get_column_letter(day + 2)].width = 6
    ws.column_dimensions[get_column_letter(last_day + 3)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 4)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 5)].width = 10

    ws2 = wb.create_sheet("Details")
    ws2.merge_cells(start_row=1, start_column=1, end_row=1, end_column=7)
    t2 = ws2.cell(row=1, column=1, value=f"Detailed Attendance - {month_name}")
    t2.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    t2.alignment = Alignment(horizontal="center")
    ws2.row_dimensions[1].height = 30

    detail_headers = ["S.No", "Staff Name", "Date", "Day", "Check-In", "Check-Out", "Status"]
    for col, h in enumerate(detail_headers, 1):
        cell = ws2.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws2.row_dimensions[2].height = 22

    row_num = 3
    for entry in report_data:
        entries_by_day = {e["day"]: e for e in (entry.get("daily_entries") or [])}
        for day in range(1, last_day + 1):
            e = entries_by_day.get(day)
            if not e or e.get("status") == "Weekend":
                continue
            status = e["status"]
            day_date = date(year, month, day)
            login_str = e.get("login_time") or ""
            logout_str = e.get("logout_time") or ""

            ws2.cell(row=row_num, column=1, value=row_num - 2).border = thin_border
            ws2.cell(row=row_num, column=2, value=entry["staff_name"]).border = thin_border
            ws2.cell(row=row_num, column=3, value=str(day_date)).border = thin_border
            ws2.cell(row=row_num, column=4, value=day_date.strftime("%A")).border = thin_border
            ws2.cell(row=row_num, column=5, value=login_str).border = thin_border
            ws2.cell(row=row_num, column=6, value=logout_str).border = thin_border
            cell7 = ws2.cell(row=row_num, column=7, value=status)
            cell7.border = thin_border
            cell7.alignment = Alignment(horizontal="center")
            if status == "Present":
                cell7.fill = present_fill
            elif status == "Absent":
                cell7.fill = absent_fill
            elif status == "Half-Day":
                cell7.fill = halfday_fill
            row_num += 1

    ws2.column_dimensions["A"].width = 6
    ws2.column_dimensions["B"].width = 28
    ws2.column_dimensions["C"].width = 14
    ws2.column_dimensions["D"].width = 12
    ws2.column_dimensions["E"].width = 12
    ws2.column_dimensions["F"].width = 12
    ws2.column_dimensions["G"].width = 12

    ws.freeze_panes = "C3"
    ws2.freeze_panes = "C3"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def generate_attendance_excel_from_data(db, report_data, year, month):
    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"

    _, last_day = monthrange(year, month)
    month_name = datetime(year, month, 1).strftime("%B %Y")

    header_font = Font(name="Calibri", bold=True, size=11, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    weekend_fill = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    present_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    absent_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    halfday_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=last_day + 4)
    title_cell = ws.cell(row=1, column=1, value=f"Staff Attendance Report - {month_name}")
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    title_cell.alignment = Alignment(horizontal="center")
    ws.row_dimensions[1].height = 30

    headers = ["S.No", "Staff Name"] + [str(d) for d in range(1, last_day + 1)] + ["Present", "Absent", "Half-Day"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws.row_dimensions[2].height = 22

    for idx, entry in enumerate(report_data, 1):
        row = idx + 2
        ws.cell(row=row, column=1, value=idx).border = thin_border
        ws.cell(row=row, column=2, value=entry["staff_name"]).border = thin_border

        entries_by_day = {e["day"]: e for e in (entry.get("daily_entries") or [])}
        for day in range(1, last_day + 1):
            col = day + 2
            e = entries_by_day.get(day)
            status = e["status"] if e else "Absent"
            cell = ws.cell(row=row, column=col, value=status)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")
            if status == "Weekend":
                cell.fill = weekend_fill
            elif status == "Present":
                cell.fill = present_fill
                cell.value = "P"
            elif status == "Absent":
                cell.fill = absent_fill
                cell.value = "A"
            elif status == "Half-Day":
                cell.fill = halfday_fill
                cell.value = "H"
        for col_offset, val in [(last_day + 3, entry["present"]), (last_day + 4, entry["absent"]), (last_day + 5, entry["halfday"])]:
            cell = ws.cell(row=row, column=col_offset, value=val)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")

    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 28
    for day in range(1, last_day + 1):
        ws.column_dimensions[get_column_letter(day + 2)].width = 6
    ws.column_dimensions[get_column_letter(last_day + 3)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 4)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 5)].width = 10

    ws.freeze_panes = "C3"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def manual_update_attendance(db: Database, attendance_id, update_data):
    aid = str(attendance_id)
    record = clean_doc(db["staff_attendance"].find_one({"id": aid}))
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    updates = {}
    if update_data.status is not None:
        updates["status"] = update_data.status
    if update_data.login_time is not None:
        try:
            updates["login_time"] = datetime.fromisoformat(update_data.login_time)
        except (ValueError, TypeError):
            raise HTTPException(status_code=400, detail="Invalid login_time format")
    if update_data.logout_time is not None:
        try:
            updates["logout_time"] = datetime.fromisoformat(update_data.logout_time)
        except (ValueError, TypeError):
            raise HTTPException(status_code=400, detail="Invalid logout_time format")
    if update_data.notes is not None:
        updates["notes"] = update_data.notes

    if updates:
        db["staff_attendance"].update_one({"id": aid}, {"$set": updates})
    return clean_doc(db["staff_attendance"].find_one({"id": aid}))


def get_batch_monthly_report(db: Database, batch_id, year: int, month: int):
    bid = str(batch_id)
    batch = clean_doc(db["batches"].find_one({"id": bid}))
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    _, last_day = monthrange(year, month)
    student_ids = [str(sid) for sid in (batch.get("student_ids") or [])]
    students = clean_docs(list(db["students"].find({"id": {"$in": student_ids}}))) if student_ids else []
    user_ids = [str(st["user_id"]) for st in students if st.get("user_id")]
    users_map = {
        str(u["id"]): u
        for u in clean_docs(list(db["users"].find({"id": {"$in": user_ids}})))
    } if user_ids else {}

    start_str = date(year, month, 1).isoformat()
    end_str = date(year, month, last_day).isoformat()

    result = []
    for student in students:
        u = users_map.get(str(student.get("user_id")))
        name = student.get("name") or (
            f"{u.first_name} {u.last_name}".strip() if u else "Unknown"
        )

        records = clean_docs(list(
            db["attendance"].find({
                "student_id": str(student["id"]),
                "batch_id": bid,
                "date": {"$gte": start_str, "$lte": end_str},
            }).sort("date", 1)
        ))

        records_by_day = {}
        for r in records:
            d_obj = parse_date(r.get("date"))
            if d_obj:
                records_by_day[d_obj.day] = r

        daily_entries = []
        daily_status = {}
        present = 0
        absent = 0
        halfday = 0

        for day in range(1, last_day + 1):
            day_date = date(year, month, day)
            if day_date.weekday() >= 5:
                continue

            rec = records_by_day.get(day)
            status = "Absent"
            if rec:
                status = rec["status"]
                if status == "PRESENT":
                    present += 1
                elif status == "ABSENT":
                    absent += 1
                elif status == "HALF_DAY":
                    halfday += 1

            daily_entries.append({
                "day": day,
                "date": day_date,
                "weekday": day_date.strftime("%A"),
                "status": status,
            })
            daily_status[day] = status

        result.append({
            "student_id": str(student["id"]),
            "student_name": name,
            "daily_entries": daily_entries,
            "daily_status": daily_status,
            "present": present,
            "absent": absent,
            "halfday": halfday,
        })

    return result


def generate_batch_excel(db: Database, batch_id, year: int, month: int):
    report_data = get_batch_monthly_report(db, batch_id, year, month)
    batch = clean_doc(db["batches"].find_one({"id": str(batch_id)}))
    _, last_day = monthrange(year, month)

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"

    batch_name = batch["name"] if batch else "Unknown"
    month_name = datetime(year, month, 1).strftime("%B %Y")

    header_font = Font(name="Calibri", bold=True, size=11, color="FFFFFF")
    header_fill = PatternFill(start_color="4F46E5", end_color="4F46E5", fill_type="solid")
    present_fill = PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid")
    absent_fill = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    halfday_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    thin_border = Border(
        left=Side(style="thin", color="E2E8F0"),
        right=Side(style="thin", color="E2E8F0"),
        top=Side(style="thin", color="E2E8F0"),
        bottom=Side(style="thin", color="E2E8F0"),
    )

    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=last_day + 5)
    title_cell = ws.cell(row=1, column=1, value=f"Batch Attendance Report - {batch_name} - {month_name}")
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    title_cell.alignment = Alignment(horizontal="center")
    ws.row_dimensions[1].height = 30

    headers = ["S.No", "Student Name"] + [str(d) for d in range(1, last_day + 1)] + ["Present", "Absent", "Half-Day"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws.row_dimensions[2].height = 22

    for idx, entry in enumerate(report_data, 1):
        row = idx + 2
        ws.cell(row=row, column=1, value=idx).border = thin_border
        ws.cell(row=row, column=2, value=entry["student_name"]).border = thin_border
        for day in range(1, last_day + 1):
            col = day + 2
            status = entry["daily_status"].get(day, "")
            cell = ws.cell(row=row, column=col, value=status)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")
            if status == "Absent" or not status:
                cell.fill = absent_fill
                cell.value = "A"
            elif status == "PRESENT":
                cell.fill = present_fill
                cell.value = "P"
            elif status == "ABSENT":
                cell.fill = absent_fill
                cell.value = "A"
            elif status == "HALF_DAY":
                cell.fill = halfday_fill
                cell.value = "H"
            elif status == "LATE":
                cell.fill = PatternFill(start_color="DBEAFE", end_color="DBEAFE", fill_type="solid")
                cell.value = "L"
            elif status == "OD":
                cell.fill = PatternFill(start_color="F3E8FF", end_color="F3E8FF", fill_type="solid")
                cell.value = "O"
        for col_offset, val in [(last_day + 3, entry["present"]), (last_day + 4, entry["absent"]), (last_day + 5, entry["halfday"])]:
            cell = ws.cell(row=row, column=col_offset, value=val)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")

    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 28
    for day in range(1, last_day + 1):
        ws.column_dimensions[get_column_letter(day + 2)].width = 6
    ws.column_dimensions[get_column_letter(last_day + 3)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 4)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 5)].width = 10

    ws2 = wb.create_sheet("Details")
    ws2.merge_cells(start_row=1, start_column=1, end_row=1, end_column=6)
    t2 = ws2.cell(row=1, column=1, value=f"Detailed Attendance - {batch_name} - {month_name}")
    t2.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    t2.alignment = Alignment(horizontal="center")
    ws2.row_dimensions[1].height = 30

    detail_headers = ["S.No", "Student Name", "Date", "Day", "Status", "Notes"]
    for col, h in enumerate(detail_headers, 1):
        cell = ws2.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws2.row_dimensions[2].height = 22

    row_num = 3
    for entry in report_data:
        for day in range(1, last_day + 1):
            status = entry["daily_status"].get(day, "Absent")
            if status == "Absent" or not status:
                continue
            day_date = date(year, month, day)
            weekday_name = day_date.strftime("%A")
            if weekday_name in ("Saturday", "Sunday"):
                continue

            ws2.cell(row=row_num, column=1, value=row_num - 2).border = thin_border
            ws2.cell(row=row_num, column=2, value=entry["student_name"]).border = thin_border
            ws2.cell(row=row_num, column=3, value=str(day_date)).border = thin_border
            ws2.cell(row=row_num, column=4, value=weekday_name).border = thin_border
            ws2.cell(row=row_num, column=5, value=status).border = thin_border
            ws2.cell(row=row_num, column=6, value="").border = thin_border
            row_num += 1

    ws2.column_dimensions["A"].width = 6
    ws2.column_dimensions["B"].width = 28
    ws2.column_dimensions["C"].width = 14
    ws2.column_dimensions["D"].width = 12
    ws2.column_dimensions["E"].width = 14
    ws2.column_dimensions["F"].width = 30

    ws.freeze_panes = "C3"
    ws2.freeze_panes = "C3"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output
