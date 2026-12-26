from app.db.database import AttrDict


class CourseMaterial(AttrDict):
    collection_name = "course_materials"


class StudentAssignment(AttrDict):
    collection_name = "student_assignments"


class StudentAssignmentSubmission(AttrDict):
    collection_name = "student_assignment_submissions"


class StudentProject(AttrDict):
    collection_name = "student_projects"


class StudentAssessment(AttrDict):
    collection_name = "student_assessments"


class StudentAssessmentResult(AttrDict):
    collection_name = "student_assessment_results"


class SupportTicket(AttrDict):
    collection_name = "support_tickets"
