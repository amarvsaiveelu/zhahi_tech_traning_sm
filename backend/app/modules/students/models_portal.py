import uuid
from datetime import datetime, date
from sqlalchemy import Column, String, Date, DateTime, Integer, ForeignKey, JSON, Uuid, Float, Boolean, Text
from sqlalchemy.orm import relationship
from app.db.base import Base

class CourseMaterial(Base):
    __tablename__ = "course_materials"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False, index=True)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    material_type = Column(String, default="PDF")  # PDF, DOCUMENT, VIDEO_LINK, SLIDES
    file_url = Column(String, nullable=False)
    file_size_mb = Column(Float, nullable=True)
    uploaded_by_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    course = relationship("Course")
    uploaded_by = relationship("Staff")


class StudentAssignment(Base):
    __tablename__ = "student_assignments"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False, index=True)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=False)
    due_date = Column(Date, nullable=False)
    max_marks = Column(Integer, default=100)
    created_by_id = Column(Uuid(as_uuid=True), ForeignKey("staff.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    submissions = relationship("StudentAssignmentSubmission", back_populates="assignment", cascade="all, delete-orphan")


class StudentAssignmentSubmission(Base):
    __tablename__ = "student_assignment_submissions"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    assignment_id = Column(Uuid(as_uuid=True), ForeignKey("student_assignments.id"), nullable=False, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False, index=True)
    submission_link = Column(String, nullable=True)
    submission_text = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    marks_obtained = Column(Float, nullable=True)
    feedback = Column(Text, nullable=True)
    status = Column(String, default="SUBMITTED")  # SUBMITTED, GRADED, REVISION_NEEDED

    assignment = relationship("StudentAssignment", back_populates="submissions")
    student = relationship("Student")


class StudentProject(Base):
    __tablename__ = "student_projects"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False, index=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    requirements = Column(Text, nullable=True)
    technologies = Column(String, nullable=True)
    github_url = Column(String, nullable=True)
    live_demo_url = Column(String, nullable=True)
    status = Column(String, default="IN_PROGRESS")  # IN_PROGRESS, SUBMITTED, EVALUATED
    submitted_at = Column(DateTime, nullable=True)
    score = Column(Float, nullable=True)
    trainer_remarks = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    student = relationship("Student")


class StudentAssessment(Base):
    __tablename__ = "student_assessments"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    course_id = Column(Integer, ForeignKey("courses.id"), nullable=False, index=True)
    batch_id = Column(Uuid(as_uuid=True), ForeignKey("batches.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    assessment_date = Column(Date, nullable=False)
    duration_minutes = Column(Integer, default=60)
    total_marks = Column(Integer, default=100)
    pass_marks = Column(Integer, default=50)
    created_at = Column(DateTime, default=datetime.utcnow)

    results = relationship("StudentAssessmentResult", back_populates="assessment", cascade="all, delete-orphan")


class StudentAssessmentResult(Base):
    __tablename__ = "student_assessment_results"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    assessment_id = Column(Uuid(as_uuid=True), ForeignKey("student_assessments.id"), nullable=False, index=True)
    student_id = Column(Uuid(as_uuid=True), ForeignKey("students.id"), nullable=False, index=True)
    marks_obtained = Column(Float, nullable=False)
    status = Column(String, default="PASSED")  # PASSED, FAILED
    remarks = Column(Text, nullable=True)
    completed_at = Column(DateTime, default=datetime.utcnow)

    assessment = relationship("StudentAssessment", back_populates="results")
    student = relationship("Student")


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(Uuid(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)
    portal_type = Column(String, default="STUDENT")  # STUDENT, INTERN
    category = Column(String, nullable=False)  # Academic, Technical, Fee, Mentorship, General
    subject = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    priority = Column(String, default="MEDIUM")  # LOW, MEDIUM, HIGH
    status = Column(String, default="OPEN")  # OPEN, IN_PROGRESS, RESOLVED, CLOSED
    resolution_notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)

    user = relationship("User")
