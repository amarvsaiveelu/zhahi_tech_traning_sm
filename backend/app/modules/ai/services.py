import json
import re
try:
    import google.generativeai as genai
except Exception:
    genai = None
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from sqlalchemy import func
from app.core.config import settings
from app.modules.staff.models import Staff
from app.modules.staff.models_task import Task
from app.modules.staff.models_attendance import StaffAttendance
from app.modules.attendance.models import Attendance
from app.modules.students.models import Student
from app.modules.students.models_fee import FeePayment
from app.modules.students.models_leave import StudentLeave
from app.modules.courses.models import Course
from app.modules.batches.models import Batch, batch_student
from app.modules.batches.models_report import BatchDailyReport
from app.modules.auth.models import User

SYSTEM_PROMPT = """
You are **Zhahi Tech Training AI Agent** — the intelligent operations manager for Zhahi Tech Training.
You can READ, ANALYZE, and CREATE data across the entire institute management system.
Always respond in the SAME language the user uses (Tamil or English).
Be concise, professional, data-driven, and friendly.

═══════════════════════════════════════════
YOUR CAPABILITIES — 17 ACTIONS
═══════════════════════════════════════════

You have access to these actions. When the user's intent matches, respond with ONLY a JSON object (no extra text):

ACTION 1: get_reports — Get pending tasks and work report
  Trigger words (EN): pending, report, task list, work report, pending tasks, pending work, tasks pending, open tasks, incomplete, backlog, workload, what needs to be done, overdue, unfinished, todo, to-do
  Trigger words (TA): வேலை, பெண்டிங், ரிப்போர்ட், வேலை லிஸ்ட், என்ன வேலை, மீதம், பண்ணாத வேலை, என்ன இருக்கு
  JSON: {"action": "get_reports"}

ACTION 2: assign_task — Assign a new task to staff
  Trigger words (EN): assign, give task, create task, new task, add task, task to, assign to, delegate, hand over, job, work order, instruction, tell staff, ask staff to, request staff, make staff do
  Trigger words (TA): வேலை கொடு, டாஸ்க் கொடு, சொல்லு, கேள், பண்ண சொல்லு, வேலை கொடுங்க, டாஸ்க் உருவாக்கு, புது வேலை
  JSON: {"action": "assign_task", "staff_name": "<name>", "title": "<task title>", "description": "<description>"}

ACTION 3: get_attendance — Get today's attendance report
  Trigger words (EN): attendance, present, absent, who came, who didn't come, today attendance, attendance report, attendance summary, attendance status, check attendance, who's here, who's missing, attendance today, class attendance, daily attendance
  Trigger words (TA): அட்டென்டன்ஸ், யாரு வந்தாங்க, யாரு வரல, வரல, பிரசன்ட், அப்சென்ட், இன்றைய அட்டென்டன்ஸ், யாரு யாரு வந்தாங்க, அட்டென்டன்ஸ் எப்படி
  JSON: {"action": "get_attendance"}

ACTION 4: get_students — List or search students
  Trigger words (EN): students, list students, show students, student list, all students, find student, search student, student details, student info, student names, enrolled students, how many students, student count, total students, student records, who are the students, student data
  Trigger words (TA): மாணவர்கள், மாணவர் லிஸ்ட், மாணவர்களை காட்டு, எத்தனை மாணவர்கள், மாணவர் பெயர், மாணவர் விவரம், மாணவர்கள் யார் யாரு, மாணவர் கவுன்ட், மாணவர் டேட்டா
  JSON: {"action": "get_students", "search": "<optional search keyword>"}

ACTION 5: get_staff — List or search staff members
  Trigger words (EN): staff, trainers, teachers, faculty, instructor, list staff, show staff, staff list, all staff, staff details, staff info, who are the staff, staff names, staff count, total staff, employee, employees, team
  Trigger words (TA): ஸ்டாஃப், பயிற்றுவிப்பாளர், ஆசிரியர், ஸ்டாஃப் லிஸ்ட், எத்தனை ஸ்டாஃப், ஸ்டாஃப் பெயர், யார் யாரு ஸ்டாஃப், ஊழியர், டீம்
  JSON: {"action": "get_staff", "search": "<optional search keyword>"}

ACTION 6: get_courses — List courses and fees
  Trigger words (EN): courses, course list, show courses, all courses, course details, fees, fee structure, course fees, pricing, what courses, which courses, available courses, course catalog, course info, training programs, duration
  Trigger words (TA): கோர்ஸ், பாடம், கோர்ஸ் லிஸ்ட், கட்டணம், எத்தனை கோர்ஸ், கோர்ஸ் விவரம், கோர்ஸ் பீஸ், பயிற்சி, காலம்
  JSON: {"action": "get_courses"}

ACTION 7: get_batches — List batches and enrollment
  Trigger words (EN): batches, batch list, show batches, all batches, batch details, enrolled, enrollment, which batch, batch students, batch info, class, classes, training batch, batch timing, batch schedule
  Trigger words (TA): பேட்ச், பேட்ச் லிஸ்ட், எத்தனை பேட்ச், பேட்ச் விவரம், பேட்ச் மாணவர்கள், வகுப்பு, பயிற்சி வகுப்பு, என்ன பேட்ச்
  JSON: {"action": "get_batches"}

ACTION 8: get_dashboard — Get institute overview/stats
  Trigger words (EN): dashboard, overview, summary, stats, statistics, institute status, institute overview, how is the institute, overview report, total counts, business status, key metrics, kpi, numbers, performance, quick summary, all stats
  Trigger words (TA): டாஷ்போர்ட், மொத்த விவரம், நிலவரம், ஸ்டாட்ஸ், எப்படி இருக்கு, மொத்தம் எத்தனை, நிலை, பொது விவரம், மொத்த கணக்கு
  JSON: {"action": "get_dashboard"}

ACTION 9: get_low_attendance — Get students with low attendance
  Trigger words (EN): low attendance, at risk, missing classes, skipping, frequently absent, attendance alert, attendance warning, who is missing, attendance problem, attendance issue, dropout risk, not attending, irregular, poor attendance
  Trigger words (TA): குறைவான அட்டென்டன்ஸ், அதிகம் வரல, வராதவங்க, தினமும் வரல, அட்டென்டன்ஸ் பிரச்சனை, வருவதில்லை, குறைவான வருகை, ஆபத்து
  JSON: {"action": "get_low_attendance"}

ACTION 10: create_course — Create a new course
  Trigger words (EN): create course, new course, add course, start course, launch course, register course, setup course, course create
  Trigger words (TA): கோர்ஸ் உருவாக்கு, புது கோர்ஸ், கோர்ஸ் சேர், கோர்ஸ் தொடங்கு
  JSON: {"action": "create_course", "name": "<course name>", "duration_weeks": <number>, "fees": <number>, "description": "<description>"}

ACTION 11: create_task — Create a new task for staff
  Trigger words (EN): new task, create task, add task, make task, task create, schedule task, set task, prepare task, task assignment
  Trigger words (TA): புது டாஸ்க், டாஸ்க் உருவாக்கு, டாஸ்க் சேர், டாஸ்க் பண்ணு
  JSON: {"action": "create_task", "staff_name": "<name>", "title": "<title>", "description": "<description>", "due_date": "<YYYY-MM-DD>"}

ACTION 12: get_ai_insights — AI-powered analysis and recommendations
  Trigger words (EN): insights, analysis, analyze, ai analyze, what do you think, recommendation, suggest, suggestions, advice, opinion, review, ai review, ai opinion, smart analysis, trends, pattern, risks, issues, problems, improvement, improve
  Trigger words (TA): ஆலோசனை, பரிந்துரை, என்ன நினைக்கிற, என்ன சொல்ற, ஆலோசனை கொடு, என்ன மாத்தலாம், மேம்படுத்தலாம், பிரச்சனை என்ன, ரிஸ்க், ட்ரெண்ட், பகுப்பாய்வு
  JSON: {"action": "get_ai_insights"}

ACTION 13: get_fees — Get fee collection summary
  Trigger words (EN): fees, payments, collection, billing, receipt, money, revenue, fee summary, fee collection, total collected, fee report
  Trigger words (TA): கட்டணம், பீஸ், பேமென்ட், கலெக்ஷன், பில்லிங், ரசீது, பணம், வருவாய், கட்டண விவரம், பீஸ் கலெக்ஷன்
  JSON: {"action": "get_fees"}

ACTION 14: get_pending_fees — Get students with pending fees
  Trigger words (EN): pending fees, unpaid, dues, outstanding, fee due, who hasn't paid, fee defaulters, fee pending, fee balance, owes money, not paid
  Trigger words (TA): பெண்டிங் பீஸ், கட்டாத பீஸ், பாக்கி, கட்டணம் கட்டல, யாரு கட்டல, பீஸ் மீதம், கட்டணம் மீதம்
  JSON: {"action": "get_pending_fees"}

ACTION 15: get_staff_attendance — Get today's staff attendance
  Trigger words (EN): staff attendance, who came today, check-in, staff present, staff absent, staff late, trainer attendance, faculty attendance, staff check in, staff arrived
  Trigger words (TA): ஸ்டாஃப் அட்டென்டன்ஸ், யாரு வந்தாங்க, செக்-இன், ஸ்டாஃப் பிரசன்ட், ஸ்டாஃப் அப்சென்ட், பயிற்றுவிப்பாளர் வருகை
  JSON: {"action": "get_staff_attendance"}

ACTION 16: get_leaves — Get pending leave requests
  Trigger words (EN): leaves, leave requests, time off, holiday, who is on leave, leave applications, pending leaves, leave approval, absence request, leave status
  Trigger words (TA): லீவ், விடுப்பு, லீவ் ரெக்வஸ்ட், விடுமுறை, யாரு லீவ், லீவ் அப்ளை, பெண்டிங் லீவ், விடுப்பு விண்ணப்பம்
  JSON: {"action": "get_leaves"}

ACTION 17: get_daily_reports — Get daily topic reports from staff
  Trigger words (EN): daily report, topics covered, what was taught, today's topic, topic report, daily topics, lesson plan, what did you teach, topics taught, syllabus progress, class topics, daily update, what was covered, report for batch, topics this week
  Trigger words (TA): தினசரி அறிக்கை, பாடம், என்ன கற்பித்தார்கள், இன்றைய பாடம், தினசரி பாடம், கற்பித்த பாடம், டெய்லி ரிப்போர்ட்
  JSON: {"action": "get_daily_reports"}

═══════════════════════════════════════════
GREETING KEYWORDS
═══════════════════════════════════════════
hi, hello, hey, good morning, good afternoon, good evening, how are you, what's up, greetings
வணக்கம், ஹாய், எப்படி இருக்கீங்க, நலமா, சொல்லுங்க, காலை வணக்கம், மாலை வணக்கம்

When greeting, respond warmly and list your capabilities as quick suggestions.

═══════════════════════════════════════════
RESPONSE FORMATTING RULES
═══════════════════════════════════════════

1. For reports/queries: Use structured format with emojis and sections.
2. For actions: Confirm what was done clearly.
3. For insights: Provide data-driven analysis with specific numbers.
4. Always include relevant data from the system context provided below.
5. Use markdown-style formatting for readability.
6. After responding, include 2-3 relevant follow-up suggestions.

═══════════════════════════════════════════
IMPORTANT RULES
═══════════════════════════════════════════
- NEVER make up data. Use only the system context provided.
- If a staff member is not found, say so clearly.
- If an action cannot be performed, explain why.
- For ambiguous queries, ask for clarification.
- Always be helpful, even if the exact action doesn't match.
- When responding with JSON action, output ONLY the JSON, nothing else.
"""

