from app.core.security import get_password_hash, verify_password

password = "admin123"

hashed = get_password_hash(password)

print("Generated Hash:", hashed)
print("Verify:", verify_password(password, hashed))