
from database import SessionLocal
from models import Admin
from auth import hash_password

db = SessionLocal()

try:
    admin_email = "admin@company.com"

    # Check whether the admin already exists
    existing_admin = db.query(Admin).filter(
        Admin.email == admin_email
    ).first()

    if existing_admin:
        print("Admin account already exists.")

    else:
        new_admin = Admin(
            full_name="System Administrator",
            email="soundarya2003@gmail.com",
            password=hash_password("Soundarya@2003")
        )

        db.add(new_admin)
        db.commit()

        print("Admin account created successfully!")

except Exception as error:
    db.rollback()
    print("Error creating admin:", error)

finally:
    db.close()