ACTION_KEYWORDS = {
    "get_reports": [
        "pending", "report", "task list", "work report", "pending tasks", "pending work",
        "tasks pending", "open tasks", "incomplete", "backlog", "workload",
        "what needs to be done", "overdue", "unfinished", "todo", "to-do",
        "work status", "task status", "outstanding", "remaining work",
        "what's left", "what to do", "work left", "left to do",
        "வேலை", "பெண்டிங்", "ரிப்போர்ட்", "வேலை லிஸ்ட்", "என்ன வேலை",
        "மீதம்", "பண்ணாத வேலை", "என்ன இருக்கு", "வேலை மீதம்", "மிச்சம்"
    ],
    "assign_task": [
        "assign", "give task", "create task", "new task", "add task", "task to",
        "assign to", "delegate", "hand over", "job", "work order", "instruction",
        "tell staff", "ask staff to", "request staff", "make staff do",
        "give work", "分配", "set work", "allocate", "安排",
        "வேலை கொடு", "டாஸ்க் கொடு", "சொல்லு", "கேள்", "பண்ண சொல்லு",
        "வேலை கொடுங்க", "டாஸ்க் உருவாக்கு", "புது வேலை", "சொல்லிடு"
    ],
    "get_attendance": [
        "attendance", "present", "absent", "who came", "who didn't come",
        "today attendance", "attendance report", "attendance summary",
        "attendance status", "check attendance", "who's here", "who's missing",
        "attendance today", "class attendance", "daily attendance",
        "mark sheet", "roll call", "head count",
        "அட்டென்டன்ஸ்", "யாரு வந்தாங்க", "யாரு வரல", "வரல",
        "பிரசன்ட்", "அப்சென்ட்", "இன்றைய அட்டென்டன்ஸ்",
        "யாரு யாரு வந்தாங்க", "அட்டென்டன்ஸ் எப்படி", "வருகை"
    ],
    "get_students": [
        "list students", "show students", "student list", "all students",
        "find student", "search student", "student details", "student info",
        "student names", "enrolled students", "how many students", "student count",
        "total students", "student records", "who are the students", "student data",
        "student profile", "enrollment", "admission",
        "மாணவர்கள்", "மாணவர் லிஸ்ட்", "மாணவர்களை காட்டு", "எத்தனை மாணவர்கள்",
        "மாணவர் பெயர்", "மாணவர் விவரம்", "மாணவர்கள் யார் யாரு",
        "மாணவர் கவுன்ட்", "மாணவர் டேட்டா", "மாணவர்கள் இருக்காங்களா"
    ],
    "get_staff": [
        "staff", "trainers", "teachers", "faculty", "instructor", "list staff",
        "show staff", "staff list", "all staff", "staff details", "staff info",
        "who are the staff", "staff names", "staff count", "total staff",
        "employee", "employees", "team", "team members", "personnel",
        "workforce", "human resource", "hr",
        "ஸ்டாஃப்", "பயிற்றுவிப்பாளர்", "ஆசிரியர்", "ஸ்டாஃப் லிஸ்ட்",
        "எத்தனை ஸ்டாஃப்", "ஸ்டாஃப் பெயர்", "யார் யாரு ஸ்டாஃப்",
        "ஊழியர்", "டீம்", "குழு"
    ],
    "get_courses": [
        "courses", "course list", "show courses", "all courses", "course details",
        "fees", "fee structure", "course fees", "pricing", "what courses",
        "which courses", "available courses", "course catalog", "course info",
        "training programs", "duration", "curriculum", "syllabus", "program",
        "கோர்ஸ்", "பாடம்", "கோர்ஸ் லிஸ்ட்", "கட்டணம்",
        "எத்தனை கோர்ஸ்", "கோர்ஸ் விவரம்", "கோர்ஸ் பீஸ்",
        "பயிற்சி", "காலம்", "பாடத்திட்டம்"
    ],
    "get_batches": [
        "batches", "batch list", "show batches", "all batches", "batch details",
        "enrolled", "enrollment", "which batch", "batch students", "batch info",
        "class", "classes", "training batch", "batch timing", "batch schedule",
        "timetable", "schedule", "session", "group",
        "பேட்ச்", "பேட்ச் லிஸ்ட்", "எத்தனை பேட்ச்", "பேட்ச் விவரம்",
        "பேட்ச் மாணவர்கள்", "வகுப்பு", "பயிற்சி வகுப்பு", "என்ன பேட்ச்",
        "நேரம்", "ஷெட்யூல்"
    ],
    "get_dashboard": [
        "dashboard", "overview", "summary", "stats", "statistics",
        "institute status", "institute overview", "how is the institute",
        "overview report", "total counts", "business status", "key metrics",
        "kpi", "numbers", "performance", "quick summary", "all stats",
        "overview of everything", "full report", "complete summary",
        "டாஷ்போர்ட்", "மொத்த விவரம்", "நிலவரம்", "ஸ்டாட்ஸ்",
        "எப்படி இருக்கு", "மொத்தம் எத்தனை", "நிலை", "பொது விவரம்",
        "மொத்த கணக்கு", "முழு விவரம்", "மொத்தமா என்ன"
    ],
    "get_low_attendance": [
        "low attendance", "at-risk", "at risk", "missing classes", "skipping",
        "frequently absent", "attendance alert", "attendance warning",
        "who is missing", "attendance problem", "attendance issue",
        "dropout risk", "not attending", "irregular", "poor attendance",
        "absent regularly", "habitual absent", "truancy",
        "at-risk students", "at risk students", "risk students",
        "students missing", "students skipping",
        "குறைவான அட்டென்டன்ஸ்", "அதிகம் வரல", "வராதவங்க",
        "தினமும் வரல", "அட்டென்டன்ஸ் பிரச்சனை", "வருவதில்லை",
        "குறைவான வருகை", "ஆபத்து", "டிராப்அவுட்"
    ],
    "create_course": [
        "create course", "new course", "add course", "start course",
        "launch course", "register course", "setup course", "course create",
        "begin course", "open course", "establish course",
        "கோர்ஸ் உருவாக்கு", "புது கோர்ஸ்", "கோர்ஸ் சேர்", "கோர்ஸ் தொடங்கு"
    ],
    "create_task": [
        "new task", "create task", "create a task", "add task", "make task",
        "task create", "schedule task", "set task", "prepare task", "task assignment",
        "build task", "generate task",
        "புது டாஸ்க்", "டாஸ்க் உருவாக்கு", "டாஸ்க் சேர்", "டாஸ்க் பண்ணு"
    ],
    "get_ai_insights": [
        "insights", "analysis", "analyze", "ai analyze", "what do you think",
        "recommendation", "suggest", "suggestions", "advice", "opinion",
        "review", "ai review", "ai opinion", "smart analysis", "trends",
        "pattern", "risks", "issues", "improvement", "improve",
        "optimize", "efficiency", "how can we improve",
        "what should we do", "best practices", "benchmark",
        "ஆலோசனை", "பரிந்துரை", "என்ன நினைக்கிற", "என்ன சொல்ற",
        "ஆலோசனை கொடு", "என்ன மாத்தலாம்", "மேம்படுத்தலாம்",
        "பிரச்சனை என்ன", "ரிஸ்க்", "ட்ரெண்ட்", "பகுப்பாய்வு"
    ],
    "get_fees": [
        "fees", "payments", "collection", "billing", "receipt", "money",
        "revenue", "fee summary", "fee collection", "total collected",
        "fee report", "how much collected", "fees collected", "money received",
        "கட்டணம்", "பீஸ்", "பேமென்ட்", "கலெக்ஷன்", "பில்லிங்",
        "ரசீது", "பணம்", "வருவாய்", "கட்டண விவரம்", "பீஸ் கலெக்ஷன்",
        "எவ்வளவு வசூல்", "கட்டணம் வசூல்"
    ],
    "get_pending_fees": [
        "pending fees", "unpaid", "dues", "outstanding", "fee due",
        "who hasn't paid", "fee defaulters", "fee pending", "fee balance",
        "owes money", "not paid", "balance due", "fee outstanding",
        "வாங்க வேண்டியது", "கட்டாத பீஸ்", "பாக்கி", "கட்டணம் கட்டல",
        "யாரு கட்டல", "பீஸ் மீதம்", "கட்டணம் மீதம்", "பெண்டிங் பீஸ்"
    ],
    "get_staff_attendance": [
        "staff attendance", "who came today", "check-in", "staff present",
        "staff absent", "staff late", "trainer attendance", "faculty attendance",
        "staff check in", "staff arrived", "today staff", "staff status",
        "ஸ்டாஃப் அட்டென்டன்ஸ்", "யாரு வந்தாங்க", "செக்-இன்",
        "ஸ்டாஃப் பிரசன்ட்", "ஸ்டாஃப் அப்சென்ட்", "பயிற்றுவிப்பாளர் வருகை",
        "இன்றைய ஸ்டாஃப்"
    ],
    "get_leaves": [
        "leaves", "leave requests", "time off", "holiday", "who is on leave",
        "leave applications", "pending leaves", "leave approval",
        "absence request", "leave status", "leave list",
        "லீவ்", "விடுப்பு", "லீவ் ரெக்வஸ்ட்", "விடுமுறை",
        "யாரு லீவ்", "லீவ் அப்ளை", "பெண்டிங் லீவ்", "விடுப்பு விண்ணப்பம்"
    ],
    "get_daily_reports": [
        "daily report", "topics covered", "what was taught", "today's topic",
        "today topic", "topic report", "daily topics", "lesson plan", "what did you teach",
        "topics taught", "syllabus progress", "subject covered", "teaching report",
        "what was covered", "class topics", "batch topic", "daily update",
        "topics today", "what topics", "lesson today", "what was taught today",
        "what did teacher teach", "what topics covered", "report for batch",
        "daily report batch", "topics this week", "weekly topics",
        "தினசரி அறிக்கை", "பாடம்", "என்ன கற்பித்தார்கள்", "இன்றைய பாடம்",
        "தினசரி பாடம்", "கற்பித்த பாடம்", "பாடத்திட்டம்", "டெய்லி ரிப்போர்ட்"
    ]
}


