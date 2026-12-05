import uuid
from datetime import datetime, date, time
from sqlalchemy import Column, String, Date, Time as SQLTime, DateTime, Integer, ForeignKey, JSON, Uuid, Float, Boolean, Text
from sqlalchemy.orm import relationship
from app.db.base import Base

class InternshipProgram(Base):
    __tablename__ = "internship_programs"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    department = Column(String, nullable=False)
    duration = Column(String, nullable=False)  # e.g., "3 Months", "6 Months"
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    internship_type = Column(String, default="Full-time")  # Full-time, Part-time, Remote
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    interns = relationship("Intern", back_populates="program")


class Intern(Base):
    __tablename__ = "interns"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), unique=True, nullable=True)
    intern_id = Column(String, unique=True, index=True, nullable=False)  # e.g. INT-2026-001
    program_id = Column(Integer, ForeignKey("internship_programs.id"), nullable=True)
    mentor_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    
    name = Column(String, nullable=False, index=True)
    email = Column(String, nullable=False, unique=True, index=True)
    mobile_no = Column(String, nullable=True)
    course = Column(String, nullable=True)
    department = Column(String, nullable=True)
    mode = Column(String, default="Training mode", nullable=True)  # Training mode, Guided mode, Work mode
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    venue = Column(String, nullable=True)
    timing = Column(String, nullable=True)
    major = Column(String, nullable=True)
    duration = Column(String, nullable=True)
    institution = Column(String, nullable=True)
    year_of_passing = Column(Integer, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    actual_start_month = Column(String, nullable=True)
    actual_end_month = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    linkedin_url = Column(String, nullable=True)
    project_count = Column(Integer, nullable=True, default=0)
    english_class_taken = Column(String, nullable=True)
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    status = Column(String, default="ACTIVE", index=True)  # ACTIVE, COMPLETED, ON_HOLD, TERMINATED
    is_certificate_approved = Column(Boolean, default=False)
    resource_access_status = Column(String, default="LOCKED")
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User")
    program = relationship("InternshipProgram", back_populates="interns")
    mentor = relationship("Staff")
    batch = relationship("Batch", backref="interns")
    tasks = relationship("InternTask", back_populates="intern", cascade="all, delete-orphan")
    projects = relationship("InternProject", back_populates="intern", cascade="all, delete-orphan")
    daily_reports = relationship("InternDailyReport", back_populates="intern", cascade="all, delete-orphan")
    weekly_reports = relationship("InternWeeklyReport", back_populates="intern", cascade="all, delete-orphan")
    evaluations = relationship("InternEvaluation", back_populates="intern", cascade="all, delete-orphan")
    meetings = relationship("InternMeeting", back_populates="intern", cascade="all, delete-orphan")
    attendance_records = relationship("InternAttendance", back_populates="intern", cascade="all, delete-orphan")


class InternTask(Base):
    __tablename__ = "intern_tasks"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    priority = Column(String, default="MEDIUM")  # LOW, MEDIUM, HIGH, URGENT
    due_date = Column(Date, nullable=True)
    status = Column(String, default="ASSIGNED")  # ASSIGNED, IN_PROGRESS, SUBMITTED, UNDER_REVIEW, REVISION_REQUIRED, APPROVED, COMPLETED
    submission_link = Column(String, nullable=True)
    submission_notes = Column(Text, nullable=True)
    mentor_remarks = Column(Text, nullable=True)
    assigned_by = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    intern = relationship("Intern", back_populates="tasks")
    assigner = relationship("User")


class InternProject(Base):
    __tablename__ = "intern_projects"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    requirements = Column(Text, nullable=True)
    technologies = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    live_demo_url = Column(String, nullable=True)
    documents = Column(JSON, nullable=True)
    status = Column(String, default="PROPOSED")  # PROPOSED, IN_PROGRESS, SUBMITTED, UNDER_REVIEW, EVALUATED
    submitted_at = Column(DateTime, nullable=True)
    reviewed_by = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    feedback = Column(Text, nullable=True)
    score = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    intern = relationship("Intern", back_populates="projects")
    reviewer = relationship("Staff")


class InternDailyReport(Base):
    __tablename__ = "intern_daily_reports"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    report_date = Column(Date, nullable=False, default=date.today)
    tasks_completed = Column(Text, nullable=False)
    work_description = Column(Text, nullable=False)
    technologies_used = Column(String, nullable=True)
    challenges = Column(Text, nullable=True)
    next_day_plan = Column(Text, nullable=True)
    status = Column(String, default="SUBMITTED")  # SUBMITTED, REVIEWED
    mentor_remarks = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    intern = relationship("Intern", back_populates="daily_reports")


class InternWeeklyReport(Base):
    __tablename__ = "intern_weekly_reports"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    week_number = Column(Integer, nullable=False)
    summary = Column(Text, nullable=False)
    completed_tasks = Column(Text, nullable=True)
    pending_tasks = Column(Text, nullable=True)
    progress = Column(Float, default=0.0)
    learning_outcomes = Column(Text, nullable=True)
    status = Column(String, default="SUBMITTED")  # SUBMITTED, REVIEWED
    mentor_feedback = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    intern = relationship("Intern", back_populates="weekly_reports")


class InternEvaluation(Base):
    __tablename__ = "intern_evaluations"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    mentor_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    technical_score = Column(Float, default=0.0)
    communication_score = Column(Float, default=0.0)
    problem_solving_score = Column(Float, default=0.0)
    report_submission_score = Column(Float, default=0.0)
    overall_score = Column(Float, default=0.0)
    remarks = Column(Text, nullable=True)
    evaluated_at = Column(DateTime, default=datetime.utcnow)

    intern = relationship("Intern", back_populates="evaluations")
    mentor = relationship("Staff")


class InternMeeting(Base):
    __tablename__ = "intern_meetings"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    mentor_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    meeting_date = Column(Date, nullable=False)
    meeting_time = Column(SQLTime, nullable=False)
    agenda = Column(String, nullable=False)
    meeting_link = Column(String, nullable=True)
    status = Column(String, default="SCHEDULED")  # SCHEDULED, COMPLETED, CANCELLED
    created_at = Column(DateTime, default=datetime.utcnow)

    intern = relationship("Intern", back_populates="meetings")
    mentor = relationship("Staff")


class InternAttendance(Base):
    __tablename__ = "intern_attendance"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    intern_id = Column(Uuid(as_uuid=True), ForeignKey("interns.id"), nullable=False, index=True)
    date = Column(Date, nullable=False, default=date.today)
    login_time = Column(DateTime, nullable=True)
    logout_time = Column(DateTime, nullable=True)
    status = Column(String, default="PRESENT")  # PRESENT, ABSENT, HALF_DAY
    work_mode = Column(String, default="Office")  # Office, Remote
    notes = Column(String, nullable=True)

    intern = relationship("Intern", back_populates="attendance_records")
