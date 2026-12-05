from pydantic import BaseModel, ConfigDict, model_validator, field_validator
from typing import Optional, List, Any, Union
from uuid import UUID
from datetime import date, datetime

def parse_flexible_date(v: Any) -> Optional[date]:
    if not v:
        return None
    if isinstance(v, date) and not isinstance(v, datetime):
        return v
    if isinstance(v, datetime):
        return v.date()
    if isinstance(v, str):
        v = v.strip()
        if not v:
            return None
        # Handle '2026-12-31' or '2026-12-31T23:59:59Z'
        if 'T' in v:
            v = v.split('T')[0]
        try:
            return date.fromisoformat(v)
        except Exception:
            return None
    return None

def parse_flexible_datetime(v: Any) -> Optional[datetime]:
    if not v:
        return None
    if isinstance(v, datetime):
        return v
    if isinstance(v, date):
        return datetime(v.year, v.month, v.day)
    if isinstance(v, str):
        v = v.strip()
        if not v:
            return None
        try:
            if v.endswith('Z'):
                v = v[:-1]
            return datetime.fromisoformat(v)
        except Exception:
            return None
    return None

class PlacementJobBase(BaseModel):
    model_config = ConfigDict(extra='ignore')
    company_name: str
    company_logo: Optional[str] = None
    company_website: Optional[str] = None
    company_location: Optional[str] = None
    company_description: Optional[str] = None
    
    role_title: str
    job_type: Optional[str] = "Full-time"
    experience_level: Optional[str] = "Fresher (0-1 Year)"
    salary_package: Optional[str] = None
    responsibilities: Optional[str] = None
    skills_required: Optional[List[str]] = []
    eligibility_criteria: Optional[str] = None
    
    application_link: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    contact_person: Optional[str] = None
    
    deadline: Optional[date] = None
    status: Optional[str] = "OPEN"

    @model_validator(mode='before')
    @classmethod
    def map_aliases(cls, data: Any) -> Any:
        if isinstance(data, dict):
            # Aliases mapping
            if 'company_logo_url' in data and not data.get('company_logo'):
                data['company_logo'] = data['company_logo_url']
            if 'location' in data and not data.get('company_location'):
                data['company_location'] = data['location']
            if 'company_profile' in data and not data.get('company_description'):
                data['company_description'] = data['company_profile']
            if 'package_lpa' in data and not data.get('salary_package'):
                data['salary_package'] = data['package_lpa']
            if 'application_url' in data and not data.get('application_link'):
                data['application_link'] = data['application_url']
            if 'deadline' in data:
                data['deadline'] = parse_flexible_date(data['deadline'])
        return data

class PlacementJobCreate(PlacementJobBase):
    pass

class PlacementJobUpdate(BaseModel):
    model_config = ConfigDict(extra='ignore')
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    company_website: Optional[str] = None
    company_location: Optional[str] = None
    company_description: Optional[str] = None
    
    role_title: Optional[str] = None
    job_type: Optional[str] = None
    experience_level: Optional[str] = None
    salary_package: Optional[str] = None
    responsibilities: Optional[str] = None
    skills_required: Optional[List[str]] = None
    eligibility_criteria: Optional[str] = None
    
    application_link: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    contact_person: Optional[str] = None
    
    deadline: Optional[date] = None
    status: Optional[str] = None

    @model_validator(mode='before')
    @classmethod
    def map_update_aliases(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'company_logo_url' in data and not data.get('company_logo'):
                data['company_logo'] = data['company_logo_url']
            if 'location' in data and not data.get('company_location'):
                data['company_location'] = data['location']
            if 'company_profile' in data and not data.get('company_description'):
                data['company_description'] = data['company_profile']
            if 'package_lpa' in data and not data.get('salary_package'):
                data['salary_package'] = data['package_lpa']
            if 'application_url' in data and not data.get('application_link'):
                data['application_link'] = data['application_url']
            if 'deadline' in data:
                data['deadline'] = parse_flexible_date(data['deadline'])
        return data

class PlacementJobOut(PlacementJobBase):
    id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
    applications_count: Optional[int] = 0

    # Frontend convenient aliases
    location: Optional[str] = None
    company_profile: Optional[str] = None
    package_lpa: Optional[str] = None
    application_url: Optional[str] = None
    company_logo_url: Optional[str] = None

    @model_validator(mode='after')
    def populate_aliases(self) -> 'PlacementJobOut':
        self.location = self.company_location
        self.company_profile = self.company_description
        self.package_lpa = self.salary_package
        self.application_url = self.application_link
        self.company_logo_url = self.company_logo
        return self

    class Config:
        from_attributes = True

class PlacementApplicationCreate(BaseModel):
    job_id: UUID
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    notes: Optional[str] = None

class PlacementApplicationStatusUpdate(BaseModel):
    model_config = ConfigDict(extra='ignore')
    status: str
    interview_date: Optional[datetime] = None
    remarks: Optional[str] = None

    @model_validator(mode='before')
    @classmethod
    def map_app_status_aliases(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if 'interview_scheduled_at' in data and not data.get('interview_date'):
                data['interview_date'] = parse_flexible_datetime(data['interview_scheduled_at'])
            elif 'interview_date' in data:
                data['interview_date'] = parse_flexible_datetime(data['interview_date'])
            if 'hr_notes' in data and not data.get('remarks'):
                data['remarks'] = data['hr_notes']
        return data

class PlacementApplicationOut(BaseModel):
    id: UUID
    job_id: UUID
    student_id: UUID
    student_name: Optional[str] = None
    student_email: Optional[str] = None
    student_phone: Optional[str] = None
    roll_number: Optional[str] = None
    resume_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    notes: Optional[str] = None
    status: str
    interview_date: Optional[datetime] = None
    remarks: Optional[str] = None
    applied_at: datetime
    job_title: Optional[str] = None
    role_title: Optional[str] = None
    company_name: Optional[str] = None

    # Aliases
    interview_scheduled_at: Optional[str] = None
    hr_notes: Optional[str] = None

    @model_validator(mode='after')
    def populate_app_aliases(self) -> 'PlacementApplicationOut':
        self.role_title = self.job_title
        if self.interview_date:
            self.interview_scheduled_at = self.interview_date.isoformat()
        self.hr_notes = self.remarks
        return self

    class Config:
        from_attributes = True