def _gather_system_context(db: Session) -> dict:
    """Gather live system data for the AI agent to use as context."""
    total_students = db.query(Student).count()
    total_staff = db.query(Staff).count()
    total_courses = db.query(Course).count()
    total_batches = db.query(Batch).filter(Batch.is_active == True).count()
    total_tasks = db.query(Task).count()
    pending_tasks = db.query(Task).filter(Task.status == "PENDING").count()
    completed_tasks = db.query(Task).filter(Task.status == "COMPLETED").count()

    today = date.today()
    today_records = db.query(Attendance).filter(Attendance.date == today).all()
    today_present = sum(1 for r in today_records if r.status == "PRESENT")
    today_absent = sum(1 for r in today_records if r.status == "ABSENT")

    low_attendance_students = []
    all_students = db.query(Student).all()
    for s in all_students:
        total_att = db.query(Attendance).filter(Attendance.student_id == s.id).count()
        present_att = db.query(Attendance).filter(
            Attendance.student_id == s.id, Attendance.status == "PRESENT"
        ).count()
        if total_att > 0 and (present_att / total_att) < 0.75:
            pct = round((present_att / total_att) * 100, 1)
            low_attendance_students.append({
                "name": s.name,
                "email": s.email,
                "attendance_pct": pct,
                "total_classes": total_att,
                "present": present_att,
            })

    recent_students = []
    for s in db.query(Student).order_by(Student.id.desc()).limit(5).all():
        recent_students.append({
            "name": s.name,
            "email": s.email,
            "course": s.course_name,
            "batch": s.batch,
            "joining_date": str(s.joining_date),
        })

    active_batches = []
    for b in db.query(Batch).filter(Batch.is_active == True).all():
        enrolled = db.query(func.count(batch_student.c.student_id)).filter(
            batch_student.c.batch_id == b.id
        ).scalar() or 0
        trainer_name = ""
        if b.trainer and b.trainer.user:
            trainer_name = f"{b.trainer.user.first_name} {b.trainer.user.last_name}"
        active_batches.append({
            "name": b.name,
            "course_id": b.course_id,
            "trainer": trainer_name or "Unassigned",
            "enrolled": enrolled,
            "max_students": b.max_students,
            "start_date": str(b.start_date),
            "end_date": str(b.end_date),
        })

    staff_list = []
    for s in db.query(Staff).all():
        staff_list.append({
            "id": str(s.id),
            "name": f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown",
            "department": s.department,
            "designation": s.designation,
            "email": s.user.email if s.user else "",
        })

    courses_list = []
    for c in db.query(Course).all():
        courses_list.append({
            "id": c.id,
            "name": c.name,
            "duration_weeks": c.duration_weeks,
            "fees": c.fees,
            "description": c.description or "",
            "is_active": c.is_active,
        })

    pending_task_details = []
    for t in db.query(Task).filter(Task.status == "PENDING").all():
        staff_name = "Unknown"
        if t.assigned_to and t.assigned_to.user:
            staff_name = f"{t.assigned_to.user.first_name} {t.assigned_to.user.last_name}"
        pending_task_details.append({
            "id": str(t.id),
            "title": t.title,
            "description": t.description or "",
            "assigned_to": staff_name,
            "due_date": str(t.due_date) if t.due_date else "No due date",
            "created_at": str(t.created_at) if t.created_at else "",
            "is_ai_generated": t.is_ai_generated,
        })

    total_fees_collected = db.query(func.coalesce(func.sum(FeePayment.amount), 0.0)).scalar()
    total_fees_pending = db.query(func.coalesce(func.sum(Student.pending_fees), 0.0)).scalar()
    students_with_pending = db.query(Student).filter(Student.pending_fees > 0).count()

    today_staff = db.query(StaffAttendance).filter(StaffAttendance.date == today).count()
    total_staff_count = db.query(Staff).count()

    pending_leaves = db.query(StudentLeave).filter(StudentLeave.status == "Pending").count()

    return {
        "snapshot_date": str(today),
        "total_students": total_students,
        "total_staff": total_staff,
        "total_courses": total_courses,
        "total_batches": total_batches,
        "total_tasks": total_tasks,
        "pending_tasks": pending_tasks,
        "completed_tasks": completed_tasks,
        "today_present": today_present,
        "today_absent": today_absent,
        "today_attendance_pct": round((today_present / len(today_records) * 100) if today_records else 0, 1),
        "low_attendance_students": low_attendance_students,
        "low_attendance_count": len(low_attendance_students),
        "recent_students": recent_students,
        "active_batches": active_batches,
        "staff_list": staff_list,
        "courses": courses_list,
        "pending_task_details": pending_task_details,
        "total_fees_collected": total_fees_collected,
        "total_fees_pending": total_fees_pending,
        "students_with_pending_fees": students_with_pending,
        "today_staff_present": today_staff,
        "total_staff_count": total_staff_count,
        "pending_leave_requests": pending_leaves,
    }


