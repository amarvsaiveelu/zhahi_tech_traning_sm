from sqlalchemy import inspect, text
from app.db.database import engine
from app.db.base import Base
# Import all models to ensure full registry
from app.main import app
import app.modules.admissions.models

print("Migrating admissions models to database...")
Base.metadata.create_all(bind=engine)

insp = inspect(engine)
if "admission_enquiries" in insp.get_table_names():
    existing_cols = {c["name"] for c in insp.get_columns("admission_enquiries")}
    new_cols = [
        ("department", "VARCHAR"),
        ("experience", "TEXT"),
        ("start_date", "VARCHAR"),
        ("end_month", "VARCHAR"),
    ]
    with engine.begin() as conn:
        for col_name, col_type in new_cols:
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE admission_enquiries ADD COLUMN {col_name} {col_type}"))
                print(f"Added column {col_name} to admission_enquiries")

print("Admissions tables migrated successfully!")
