import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, Uuid
from app.db.base import Base


class CounselingEnquiry(Base):
    __tablename__ = "counseling_enquiries"

    id = Column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    enquiry_no = Column(String, unique=True, index=True, nullable=False)
    full_name = Column(String, nullable=False, index=True)
    email = Column(String, nullable=False, index=True)
    phone = Column(String, nullable=False, index=True)
    status = Column(String, nullable=False, default="New", index=True)
    # Statuses: New, Contacted, Follow-up Required, Counseling Completed, Converted to Admission, Closed
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