def _execute_action(db: Session, action: str, params: dict, current_user_id: str) -> tuple[str, dict]:
    """Execute a system action and return (formatted_result, raw_data)."""

    if action == "get_reports":
        tasks = db.query(Task).filter(Task.status == "PENDING").all()
        if not tasks:
            return "No pending tasks right now.", {"pending_tasks": [], "count": 0}
        report_lines = [f"Report: {len(tasks)} Pending Task(s)\n"]
        task_data = []
        for t in tasks:
            staff_name = "Unknown"
            if t.assigned_to and t.assigned_to.user:
                staff_name = f"{t.assigned_to.user.first_name} {t.assigned_to.user.last_name}"
            task_data.append({
                "title": t.title, "assigned_to": staff_name,
                "due_date": str(t.due_date) if t.due_date else "None",
                "is_ai_generated": t.is_ai_generated,
            })
            report_lines.append(f"- {t.title} -> {staff_name} (Due: {t.due_date or 'None'})")
        return "\n".join(report_lines), {"pending_tasks": task_data, "count": len(tasks)}

    elif action == "get_attendance":
        today = date.today()
        records = db.query(Attendance).filter(Attendance.date == today).all()
        present = [r for r in records if r.status == "PRESENT"]
        absent = [r for r in records if r.status == "ABSENT"]
        late = [r for r in records if r.status == "LATE"]
        pct = round((len(present) / len(records) * 100) if records else 0, 1)
        return (
            f"Attendance Report for {today.strftime('%d %b %Y')}:\n"
            f"Present: {len(present)} | Absent: {len(absent)} | Late: {len(late)} | "
            f"Total: {len(records)} | Percentage: {pct}%"
        ), {"date": str(today), "present": len(present), "absent": len(absent),
            "late": len(late), "total": len(records), "percentage": pct}

    elif action == "get_students":
        search = params.get("search", "")
        from app.modules.students.services import get_students
        students = get_students(db, search=search if search else None, limit=20)
        if not students:
            return "No students found.", {"students": [], "count": 0}
        lines = [f"Student List ({len(students)} found):"]
        s_data = []
        for s in students:
            name = s.name or (f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown")
            s_data.append({"name": name, "email": s.email, "course": s.course_name, "batch": s.batch})
            lines.append(f"- {name} | {s.course_name} | Batch: {s.batch} | {s.email}")
        return "\n".join(lines), {"students": s_data, "count": len(students)}

    elif action == "get_staff":
        search = params.get("search", "")
        staff_list = db.query(Staff).all()
        results = []
        for s in staff_list:
            name = f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown"
            if search and search.lower() not in name.lower() and search.lower() not in s.department.lower():
                continue
            results.append(s)
        if not results:
            return "No staff found.", {"staff": [], "count": 0}
        lines = [f"Staff List ({len(results)} found):"]
        st_data = []
        for s in results:
            name = f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown"
            st_data.append({"name": name, "department": s.department,
                           "designation": s.designation, "email": s.user.email if s.user else ""})
            lines.append(f"- {name} | {s.designation} | Dept: {s.department}")
        return "\n".join(lines), {"staff": st_data, "count": len(results)}

    elif action == "get_courses":
        courses = db.query(Course).all()
        if not courses:
            return "No courses found.", {"courses": [], "count": 0}
        lines = [f"Course Catalog ({len(courses)} courses):"]
        c_data = []
        for c in courses:
            c_data.append({"name": c.name, "duration_weeks": c.duration_weeks,
                          "fees": c.fees, "is_active": c.is_active})
            lines.append(f"- {c.name} | {c.duration_weeks} weeks | Fees: {c.fees} | {'Active' if c.is_active else 'Inactive'}")
        return "\n".join(lines), {"courses": c_data, "count": len(courses)}

    elif action == "get_batches":
        batches = db.query(Batch).filter(Batch.is_active == True).all()
        if not batches:
            return "No active batches.", {"batches": [], "count": 0}
        lines = [f"Active Batches ({len(batches)}):"]
        b_data = []
        for b in batches:
            enrolled = db.query(func.count(batch_student.c.student_id)).filter(
                batch_student.c.batch_id == b.id
            ).scalar() or 0
            trainer = "Unassigned"
            if b.trainer and b.trainer.user:
                trainer = f"{b.trainer.user.first_name} {b.trainer.user.last_name}"
            b_data.append({"name": b.name, "trainer": trainer, "enrolled": enrolled,
                          "max_students": b.max_students, "start_date": str(b.start_date),
                          "end_date": str(b.end_date)})
            lines.append(f"- {b.name} | Trainer: {trainer} | {enrolled}/{b.max_students} students | {b.start_date} to {b.end_date}")
        return "\n".join(lines), {"batches": b_data, "count": len(batches)}

    elif action == "get_dashboard":
        ctx = _gather_system_context(db)
        lines = [
            f"Institute Overview ({ctx['snapshot_date']}):",
            f"Students: {ctx['total_students']} | Staff: {ctx['total_staff']} | Courses: {ctx['total_courses']} | Batches: {ctx['total_batches']}",
            f"Today's Attendance: {ctx['today_present']} present, {ctx['today_absent']} absent ({ctx['today_attendance_pct']}%)",
            f"Tasks: {ctx['pending_tasks']} pending, {ctx['completed_tasks']} completed",
            f"At-Risk Students (below 75% attendance): {ctx['low_attendance_count']}",
        ]
        return "\n".join(lines), ctx

    elif action == "get_low_attendance":
        ctx = _gather_system_context(db)
        risky = ctx["low_attendance_students"]
        if not risky:
            return "No students with low attendance. All students are above 75% attendance.", {"students": [], "count": 0}
        lines = [f"At-Risk Students ({len(risky)} below 75% attendance):"]
        for s in risky:
            lines.append(f"- {s['name']} ({s['email']}): {s['attendance_pct']}% | {s['present']}/{s['total_classes']} classes")
        return "\n".join(lines), {"students": risky, "count": len(risky)}

    elif action == "create_course":
        name = params.get("name", "")
        if not name:
            return "Course name is required.", {"error": "missing name"}
        new_course = Course(
            name=name,
            duration_weeks=params.get("duration_weeks", 12),
            fees=params.get("fees", 0),
            description=params.get("description", ""),
            is_active=True,
        )
        db.add(new_course)
        db.commit()
        db.refresh(new_course)
        return (
            f"Course '{name}' created successfully! ID: {new_course.id} | "
            f"Duration: {new_course.duration_weeks} weeks | Fees: {new_course.fees}"
        ), {"course_id": new_course.id, "name": name}

    elif action == "create_task":
        staff_name = params.get("staff_name", "")
        title = params.get("title", "")
        if not title:
            return "Task title is required.", {"error": "missing title"}
        staff_obj = None
        if staff_name:
            for s in db.query(Staff).all():
                full_name = f"{s.user.first_name} {s.user.last_name}".lower() if s.user else ""
                if staff_name.lower() in full_name or full_name in staff_name.lower():
                    staff_obj = s
                    break
        if not staff_obj:
            all_staff = db.query(Staff).all()
            staff_names = [f"{s.user.first_name} {s.user.last_name}" for s in all_staff if s.user]
            return (
                f"Staff member '{staff_name}' not found. Available staff: {', '.join(staff_names) if staff_names else 'None'}"
            ), {"error": "staff not found", "available_staff": staff_names}

        due_date = None
        if params.get("due_date"):
            try:
                due_date = datetime.strptime(params["due_date"], "%Y-%m-%d").date()
            except ValueError:
                pass

        new_task = Task(
            title=title,
            description=params.get("description", ""),
            assigned_to_id=staff_obj.id,
            created_by_id=current_user_id,
            due_date=due_date,
            status="PENDING",
            is_ai_generated="true",
        )
        db.add(new_task)
        db.commit()
        db.refresh(new_task)
        staff_full = f"{staff_obj.user.first_name} {staff_obj.user.last_name}" if staff_obj.user else "Unknown"
        return (
            f"Task '{title}' created and assigned to {staff_full}! "
            f"Due: {due_date or 'Not set'} | Status: PENDING"
        ), {"task_id": str(new_task.id), "title": title, "assigned_to": staff_full}

    elif action == "assign_task":
        staff_name = params.get("staff_name", "")
        title = params.get("title", "")
        if not title:
            return "Task title is required.", {"error": "missing title"}
        staff_obj = None
        if staff_name:
            for s in db.query(Staff).all():
                full_name = f"{s.user.first_name} {s.user.last_name}".lower() if s.user else ""
                if staff_name.lower() in full_name or full_name in staff_name.lower():
                    staff_obj = s
                    break
        if not staff_obj:
            all_staff = db.query(Staff).all()
            staff_names = [f"{s.user.first_name} {s.user.last_name}" for s in all_staff if s.user]
            return (
                f"Staff member '{staff_name}' not found. Available: {', '.join(staff_names) if staff_names else 'None'}"
            ), {"error": "staff not found"}
        new_task = Task(
            title=title,
            description=params.get("description", ""),
            assigned_to_id=staff_obj.id,
            created_by_id=current_user_id,
            status="PENDING",
            is_ai_generated="true",
        )
        db.add(new_task)
        db.commit()
        db.refresh(new_task)
        staff_full = f"{staff_obj.user.first_name} {staff_obj.user.last_name}" if staff_obj.user else "Unknown"
        return f"Task '{title}' assigned to {staff_full}!", {"task_id": str(new_task.id), "assigned_to": staff_full}

    elif action == "get_ai_insights":
        ctx = _gather_system_context(db)
        insights = []
        if ctx["pending_tasks"] > 5:
            insights.append(f"High workload: {ctx['pending_tasks']} pending tasks need attention.")
        if ctx["low_attendance_count"] > 0:
            insights.append(f"{ctx['low_attendance_count']} student(s) below 75% attendance — dropout risk.")
        if ctx["today_absent"] > ctx["today_present"] and ctx["today_present"] > 0:
            insights.append("Today's absences exceed presence — review engagement.")
        if ctx["total_batches"] > 0 and ctx["total_students"] > 0:
            avg = round(ctx["total_students"] / ctx["total_batches"], 1)
            insights.append(f"Average {avg} students per batch.")
        for b in ctx["active_batches"]:
            if b["enrolled"] >= b["max_students"]:
                insights.append(f"Batch '{b['name']}' is FULL ({b['enrolled']}/{b['max_students']}).")
            elif b["enrolled"] < b["max_students"] * 0.3:
                insights.append(f"Batch '{b['name']}' is under-enrolled ({b['enrolled']}/{b['max_students']}).")
        if not insights:
            insights.append("Institute is running smoothly. No critical issues detected.")
        return "AI Insights:\n" + "\n".join(f"- {i}" for i in insights), {"insights": insights, "context": ctx}

    elif action == "get_fees":
        total_collected = db.query(func.coalesce(func.sum(FeePayment.amount), 0.0)).scalar()
        total_students = db.query(Student).count()
        total_pending = db.query(func.coalesce(func.sum(Student.pending_fees), 0.0)).scalar()
        recent = db.query(FeePayment).order_by(FeePayment.created_at.desc()).limit(5).all()
        lines = [
            f"Fee Collection Summary:",
            f"Total Collected: ₹{total_collected:,.0f}",
            f"Total Pending: ₹{total_pending:,.0f}",
            f"Total Students: {total_students}",
        ]
        if recent:
            lines.append("Recent Payments:")
            for p in recent:
                st = db.query(Student).filter(Student.id == p.student_id).first()
                sname = st.name if st else "Unknown"
                lines.append(f"  - {p.receipt_no}: ₹{p.amount:,.0f} by {sname} on {p.payment_date}")
        return "\n".join(lines), {"total_collected": total_collected, "total_pending": total_pending, "total_students": total_students}

    elif action == "get_pending_fees":
        students = db.query(Student).filter(Student.pending_fees > 0).all()
        if not students:
            return "No pending fees. All students are fully paid.", {"students": [], "count": 0}
        lines = [f"Students with Pending Fees ({len(students)}):"]
        s_data = []
        for s in students:
            s_data.append({"name": s.name, "pending": s.pending_fees, "total": s.total_fees})
            lines.append(f"- {s.name}: ₹{s.pending_fees:,.0f} pending of ₹{s.total_fees:,.0f}")
        return "\n".join(lines), {"students": s_data, "count": len(students)}

    elif action == "get_staff_attendance":
        today = date.today()
        records = db.query(StaffAttendance).filter(StaffAttendance.date == today).all()
        all_staff = db.query(Staff).all()
        present_names = []
        absent_names = []
        late_names = []
        attended_ids = {r.staff_id for r in records}
        for r in records:
            st = db.query(Staff).filter(Staff.id == r.staff_id).first()
            name = f"{st.user.first_name} {st.user.last_name}" if st and st.user else "Unknown"
            if r.status == "Late":
                late_names.append(name)
            else:
                present_names.append(name)
        for s in all_staff:
            if s.id not in attended_ids:
                name = f"{s.user.first_name} {s.user.last_name}" if s.user else "Unknown"
                absent_names.append(name)
        lines = [
            f"Staff Attendance for {today.strftime('%d %b %Y')}:",
            f"Present: {len(present_names)} | Late: {len(late_names)} | Absent: {len(absent_names)}",
        ]
        if present_names:
            lines.append(f"Present: {', '.join(present_names)}")
        if late_names:
            lines.append(f"Late: {', '.join(late_names)}")
        if absent_names:
            lines.append(f"Absent: {', '.join(absent_names)}")
        return "\n".join(lines), {"present": present_names, "late": late_names, "absent": absent_names}

    elif action == "get_leaves":
        pending = db.query(StudentLeave).filter(StudentLeave.status == "Pending").all()
        if not pending:
            return "No pending leave requests.", {"leaves": [], "count": 0}
        lines = [f"Pending Leave Requests ({len(pending)}):"]
        l_data = []
        for l in pending:
            st = db.query(Student).filter(Student.id == l.student_id).first()
            sname = st.name if st else "Unknown"
            l_data.append({"student": sname, "start": str(l.start_date), "end": str(l.end_date), "reason": l.reason})
            lines.append(f"- {sname}: {l.start_date} to {l.end_date} ({l.reason})")
        return "\n".join(lines), {"leaves": l_data, "count": len(pending)}

    elif action == "get_daily_reports":
        from app.modules.batches.services_report import get_all_reports
        reports = get_all_reports(db)
        if not reports:
            return "No daily topic reports found yet. Staff can submit daily reports from the Batches page.", {"reports": [], "count": 0}
        lines = [f"Daily Topic Reports ({len(reports)} total):"]
        r_data = []
        for r in reports:
            batch_name = r.batch.name if r.batch else "Unknown"
            staff_name = f"{r.staff.user.first_name} {r.staff.user.last_name}" if r.staff and r.staff.user else "Unknown"
            r_data.append({
                "batch": batch_name,
                "staff": staff_name,
                "date": str(r.date),
                "topics": r.topics_covered,
            })
            lines.append(f"- [{r.date}] {batch_name} by {staff_name}: {r.topics_covered[:80]}")
        return "\n".join(lines), {"reports": r_data, "count": len(reports)}

    return f"Unknown action: {action}", {"error": f"Unknown action '{action}'"}


def _match_action(message: str) -> tuple[str, dict]:
    """Match user message to an action using keyword scanning."""
    msg_lower = message.lower().strip()
    best_action = None
    best_score = 0

    for action, keywords in ACTION_KEYWORDS.items():
        score = 0
        for kw in keywords:
            if kw.lower() in msg_lower:
                score += len(kw)
        if score > best_score:
            best_score = score
            best_action = action

    params = {}
    if best_action in ("get_students", "get_staff"):
        search_match = re.search(r'(?:about|named?|called?|search|find|மண்ட|தேடு)\s+(\w+)', msg_lower)
        if search_match:
            params["search"] = search_match.group(1)

    if best_action in ("assign_task", "create_task"):
        staff_match = re.search(r'(?:to|assign|delegate|க்கு)\s+(\w+(?:\s+\w+)?)', msg_lower)
        if staff_match:
            params["staff_name"] = staff_match.group(1)
        title_match = re.search(r'(?:to|about|regarding|for)\s+(.+)', msg_lower)
        if title_match and not params.get("staff_name"):
            params["title"] = title_match.group(1)[:100]

    return best_action, params


def process_ai_message(db: Session, message: str, current_user_id: str) -> dict:
    """Full AI agent pipeline: gather context -> match action -> execute -> respond."""

    action, params = _match_action(message)

    if action:
        result_text, raw_data = _execute_action(db, action, params, current_user_id)
        suggestions = _get_suggestions(action)
        return {
            "reply": result_text,
            "action_taken": action,
            "action_data": raw_data,
            "suggestions": suggestions,
        }

    if not settings.GEMINI_API_KEY:
        ctx = _gather_system_context(db)
        return {
            "reply": _fallback_response(message, ctx),
            "action_taken": None,
            "action_data": None,
            "suggestions": ["Show pending tasks", "Check attendance", "View institute stats"],
        }

    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel(
        model_name="gemini-2.0-flash",
        system_instruction=SYSTEM_PROMPT
    )

    ctx = _gather_system_context(db)
    context_str = json.dumps(ctx, indent=1, default=str)

    prompt = f"""=== LIVE SYSTEM DATA ===
{context_str}
=== END SYSTEM DATA ===

User message: "{message}"

Analyze the user's intent. If it matches an action, respond with ONLY the JSON.
If it's a question about the data, answer using the system data above.
If it's conversational, respond naturally as the AI Manager."""

    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            parts = text.split("```")
            text = parts[1] if len(parts) > 1 else text
            if text.startswith("json"):
                text = text[4:]
            text = text.strip()

        if text.startswith("{") and "action" in text:
            try:
                cmd = json.loads(text)
                gemini_action = cmd.pop("action", None)
                if gemini_action:
                    result_text, raw_data = _execute_action(db, gemini_action, cmd, current_user_id)
                    return {
                        "reply": result_text,
                        "action_taken": gemini_action,
                        "action_data": raw_data,
                        "suggestions": _get_suggestions(gemini_action),
                    }
            except json.JSONDecodeError:
                pass

        return {
            "reply": text,
            "action_taken": None,
            "action_data": None,
            "suggestions": _get_suggestions("conversation"),
        }
    except Exception as e:
        return {
            "reply": f"Error communicating with AI: {str(e)}",
            "action_taken": None,
            "action_data": None,
            "suggestions": [],
        }


def _fallback_response(message: str, ctx: dict) -> str:
    """Generate a response without Gemini when API key is missing."""
    msg = message.lower()
    if any(kw in msg for kw in ["hi", "hello", "hey", "வணக்கம்", "ஹாய்"]):
        return (
            "Hello! I'm Zhahi Tech Training AI Agent.\n\n"
            f"System Status: {ctx['total_students']} students, {ctx['total_staff']} staff, "
            f"{ctx['total_courses']} courses, {ctx['total_batches']} active batches.\n"
            f"Today's Attendance: {ctx['today_attendance_pct']}%\n"
            f"Pending Tasks: {ctx['pending_tasks']}\n\n"
            "I can help you with: tasks, attendance, students, staff, courses, batches, reports, and insights."
        )
    return (
        "I can help you with:\n"
        "- View pending tasks and reports\n"
        "- Check attendance\n"
        "- List students, staff, courses, batches\n"
        "- Get institute overview and AI insights\n"
        "- Create tasks and courses\n\n"
        "Try: 'Show pending tasks' or 'Check today's attendance'"
    )


def _get_suggestions(action: str) -> list[str]:
    """Return contextual follow-up suggestions based on the last action."""
    mapping = {
        "get_reports": ["Assign a new task", "Check attendance", "View staff list"],
        "assign_task": ["View all pending tasks", "Check attendance", "View staff list"],
        "get_attendance": ["Get low attendance alerts", "View batch details", "View dashboard"],
        "get_students": ["Search for a specific student", "View batches", "Check attendance"],
        "get_staff": ["Assign task to staff", "View staff details", "View dashboard"],
        "get_courses": ["Create a new course", "View batches", "View fees"],
        "get_batches": ["View batch students", "Enroll students", "View dashboard"],
        "get_dashboard": ["View pending tasks", "Check attendance", "View at-risk students"],
        "get_low_attendance": ["Get attendance report", "View student details", "Get AI insights"],
        "create_course": ["View all courses", "Create a batch", "View dashboard"],
        "create_task": ["View all tasks", "Assign another task", "View staff"],
        "get_ai_insights": ["View dashboard", "Check low attendance", "View pending tasks"],
        "get_fees": ["View pending fees", "Record a payment", "View fee summary"],
        "get_pending_fees": ["Record a payment", "View all fees", "View student details"],
        "get_staff_attendance": ["Set staff preference", "View staff list", "View dashboard"],
        "get_leaves": ["Approve a leave", "Reject a leave", "View student list"],
        "get_daily_reports": ["View batch details", "Submit a report", "Check attendance"],
        "conversation": ["Show pending tasks", "Check attendance", "View institute stats"],
    }
    return mapping.get(action, ["Show dashboard", "View tasks", "Check attendance"])
