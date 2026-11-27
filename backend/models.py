
from sqlalchemy import Column, Integer, String, DateTime, Date, func
from database import Base
from sqlalchemy import Time, ForeignKey, UniqueConstraint, Boolean, Text

# User table - Registration and Login
class User(Base):
    __tablename__ = "users"
    __table_args__ = {"schema": "employee"}

    user_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    mobile = Column(String(10), nullable=False)
    password = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

# Employee table - Employee Management
class Employee(Base):
    __tablename__ = "employees"
    __table_args__ = {"schema": "employee"}

    employee_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    mobile = Column(String(10), nullable=False)
    gender = Column(String(20), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    address = Column(Text, nullable=True)
    department = Column(String(100), default="Not Assigned")
    designation = Column(String(100), default="Not Assigned")
    joining_date = Column(Date, server_default=func.current_date())
    status = Column(String(20), default="Active")
    created_at = Column(DateTime, server_default=func.now())
    is_deleted = Column(Boolean, default=False, nullable=False)

class Attendance(Base):
    __tablename__ = "attendance"

    __table_args__ = (
        UniqueConstraint(
            "employee_id",
            "attendance_date",
            name="unique_employee_attendance"
        ),
        {"schema": "employee"}
    )

    attendance_id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employee.employees.employee_id"),
        nullable=False
    )

    attendance_date = Column(Date, nullable=False)

    check_in = Column(Time, nullable=True)
    check_out = Column(Time, nullable=True)

    status = Column(String(20), nullable=False, default="Absent")

    created_at = Column(DateTime, server_default=func.now())


# Holiday table - Tamil Nadu Government Public Holidays
class Holiday(Base):
    __tablename__ = "holidays"

    __table_args__ = {"schema": "employee"}

    holiday_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    holiday_date = Column(
        Date,
        nullable=False,
        unique=True
    )

    holiday_name = Column(
        String(150),
        nullable=False
    )

    holiday_type = Column(
        String(30),
        nullable=False,
        default="Public"
    )

class Admin(Base):
    __tablename__ = "admins"
    __table_args__ = {"schema": "employee"}

    admin_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())


# Leave Request table
class LeaveRequest(Base):
    __tablename__ = "leaves"
    __table_args__ = {"schema": "employee"}

    leave_id = Column(Integer, primary_key=True, index=True)

    employee_id = Column(
        Integer,
        ForeignKey("employee.employees.employee_id"),
        nullable=False
    )

    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)

    reason = Column(Text, nullable=False)

    # NEW: Admin's explanation when rejecting leave
    rejection_reason = Column(Text, nullable=True)

    status = Column(
        String(20),
        nullable=False,
        default="Pending"
    )

    reviewed_by = Column(
        Integer,
        ForeignKey("employee.admins.admin_id"),
        nullable=True
    )

    reviewed_at = Column(DateTime, nullable=True)

    created_at = Column(
        DateTime,
        server_default=func.now()
    )