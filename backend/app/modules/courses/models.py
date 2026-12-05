from sqlalchemy import Column, String, Integer, Float, Boolean, Text
from sqlalchemy.orm import relationship
from app.db.base import Base

class Course(Base):
    __tablename__ = "courses"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    duration_weeks = Column(Integer, nullable=False)
    fees = Column(Float, nullable=False)
    offer_fees = Column(Float, nullable=True, default=0.0)
    final_fees = Column(Float, nullable=True, default=0.0)
    is_active = Column(Boolean, default=True)

    batches = relationship("Batch", back_populates="course")
