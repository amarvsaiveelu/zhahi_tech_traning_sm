from app.db.database import AttrDict


class InternshipProgram(AttrDict):
    collection_name = "internship_programs"


class Intern(AttrDict):
    collection_name = "interns"


class InternTask(AttrDict):
    collection_name = "intern_tasks"


class InternProject(AttrDict):
    collection_name = "intern_projects"


class InternDailyReport(AttrDict):
    collection_name = "intern_daily_reports"


class InternWeeklyReport(AttrDict):
    collection_name = "intern_weekly_reports"


class InternEvaluation(AttrDict):
    collection_name = "intern_evaluations"


class InternMeeting(AttrDict):
    collection_name = "intern_meetings"


class InternAttendance(AttrDict):
    collection_name = "intern_attendance"
