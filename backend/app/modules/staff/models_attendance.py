from app.db.database import AttrDict


class StaffAttendance(AttrDict):
    collection_name = "staff_attendance"


class StaffPreference(AttrDict):
    collection_name = "staff_preferences"
