import io
from typing import List, Optional
from datetime import date, datetime, time, timedelta
from calendar import monthrange
from sqlalchemy.orm import Session
from fastapi import HTTPException
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

from app.modules.staff.models import Staff
from app.modules.staff.models_attendance import StaffAttendance, StaffPreference
from app.modules.staff.schemas_attendance import (
    StaffAttendanceResponse,
    StaffPreferenceCreate,
)
from app.modules.attendance.models import Attendance
from app.modules.batches.models import Batch


def _get_staff_obj(db: Session, staff_id) -> Staff:
    staff = db.query(Staff).filter(Staff.id == staff_id).first()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    return staff


def _get_preference(db: Session, staff_id) -> Optional[StaffPreference]:
    return db.query(StaffPreference).filter(StaffPreference.staff_id == staff_id).first()


def _calc_minutes_late(preference: Optional[StaffPreference], login_dt: datetime) -> int:
    if not preference or not preference.preferred_login_time:
        return 0
    pref_time = preference.preferred_login_time
    login_time_obj = login_dt.time()
    if login_time_obj <= pref_time:
        return 0
    delta = datetime.combine(date.min, login_time_obj) - datetime.combine(date.min, pref_time)
    return int(delta.total_seconds() / 60)


def staff_check_in(db: Session, staff_id, notes: Optional[str] = None) -> StaffAttendance:
    # Run auto-mark logic first
    _auto_mark_absentees(db)

    staff = _get_staff_obj(db, staff_id)
    today = date.today()
    now = datetime.now()

    existing = db.query(StaffAttendance).filter(
        StaffAttendance.staff_id == staff_id,
        StaffAttendance.date == today,
    ).first()

    if existing:
        if existing.login_time:
            raise HTTPException(status_code=400, detail="Already checked in today")
        if existing.status == "Absent":
            raise HTTPException(status_code=400, detail="Check-in deadline passed (10 min past preferred time)")

    preference = _get_preference(db, staff_id)
    if preference:
        cutoff = datetime.combine(today, preference.preferred_login_time)
        mins_past = int((datetime.now() - cutoff).total_seconds() / 60)
        if mins_past >= 10:
            # Mark as Absent if no record yet
            if not existing:
                absent = StaffAttendance(
                    staff_id=staff_id,
                    date=today,
                    status="Absent",
                    minutes_late=0,
                    notes="Auto-marked: no check-in within 10 min of preferred time",
                )
                db.add(absent)
                db.commit()
            raise HTTPException(status_code=400, detail="Check-in deadline passed (10 min past preferred time)")

    minutes_late = _calc_minutes_late(preference, now)

    status = "Present"
    if minutes_late > 30:
        status = "Late"
    elif minutes_late > 0:
        status = "Late"

    if existing:
        existing.login_time = now
        existing.status = status
        existing.minutes_late = minutes_late
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    attendance = StaffAttendance(
        staff_id=staff_id,
        date=today,
        login_time=now,
        status=status,
        minutes_late=minutes_late,
        notes=notes,
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    return attendance


def staff_check_out(db: Session, staff_id) -> StaffAttendance:
    # Run auto-mark logic first
    _auto_mark_absentees(db)

    staff = _get_staff_obj(db, staff_id)
    today = date.today()
    now = datetime.now()

    # Block check-out if past preferred_logout_time + 10 min
    preference = _get_preference(db, staff_id)
    if preference and preference.preferred_logout_time:
        logout_cutoff = datetime.combine(today, preference.preferred_logout_time)
        mins_past = int((now - logout_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            raise HTTPException(status_code=400, detail="Check-out deadline passed (10 min past preferred time). Try again tomorrow.")

    existing = db.query(StaffAttendance).filter(
        StaffAttendance.staff_id == staff_id,
        StaffAttendance.date == today,
    ).first()

    if existing and existing.logout_time:
        raise HTTPException(status_code=400, detail="Already checked out today")

    if existing:
        existing.logout_time = now
        existing.status = "Present"
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    # Allow check-out without check-in (past login deadline)
    attendance = StaffAttendance(
        staff_id=staff_id,
        date=today,
        logout_time=now,
        status="Present",
        minutes_late=0,
        notes="Checked out without check-in",
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    return attendance


def _auto_mark_absentees(db: Session):
    """Auto-mark staff as Absent if past preferred_login_time + 10 min without check-in.
       Auto-checkout staff if past preferred_logout_time + 10 min without check-out."""
    today = date.today()
    now = datetime.now()
    now_time = now.time()
    all_staff = db.query(Staff).all()

    for s in all_staff:
        pref = _get_preference(db, s.id)
        if not pref:
            continue

        existing = db.query(StaffAttendance).filter(
            StaffAttendance.staff_id == s.id,
            StaffAttendance.date == today,
        ).first()

        # Auto-mark Absent if no check-in past preferred_login_time + 10 min
        if not existing:
            cutoff = datetime.combine(today, pref.preferred_login_time)
            if now > cutoff:
                mins_past = int((now - cutoff).total_seconds() / 60)
                if mins_past >= 10:
                    absent = StaffAttendance(
                        staff_id=s.id,
                        date=today,
                        status="Absent",
                        minutes_late=0,
                        notes="Auto-marked: no check-in within 10 min of preferred time",
                    )
                    db.add(absent)
            continue

        # Auto-checkout if checked in but no logout past preferred_logout_time + 10 min
        if existing and not existing.logout_time and pref.preferred_logout_time:
            now_only = now_time
            if now_only >= pref.preferred_logout_time:
                mins_past = int(
                    (datetime.combine(today, now_only) - datetime.combine(today, pref.preferred_logout_time)).total_seconds() / 60
                )
                if mins_past >= 10:
                    existing.logout_time = datetime.combine(today, pref.preferred_logout_time)
                    db.add(existing)

    db.commit()


def get_today_staff_attendance(db: Session) -> List[dict]:
    today = date.today()
    _auto_mark_absentees(db)

    records = db.query(StaffAttendance).filter(StaffAttendance.date == today).all()

    all_staff = db.query(Staff).all()
    attended_staff_ids = {str(r.staff_id) for r in records}
    result = []

    seen_staff_ids = set()
    for r in records:
        if str(r.staff_id) in seen_staff_ids:
            continue
        seen_staff_ids.add(str(r.staff_id))
        staff = db.query(Staff).filter(Staff.id == r.staff_id).first()
        name = ""
        if staff and staff.user:
            name = f"{staff.user.first_name} {staff.user.last_name}"
        pref = _get_preference(db, r.staff_id)
        can_checkin, can_checkout = _get_deadline_flags(today, pref, r)
        result.append({
            "id": str(r.id),
            "staff_id": str(r.staff_id),
            "staff_name": name,
            "date": str(r.date),
            "login_time": r.login_time.strftime("%H:%M:%S") if r.login_time else None,
            "logout_time": r.logout_time.strftime("%H:%M:%S") if r.logout_time else None,
            "status": r.status,
            "minutes_late": r.minutes_late,
            "can_checkin": can_checkin,
            "can_checkout": can_checkout,
        })

    for s in all_staff:
        if str(s.id) not in attended_staff_ids:
            name = f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown"
            pref = _get_preference(db, s.id)
            can_checkin, can_checkout = _get_deadline_flags(today, pref, None)
            result.append({
                "id": None,
                "staff_id": str(s.id),
                "staff_name": name,
                "date": str(today),
                "login_time": None,
                "logout_time": None,
                "status": "Absent",
                "minutes_late": 0,
                "can_checkin": can_checkin,
                "can_checkout": can_checkout,
            })

    return result


def _get_deadline_flags(today, pref, existing):
    """Returns (can_checkin, can_checkout) based on deadlines."""
    now = datetime.now()
    can_checkin = True
    can_checkout = False

    if not pref:
        return (True, bool(existing and not existing.logout_time) if existing else False)

    login_cutoff = datetime.combine(today, pref.preferred_login_time)
    logout_cutoff = datetime.combine(today, pref.preferred_logout_time) if pref.preferred_logout_time else None

    # Check-in deadline
    if now > login_cutoff:
        mins_past = int((now - login_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            can_checkin = False
            can_checkout = True

    # Check-out deadline (only if logout time is configured)
    if logout_cutoff and now > logout_cutoff:
        mins_past = int((now - logout_cutoff).total_seconds() / 60)
        if mins_past >= 10:
            can_checkout = False

    # If already checked in, can_checkin is false
    if existing and existing.login_time:
        can_checkin = False
        if not existing.logout_time and logout_cutoff:
            can_checkout = now <= logout_cutoff or int((now - logout_cutoff).total_seconds() / 60) < 10

    # If already checked out
    if existing and existing.logout_time:
        can_checkout = False

    return (can_checkin, can_checkout)


def get_staff_attendance_history(db: Session, staff_id, days: int = 30) -> List[StaffAttendance]:
    return db.query(StaffAttendance).filter(
        StaffAttendance.staff_id == staff_id,
    ).order_by(StaffAttendance.date.desc()).limit(days).all()


def set_staff_preference(db: Session, preference_in: StaffPreferenceCreate, updated_by=None) -> StaffPreference:
    _get_staff_obj(db, preference_in.staff_id)

    existing = _get_preference(db, preference_in.staff_id)
    if existing:
        existing.preferred_login_time = preference_in.preferred_login_time
        existing.preferred_logout_time = preference_in.preferred_logout_time
        if updated_by:
            existing.updated_by = updated_by
        db.add(existing)
        db.commit()
        db.refresh(existing)
        return existing

    pref = StaffPreference(
        staff_id=preference_in.staff_id,
        preferred_login_time=preference_in.preferred_login_time,
        preferred_logout_time=preference_in.preferred_logout_time,
        updated_by=updated_by,
    )
    db.add(pref)
    db.commit()
    db.refresh(pref)
    return pref


def get_staff_preference(db: Session, staff_id) -> Optional[StaffPreference]:
    return _get_preference(db, staff_id)


def _compute_attendance_status(record: Optional[StaffAttendance]) -> str:
    """Compute Present/Absent/Half-Day based on check-in and check-out times."""
    if record is None:
        return "Absent"
    if record.login_time and record.logout_time:
        return "Present"
    if record.login_time and not record.logout_time:
        return "Half-Day"
    return "Absent"


def get_monthly_attendance_report(db: Session, year: int, month: int) -> List[dict]:
    """Get attendance report for all staff for a given month with times."""
    all_staff = db.query(Staff).all()
    _, last_day = monthrange(year, month)

    result = []
    for s in all_staff:
        name = f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown"
        records = db.query(StaffAttendance).filter(
            StaffAttendance.staff_id == s.id,
            StaffAttendance.date >= date(year, month, 1),
            StaffAttendance.date <= date(year, month, last_day),
        ).order_by(StaffAttendance.date).all()

        daily_data = {}
        for r in records:
            daily_data[r.date.day] = r

        present = 0
        absent = 0
        halfday = 0
        details = []

        for day in range(1, last_day + 1):
            day_date = date(year, month, day)
            weekday = day_date.weekday()
            if weekday >= 5:
                continue

            rec = daily_data.get(day, None)
            status = "Absent"
            login_time = None
            logout_time = None

            if rec:
                # FIXED: Auto-check-out without check-in should be marked as Present
                # Priority: If there's any check-out, the staff member is Present for the day
                # This ensures staff who missed their check-in but checked out are marked Present
                # rather than Absent, which matches the user's requirement:
                # "check-out panna automatic ahh excell ahh present agiranum"

                # If staff checked out (even without check-in), mark as Present
                if rec.logout_time:
                    status = "Present"
                    present += 1
                    login_time = rec.login_time  # May be None
                    logout_time = rec.logout_time
                # Otherwise, use traditional logic
                elif rec.login_time and rec.logout_time:
                    status = "Present"
                    present += 1
                    login_time = rec.login_time
                    logout_time = rec.logout_time
                elif rec.login_time and not rec.logout_time:
                    status = "Half-Day"
                    halfday += 1
                    login_time = rec.login_time
                    if rec.status == "Half-Day":
                        logout_time = rec.login_time
                elif rec.status == "Absent":
                    absent += 1
                else:
                    absent += 1

            details.append({
                "id": str(rec.id) if rec else None,
                "day": day,
                "date": day_date,
                "weekday": day_date.strftime("%A"),
                "status": status,
                "login_time": login_time.strftime("%H:%M:%S") if login_time else None,
                "logout_time": logout_time.strftime("%H:%M:%S") if logout_time else None,
                "minutes_late": rec.minutes_late if rec else 0,
            })

        result.append({
            "staff_id": str(s.id),
            "staff_name": name,
            "daily_entries": details,
            "present": present,
            "absent": absent,
            "halfday": halfday,
        })

    return result


def generate_attendance_excel(db: Session, year: int, month: int) -> io.BytesIO:
    """Generate Excel workbook with monthly attendance report."""
    report_data = get_monthly_attendance_report(db, year, month)
    _, last_day = monthrange(year, month)

    wb = Workbook()

    # ── Sheet 1: Summary (Calendar Grid) ──
    ws = wb.active
    ws.title = "Summary"

    month_name = datetime(year, month, 1).strftime("%B %Y")

    # Styles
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

    # Title
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=last_day + 4)
    title_cell = ws.cell(row=1, column=1, value=f"Staff Attendance Report - {month_name}")
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="1E293B")
    title_cell.alignment = Alignment(horizontal="center")
    ws.row_dimensions[1].height = 30

    # Column headers
    headers = ["S.No", "Staff Name"] + [str(d) for d in range(1, last_day + 1)] + ["Present", "Absent", "Half-Day"]
    for col, h in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")
        cell.border = thin_border
    ws.row_dimensions[2].height = 22

    # Data rows
    for idx, entry in enumerate(report_data, 1):
        row = idx + 2
        ws.cell(row=row, column=1, value=idx).border = thin_border
        ws.cell(row=row, column=2, value=entry["staff_name"]).border = thin_border

        entries_by_day = {}
        if entry.get("daily_entries"):
            for e in entry["daily_entries"]:
                entries_by_day[e["day"]] = e

        for day in range(1, last_day + 1):
            col = day + 2
            e = entries_by_day.get(day, None)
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
        # Summary columns
        for col_offset, val in [(last_day + 3, entry["present"]), (last_day + 4, entry["absent"]), (last_day + 5, entry["halfday"])]:
            cell = ws.cell(row=row, column=col_offset, value=val)
            cell.border = thin_border
            cell.alignment = Alignment(horizontal="center")

    # Column widths
    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 28
    for day in range(1, last_day + 1):
        ws.column_dimensions[get_column_letter(day + 2)].width = 6
    ws.column_dimensions[get_column_letter(last_day + 3)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 4)].width = 10
    ws.column_dimensions[get_column_letter(last_day + 5)].width = 10

    # ── Sheet 2: Details ──
    ws2 = wb.create_sheet("Details")

    # Title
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
    for idx, entry in enumerate(report_data, 1):
        entries_by_day = {}
        if entry.get("daily_entries"):
            for e in entry["daily_entries"]:
                entries_by_day[e["day"]] = e
        for day in range(1, last_day + 1):
            e = entries_by_day.get(day, None)
            if not e or e.get("status") == "Weekend":
                continue
            status = e["status"]
            day_date = date(year, month, day)
            login_str = e.get("login_time") or ""
            logout_str = e.get("logout_time") or ""
            day_name = day_date.strftime("%A")

            ws2.cell(row=row_num, column=1, value=row_num - 2).border = thin_border
            ws2.cell(row=row_num, column=2, value=entry["staff_name"]).border = thin_border
            ws2.cell(row=row_num, column=3, value=str(day_date)).border = thin_border
            ws2.cell(row=row_num, column=4, value=day_name).border = thin_border
            ws2.cell(row=row_num, column=5, value=login_str if login_str else "").border = thin_border
            ws2.cell(row=row_num, column=6, value=logout_str if logout_str else "").border = thin_border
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

    # Freeze panes
    ws.freeze_panes = "C3"
    ws2.freeze_panes = "C3"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


def generate_attendance_excel_from_data(db, report_data, year, month):
    """Generate Excel from pre-filtered report data (for staff self-report)."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"

    last_day = calendar.monthrange(year, month)[1]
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

        entries_by_day = {}
        if entry.get("daily_entries"):
            for e in entry["daily_entries"]:
                entries_by_day[e["day"]] = e

        for day in range(1, last_day + 1):
            col = day + 2
            e = entries_by_day.get(day, None)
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


def manual_update_attendance(db, attendance_id, update_data):
    record = db.query(StaffAttendance).filter(
        StaffAttendance.id == attendance_id,
    ).first()
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    if update_data.status is not None:
        record.status = update_data.status
    if update_data.login_time is not None:
        try:
            record.login_time = datetime.fromisoformat(update_data.login_time)
        except (ValueError, TypeError):
            raise HTTPException(status_code=400, detail="Invalid login_time format")
    if update_data.logout_time is not None:
        try:
            record.logout_time = datetime.fromisoformat(update_data.logout_time)
        except (ValueError, TypeError):
            raise HTTPException(status_code=400, detail="Invalid logout_time format")
    if update_data.notes is not None:
        record.notes = update_data.notes

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_batch_monthly_report(db, batch_id, year, month):
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    _, last_day = monthrange(year, month)
    students = batch.students

    result = []
    for student in students:
        name = student.name or (
            f"{student.user.first_name} {student.user.last_name}".strip()
            if student.user else "Unknown"
        )

        records = db.query(Attendance).filter(
            Attendance.student_id == student.id,
            Attendance.batch_id == batch_id,
            Attendance.date >= date(year, month, 1),
            Attendance.date <= date(year, month, last_day),
        ).order_by(Attendance.date).all()

        records_by_day = {r.date.day: r for r in records}

        daily_entries = []
        daily_status = {}
        present = 0
        absent = 0
        halfday = 0

        for day in range(1, last_day + 1):
            day_date = date(year, month, day)
            weekday = day_date.weekday()
            if weekday >= 5:
                continue

            rec = records_by_day.get(day)
            status = "Absent"
            if rec:
                status = rec.status
                if rec.status == "PRESENT":
                    present += 1
                elif rec.status == "ABSENT":
                    absent += 1
                elif rec.status == "HALF_DAY":
                    halfday += 1

            daily_entries.append({
                "day": day,
                "date": day_date,
                "weekday": day_date.strftime("%A"),
                "status": status,
            })
            daily_status[day] = status

        result.append({
            "student_id": str(student.id),
            "student_name": name,
            "daily_entries": daily_entries,
            "daily_status": daily_status,
            "present": present,
            "absent": absent,
            "halfday": halfday,
        })

    return result


def generate_batch_excel(db, batch_id, year, month):
    report_data = get_batch_monthly_report(db, batch_id, year, month)
    batch = db.query(Batch).filter(Batch.id == batch_id).first()
    _, last_day = monthrange(year, month)

    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"

    batch_name = batch.name if batch else "Unknown"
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
    for idx, entry in enumerate(report_data, 1):
        for day in range(1, last_day + 1):
            status = entry["daily_status"].get(day, "Absent")
            if status == "Absent" or not status:
                continue
            day_date = date(year, month, day)
            weekday_name = day_date.strftime("%A")
            if weekday_name in ("Saturday", "Sunday"):
                continue

            rec = db.query(Attendance).filter(
                Attendance.student_id == entry["student_id"],
                Attendance.batch_id == batch_id,
                Attendance.date == day_date,
            ).first()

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
