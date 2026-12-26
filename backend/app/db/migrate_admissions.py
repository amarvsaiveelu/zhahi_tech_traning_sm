from app.db.database import db

print("Ensuring MongoDB indexes for admissions...")
db["admission_enquiries"].create_index("id", unique=True)
db["admission_enquiries"].create_index("token", unique=True)
db["admission_enquiries"].create_index("enquiry_no", unique=True)
db["admission_email_logs"].create_index("enquiry_id")
print("Admissions collections and indexes ready!")
