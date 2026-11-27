
from routers.reports import router as reports_router
import calendar

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    Query
)

from pydantic import BaseModel
from typing import Optional

from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_
from sqlalchemy.exc import IntegrityError

from datetime import datetime, date as Date, time, timedelta
from zoneinfo import ZoneInfo

from math import ceil

from database import get_db
from models import User, Employee, Attendance, Holiday, Admin, LeaveRequest

from schemas import (
    RegisterSchema,
    LoginSchema,
    EmployeeCreateSchema,
    AttendanceCreateSchema,
    EmployeeProfileUpdateSchema,
    LeaveRequestCreateSchema,
    LeaveStatusUpdateSchema
)

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
    create_admin_access_token,
    verify_admin_access_token
)

from attendance_scheduler import (
    start_attendance_scheduler,
    stop_attendance_scheduler
)

class EmployeeProfileUpdateSchema(BaseModel):
    first_name: str
    last_name: str = ""
    mobile: str
    gender: Optional[str] = None
    date_of_birth: Optional[Date] = None
    address: Optional[str] = None

app = FastAPI()

# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

# --------------------------------------------------
# HELPER FUNCTION - EMPLOYEE RESPONSE
# --------------------------------------------------

def employee_response(emp):
    return {
        "employee_id": emp.employee_id,
        "full_name": emp.full_name,
        "email": emp.email,
        "mobile": emp.mobile,
        "gender": emp.gender,
        "date_of_birth": emp.date_of_birth,
        "address": emp.address,
        "department": emp.department,
        "designation": emp.designation,
        "joining_date": emp.joining_date,
        "status": emp.status
    }

# --------------------------------------------------
# REGISTER - Uses employee.users
# --------------------------------------------------

@app.post("/register")
def register_user(
    data: RegisterSchema,
    db: Session = Depends(get_db)
):

    if data.password != data.confirm_password:
        raise HTTPException(
            status_code=400,
            detail="Passwords do not match."
        )

    existing_user = db.query(User).filter(
        func.lower(User.email) == data.email.lower()
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered. Please login."
        )

    new_user = User(
        full_name=data.full_name,
        email=data.email.lower(),
        mobile=data.mobile,
        password=hash_password(data.password)
    )

    try:

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email already registered. Please login."
        )

    return {
        "message": "Registration successful.",
        "user_id": new_user.user_id,
        "full_name": new_user.full_name
    }

# --------------------------------------------------
# LOGIN - Uses employee.users
# --------------------------------------------------

@app.post("/login")
def login_user(
    data: LoginSchema,
    db: Session = Depends(get_db)
):
    # Find registered user
    login_email = data.email.strip().lower()

    user = db.query(User).filter(
        func.lower(func.trim(User.email)) == login_email
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="Email not found. Please sign up first."
        )

    # Verify password
    if not verify_password(data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Incorrect password. Please try again."
        )

    # Find matching active, non-deleted employee
    employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) ==
        func.lower(func.trim(user.email)),
        func.lower(func.trim(Employee.status)) == "active",
        Employee.is_deleted.is_(False)
    ).first()

    # Prevent inactive or permanently removed employees from logging in
    if not employee:
        raise HTTPException(
            status_code=403,
            detail="Your employee account is inactive or removed. Please contact the administrator."
        )

    # Record automatic attendance check-in
    now = get_indian_time()
    today = now.date()

    check_in_time = now.time().replace(
        tzinfo=None,
        microsecond=0
    )

    attendance = db.query(Attendance).filter(
        Attendance.employee_id == employee.employee_id,
        Attendance.attendance_date == today
    ).first()

    if not attendance:
        attendance = Attendance(
            employee_id=employee.employee_id,
            attendance_date=today,
            check_in=check_in_time,
            status=(
                "Present"
                if now.time() <= time(9, 45)
                else "Late"
            )
        )

        db.add(attendance)

        print(
            f"Attendance created: {employee.full_name}, "
            f"Check-in: {check_in_time}"
        )

    elif not attendance.check_in:
        attendance.check_in = check_in_time

        attendance.status = (
            "Present"
            if now.time() <= time(9, 45)
            else "Late"
        )

        print(
            f"Attendance check-in updated: "
            f"{employee.full_name}, {check_in_time}"
        )

    else:
        print(
            f"Existing check-in preserved for "
            f"{employee.full_name}: {attendance.check_in}"
        )

    db.commit()

    # Generate JWT token
    token = create_access_token(user.user_id)

    return {
        "message": "Login successful.",
        "access_token": token,
        "token_type": "bearer",
        "user_id": user.user_id,
        "full_name": user.full_name,
        "email": user.email
    }


# --------------------------------------------------
# AUTHENTICATION - GET LOGGED-IN USER
# --------------------------------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    user_id = verify_access_token(token)

    if user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired session. Please login again."
        )

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found."
        )

    return user


# --------------------------------------------------
# AUTHENTICATION - GET LOGGED-IN ADMIN
# --------------------------------------------------

def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    admin_id = verify_admin_access_token(token)

    if admin_id is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid admin session. Please login again."
        )

    admin = db.query(Admin).filter(
        Admin.admin_id == admin_id
    ).first()

    if not admin:
        raise HTTPException(
            status_code=401,
            detail="Admin account not found."
        )

    return admin


# --------------------------------------------------
# AUTHENTICATION - ALLOW EMPLOYEES AND ADMINS
# --------------------------------------------------

def get_current_account(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    # Check admin authentication
    admin_id = verify_admin_access_token(token)

    if admin_id is not None:

        admin = db.query(Admin).filter(
            Admin.admin_id == admin_id
        ).first()

        if not admin:
            raise HTTPException(
                status_code=401,
                detail="Admin account not found."
            )

        return admin

    # Check employee authentication
    user_id = verify_access_token(token)

    if user_id is not None:

        user = db.query(User).filter(
            User.user_id == user_id
        ).first()

        if not user:
            raise HTTPException(
                status_code=401,
                detail="User account not found."
            )

        return user

    raise HTTPException(
        status_code=401,
        detail="Invalid or expired session. Please login again."
    )


# --------------------------------------------------
# REPORTS ROUTER - EMPLOYEE AND ADMIN ACCESS
# --------------------------------------------------

app.include_router(reports_router)

# --------------------------------------------------
# ADMIN PROFILE
# --------------------------------------------------

@app.get("/admin/auth/me")
def get_logged_in_admin(
    current_admin: Admin = Depends(get_current_admin)
):
    return {
        "admin_id": current_admin.admin_id,
        "full_name": current_admin.full_name,
        "email": current_admin.email,
        "role": "admin"
    }


# --------------------------------------------------
# EMPLOYEE PROFILE
# --------------------------------------------------

@app.get("/auth/me")
def get_logged_in_user(
    current_user: User = Depends(get_current_user)
):
    return {
        "user_id": current_user.user_id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": "employee"
    }

# --------------------------------------------------
# ADD EMPLOYEE
# POST /employees
# --------------------------------------------------

@app.post("/employees")
def add_employee(
    data: EmployeeCreateSchema,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    if data.status not in ["Active", "Inactive"]:
        raise HTTPException(
            status_code=400,
            detail="Status must be Active or Inactive."
        )

    # Normalize email before checking and saving.
    employee_email = data.email.strip().lower()

    # Check duplicate email only in the employees table.
    existing_employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) == employee_email
    ).first()

    if existing_employee:
        raise HTTPException(
            status_code=409,
            detail="Employee email already exists."
        )

    new_employee = Employee(
        full_name=data.full_name.strip(),
        email=employee_email,
        mobile=data.mobile.strip(),
        department=data.department.strip(),
        designation=data.designation.strip(),
        joining_date=data.joining_date or date.today(),
        status=data.status
    )

    try:
        db.add(new_employee)
        db.commit()
        db.refresh(new_employee)

    except IntegrityError as exc:
        db.rollback()

        # Log the actual PostgreSQL error in the backend terminal.
        print("DATABASE INTEGRITY ERROR:", str(exc.orig))

        error_message = str(exc.orig).lower()

        if "employees_email" in error_message or (
            "duplicate key" in error_message
            and "email" in error_message
        ):
            raise HTTPException(
                status_code=409,
                detail="Employee email already exists."
            )

        raise HTTPException(
            status_code=500,
            detail="Unable to save employee due to a database constraint error."
        )

    return {
        "message": "Employee added successfully.",
        "employee_id": new_employee.employee_id,
        "full_name": new_employee.full_name
    }

# --------------------------------------------------
# GET EMPLOYEES
# --------------------------------------------------

@app.get("/employees")
def get_employees(
    search: str = Query(default=""),
    department: str = Query(default=""),
    status: str = Query(default="All"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_account=Depends(get_current_account)
):
    # Exclude permanently deleted employees
    query = db.query(Employee).filter(
        Employee.is_deleted.is_(False)
    )

    # Search by employee name or email
    if search.strip():
        search_term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Employee.full_name.ilike(search_term),
                Employee.email.ilike(search_term)
            )
        )

    # Department filter
    if department.strip() and department.lower() != "all":
        query = query.filter(
            Employee.department == department
        )

    # Status filter
    if status.lower() in ["active", "inactive"]:
        query = query.filter(
            func.lower(Employee.status) == status.lower()
        )
    elif status.lower() != "all":
        raise HTTPException(
            status_code=400,
            detail="Invalid employee status filter."
        )

    # Total filtered records
    total = query.count()
    total_pages = ceil(total / page_size) if total > 0 else 0

    # Fetch current page
    employees = query.order_by(
        Employee.employee_id.desc()
    ).offset(
        (page - 1) * page_size
    ).limit(page_size).all()

    # Department dropdown options
    departments = db.query(
        Employee.department
    ).filter(
        Employee.is_deleted.is_(False),
        Employee.department.isnot(None),
        func.trim(Employee.department) != "",
        func.lower(func.trim(Employee.department)) != "not assigned"
    ).distinct().order_by(
        Employee.department
    ).all()

    department_list = [item[0] for item in departments]

    return {
        "items": [
            employee_response(emp)
            for emp in employees
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "departments": department_list
    }


# --------------------------------------------------
# GET RECENT EMPLOYEES - DASHBOARD
# --------------------------------------------------

@app.get("/employees/recent")
def get_recent_employees(
    db: Session = Depends(get_db),
    current_account=Depends(get_current_account)
):
    employees = db.query(Employee).filter(
        Employee.is_deleted.is_(False)
    ).order_by(
        Employee.employee_id.desc()
    ).limit(5).all()

    return [
        employee_response(emp)
        for emp in employees
    ]


# --------------------------------------------------
# DASHBOARD STATISTICS
# --------------------------------------------------

@app.get("/dashboard/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_account=Depends(get_current_account)
):
    # Exclude permanently deleted employees
    visible_employees = db.query(Employee).filter(
        Employee.is_deleted.is_(False)
    )

    total_employees = visible_employees.count()

    active_employees = visible_employees.filter(
        func.lower(Employee.status) == "active"
    ).count()

    inactive_employees = visible_employees.filter(
        func.lower(Employee.status) == "inactive"
    ).count()

    department_filter = [
        Employee.is_deleted.is_(False),
        Employee.department.isnot(None),
        func.trim(Employee.department) != "",
        func.lower(func.trim(Employee.department)) != "not assigned"
    ]

    department_count = db.query(
        func.count(func.distinct(Employee.department))
    ).filter(
        *department_filter
    ).scalar() or 0

    department_data = db.query(
        Employee.department,
        func.count(Employee.employee_id)
    ).filter(
        *department_filter
    ).group_by(
        Employee.department
    ).all()

    department_stats = [
        {
            "department": department,
            "count": count
        }
        for department, count in department_data
    ]

    return {
        "total_employees": total_employees,
        "active_employees": active_employees,
        "inactive_employees": inactive_employees,
        "department_count": department_count,
        "department_stats": department_stats
    }

# --------------------------------------------------
# UPDATE EMPLOYEE
# PUT /employees/{employee_id}
# --------------------------------------------------

@app.put("/employees/{employee_id}")
def update_employee(
    employee_id: int,
    data: EmployeeCreateSchema,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    if data.status not in ["Active", "Inactive"]:
        raise HTTPException(
            status_code=400,
            detail="Status must be Active or Inactive."
        )

    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id,
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    # Check whether another employee uses this email
    existing_employee = db.query(Employee).filter(
        func.lower(Employee.email) == data.email.lower(),
        Employee.employee_id != employee_id
    ).first()

    if existing_employee:
        raise HTTPException(
            status_code=409,
            detail="Employee email already exists."
        )

    employee.full_name = data.full_name
    employee.email = data.email.lower()
    employee.mobile = data.mobile
    employee.department = data.department
    employee.designation = data.designation
    employee.joining_date = data.joining_date or employee.joining_date
    employee.status = data.status

    try:
        db.commit()
        db.refresh(employee)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Employee email already exists."
        )

    return {
        "message": "Employee updated successfully.",
        "employee": employee_response(employee)
    }


# --------------------------------------------------
# SOFT DELETE EMPLOYEE
# DELETE /employees/{employee_id}
# Changes status to Inactive
# --------------------------------------------------

@app.delete("/employees/{employee_id}")
def delete_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id,
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    if employee.status == "Inactive":
        raise HTTPException(
            status_code=400,
            detail="Employee is already inactive."
        )

    employee.status = "Inactive"
    db.commit()

    return {
        "message": "Employee moved to inactive status successfully."
    }


# --------------------------------------------------
# PERMANENT DELETE EMPLOYEE
# DELETE /employees/{employee_id}/permanent
# Hides employee from EMS portal.
# Database and attendance records are retained.
# --------------------------------------------------

@app.delete("/employees/{employee_id}/permanent")
def permanently_delete_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    employee = db.query(Employee).filter(
        Employee.employee_id == employee_id,
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    # Hide employee from EMS and retain database records
    employee.status = "Inactive"
    employee.is_deleted = True

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to permanently delete employee."
        )

    return {
        "message": "Employee permanently removed from the EMS portal. Database and attendance records have been retained."
    }

# --------------------------------------------------
# SAVE ATTENDANCE
# POST /attendance
# --------------------------------------------------

@app.post("/attendance")
def save_attendance(
    data: AttendanceCreateSchema,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin)
):
    valid_statuses = ["Present", "Absent", "Late", "Half Day"]

    if data.status not in valid_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid attendance status."
        )

    employee = db.query(Employee).filter(
        Employee.employee_id == data.employee_id,
        func.lower(Employee.status) == "active",
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Active employee not found."
        )

    attendance = db.query(Attendance).filter(
        Attendance.employee_id == data.employee_id,
        Attendance.attendance_date == data.attendance_date
    ).first()

    if attendance:
        attendance.status = data.status
        attendance.check_in = data.check_in
        attendance.check_out = data.check_out
    else:
        attendance = Attendance(
            employee_id=data.employee_id,
            attendance_date=data.attendance_date,
            status=data.status,
            check_in=data.check_in,
            check_out=data.check_out
        )
        db.add(attendance)

    db.commit()
    db.refresh(attendance)

    return {
        "message": "Attendance saved successfully.",
        "attendance_id": attendance.attendance_id,
        "employee_id": attendance.employee_id,
        "attendance_date": attendance.attendance_date,
        "status": attendance.status
    }


# --------------------------------------------------
# GET ATTENDANCE
# GET /attendance
# --------------------------------------------------

@app.get("/attendance")
def get_attendance(
    attendance_date: Date = Query(default=None, alias="date"),
    db: Session = Depends(get_db),
    current_account=Depends(get_current_account)
):
    # Get today's date using Indian Standard Time
    today = get_indian_time().date()

    # Use the selected date or today's date
    selected_date = attendance_date or today

    # Get all active employees and their attendance for the selected date
    records = db.query(
        Employee,
        Attendance
    ).outerjoin(
        Attendance,
        and_(
            Attendance.employee_id == Employee.employee_id,
            Attendance.attendance_date == selected_date
        )
    ).filter(
        func.lower(Employee.status) == "active",
        Employee.is_deleted.is_(False)
    ).order_by(
        Employee.employee_id
    ).all()

    attendance_list = []

    # Check whether the selected previous date is a public holiday
    selected_date_is_public_holiday = (
        is_public_holiday(db, selected_date)
        if selected_date < today
        else False
    )

    for employee, attendance in records:

        status = "Not Marked"

        check_in = attendance.check_in if attendance else None
        check_out = attendance.check_out if attendance else None

        # ------------------------------------------
        # TODAY'S ATTENDANCE
        # ------------------------------------------

        if selected_date == today:

            if attendance and attendance.check_in:

                # Employee has logged out
                if attendance.check_out:

                    start = datetime.combine(
                        selected_date,
                        attendance.check_in
                    )

                    end = datetime.combine(
                        selected_date,
                        attendance.check_out
                    )

                    # Handle overnight duration
                    if end < start:
                        end += timedelta(days=1)

                    working_duration = end - start

                    # Four hours or less = Half Day
                    if working_duration <= timedelta(hours=4):
                        status = "Half Day"

                    # Check-in after 09:45 = Late
                    elif attendance.check_in.replace(
                        second=0,
                        microsecond=0
                    ) > time(9, 45):
                        status = "Late"

                    else:
                        status = "Present"

                # Employee has logged in but not logged out
                else:

                    if attendance.check_in.replace(
                        second=0,
                        microsecond=0
                    ) > time(9, 45):
                        status = "Late"

                    else:
                        status = "Present"

            # Employee has not logged in
            else:
                status = "Not Marked"

        # ------------------------------------------
        # FUTURE DATE
        # ------------------------------------------

        elif selected_date > today:
            status = "Not Marked"

        # ------------------------------------------
        # PREVIOUS DATE
        # ------------------------------------------

        elif attendance:

            # Preserve previously saved attendance status
            status = attendance.status

        # Previous Saturday
        elif selected_date.weekday() == 5:
            status = "Saturday"

        # Previous Sunday
        elif selected_date.weekday() == 6:
            status = "Sunday"

        # Previous Tamil Nadu public holiday
        elif selected_date_is_public_holiday:
            status = "Holiday"

        # Previous working date without attendance
        else:
            status = "Absent"

        # ------------------------------------------
        # RESPONSE DATA
        # ------------------------------------------

        attendance_list.append({
            "attendance_id": (
                attendance.attendance_id
                if attendance else None
            ),
            "employee_id": employee.employee_id,
            "full_name": employee.full_name,
            "department": employee.department,
            "designation": employee.designation,
            "attendance_date": selected_date.isoformat(),
            "check_in": str(check_in) if check_in else None,
            "check_out": str(check_out) if check_out else None,
            "status": status
        })

    return attendance_list


# ------------------------------------------
# GET CURRENT INDIAN DATE AND TIME
# ------------------------------------------

def get_indian_time():
    return datetime.now(ZoneInfo("Asia/Kolkata"))


# ------------------------------------------
# CHECK TAMIL NADU PUBLIC HOLIDAYS
# ------------------------------------------

def is_public_holiday(db: Session, check_date: Date):

    holiday = db.query(Holiday).filter(
        Holiday.holiday_date == check_date,
        Holiday.holiday_type == "Public"
    ).first()

    return holiday is not None


# --------------------------------------------------
# LEAVE MANAGEMENT HELPERS
# --------------------------------------------------

ANNUAL_LEAVE_ENTITLEMENT = 12


def count_leave_working_days(db: Session, start_date: Date, end_date: Date):
    """
    Count weekdays between two dates.
    Saturdays, Sundays and Tamil Nadu public holidays are excluded.
    """

    public_holidays = {
        item[0]
        for item in db.query(Holiday.holiday_date).filter(
            Holiday.holiday_date >= start_date,
            Holiday.holiday_date <= end_date,
            Holiday.holiday_type == "Public"
        ).all()
    }

    total_days = 0
    current_date = start_date

    while current_date <= end_date:
        if (
            current_date.weekday() < 5
            and current_date not in public_holidays
        ):
            total_days += 1

        current_date += timedelta(days=1)

    return total_days


def get_employee_leave_balance(db: Session, employee_id: int, year: int):
    approved_requests = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee_id,
        LeaveRequest.status == "Approved",
        LeaveRequest.start_date >= Date(year, 1, 1),
        LeaveRequest.start_date <= Date(year, 12, 31)
    ).all()

    leave_taken = sum(
        count_leave_working_days(
            db,
            request.start_date,
            request.end_date
        )
        for request in approved_requests
    )

    leave_balance = max(
        0,
        ANNUAL_LEAVE_ENTITLEMENT - leave_taken
    )

    return {
        "year": year,
        "total_leave": ANNUAL_LEAVE_ENTITLEMENT,
        "leave_taken": leave_taken,
        "leave_balance": leave_balance
    }



def leave_response(db: Session, leave: LeaveRequest, employee: Employee):
    return {
        "leave_id": leave.leave_id,
        "employee_id": employee.employee_id,
        "employee_name": employee.full_name,
        "employee_email": employee.email,
        "department": employee.department,

        "start_date": leave.start_date.isoformat(),
        "end_date": leave.end_date.isoformat(),

        "reason": leave.reason,

        "leave_days": count_leave_working_days(
            db,
            leave.start_date,
            leave.end_date
        ),

        "status": leave.status,

        # Admin's rejection reason
        "rejection_reason": leave.rejection_reason,

        "reviewed_by": leave.reviewed_by,
        "reviewed_at": (
            leave.reviewed_at.isoformat()
            if leave.reviewed_at else None
        ),
        "created_at": (
            leave.created_at.isoformat()
            if leave.created_at else None
        )
    }


# ------------------------------------------
# CALCULATE ATTENDANCE STATUS
# ------------------------------------------

def calculate_attendance_status(check_in, check_out):

    if not check_in or not check_out:
        return None

    working_duration = (
        datetime.combine(datetime.today(), check_out)
        - datetime.combine(datetime.today(), check_in)
    )

    if working_duration < timedelta(0):
        working_duration += timedelta(days=1)

    if working_duration <= timedelta(hours=4):
        return "Half Day"

    return None

@app.post("/logout")
def logout_user(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    try:
        # 1. Find the matching active employee
        employee = db.query(Employee).filter(
            func.lower(func.trim(Employee.email)) ==
            func.lower(func.trim(current_user.email)),
            func.lower(func.trim(Employee.status)) == "active",
            Employee.is_deleted.is_(False)
        ).first()

        if not employee:
            raise HTTPException(
                status_code=404,
                detail="Active employee account not found."
            )

        # 2. Get current Indian date and time
        now = get_indian_time()
        today = now.date()

        # 3. Find today's attendance record
        attendance = db.query(Attendance).filter(
            Attendance.employee_id == employee.employee_id,
            Attendance.attendance_date == today
        ).first()

        if not attendance:
            return {
                "message": "No attendance record found for today."
            }

        # 4. Check whether employee has checked in
        if not attendance.check_in:
            return {
                "message": "No check-in record found for today."
            }

        # 5. Prevent duplicate checkout
        if attendance.check_out:
            return {
                "message": "You have already logged out.",
                "employee_id": employee.employee_id,
                "check_in": str(attendance.check_in),
                "check_out": str(attendance.check_out),
                "status": attendance.status
            }

        # 6. Save checkout time
        check_out_time = now.time().replace(
            tzinfo=None,
            microsecond=0
        )

        attendance.check_out = check_out_time

        # 7. Calculate working duration
        duration = (
            datetime.combine(today, check_out_time)
            - datetime.combine(today, attendance.check_in)
        )

        # 8. Four hours or less = Half Day
        if duration <= timedelta(hours=4):
            attendance.status = "Half Day"

        # 9. Save changes
        db.commit()
        db.refresh(attendance)

        return {
            "message": "Logged out successfully. Attendance updated.",
            "employee_id": employee.employee_id,
            "check_in": str(attendance.check_in),
            "check_out": str(attendance.check_out),
            "status": attendance.status
        }

    except HTTPException:
        raise

    except Exception as e:
        db.rollback()
        print("Logout attendance error:", str(e))

        raise HTTPException(
            status_code=500,
            detail="Unable to update attendance during logout."
        )

    
@app.on_event("startup")
def start_scheduler():
    start_attendance_scheduler()


@app.on_event("shutdown")
def stop_scheduler():
    stop_attendance_scheduler()


# --------------------------------------------------
# ADMIN LOGIN - Uses employee.admins
# --------------------------------------------------

@app.post("/admin/login")
def login_admin(
    data: LoginSchema,
    db: Session = Depends(get_db)
):
    login_email = data.email.strip().lower()

    admin = db.query(Admin).filter(
        func.lower(func.trim(Admin.email)) == login_email
    ).first()

    if not admin:
        raise HTTPException(
            status_code=404,
            detail="Admin email not found."
        )

    if not verify_password(data.password, admin.password):
        raise HTTPException(
            status_code=401,
            detail="Incorrect admin password."
        )

    token = create_admin_access_token(admin.admin_id)

    return {
        "message": "Admin login successful.",
        "access_token": token,
        "token_type": "bearer",
        "admin_id": admin.admin_id,
        "full_name": admin.full_name,
        "email": admin.email,
        "role": "admin"
    }


# --------------------------------------------------
# GET LOGGED-IN EMPLOYEE PROFILE
# GET /employee/me
# --------------------------------------------------

@app.get("/employee/me")
def get_employee_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) ==
        func.lower(func.trim(current_user.email)),
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee profile not found."
        )

    return employee_response(employee)

# --------------------------------------------------
# UPDATE LOGGED-IN EMPLOYEE PROFILE
# PUT /employee/me
# --------------------------------------------------

@app.put("/employee/me")
def update_employee_profile(
    data: EmployeeProfileUpdateSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # Find the employee belonging to the logged-in user
    employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) ==
        func.lower(func.trim(current_user.email)),
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee profile not found."
        )

    # Validate first name
    first_name = data.first_name.strip()

    if not first_name:
        raise HTTPException(
            status_code=400,
            detail="First name is required."
        )

    # Validate mobile number
    mobile = data.mobile.strip()

    if not mobile.isdigit() or len(mobile) != 10:
        raise HTTPException(
            status_code=400,
            detail="Mobile number must contain exactly 10 digits."
        )

    # Validate gender
    if data.gender and data.gender not in ["Male", "Female", "Other"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid gender selection."
        )

    # Combine first and last name
    full_name = f"{first_name} {data.last_name.strip()}".strip()

    try:
        # Update employee personal information
        employee.full_name = full_name
        employee.mobile = mobile
        employee.gender = data.gender
        employee.date_of_birth = data.date_of_birth
        employee.address = data.address.strip() if data.address else None

        # Keep the registered user information synchronized.
        # Email is deliberately NOT changed.
        current_user.full_name = full_name
        current_user.mobile = mobile

        db.commit()
        db.refresh(employee)

        return {
            "message": "Profile updated successfully.",
            "employee": employee_response(employee)
        }

    except Exception as error:
        db.rollback()
        print("PROFILE UPDATE ERROR:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to update employee profile."
        )
    
# --------------------------------------------------
# GET LOGGED-IN EMPLOYEE MONTHLY ATTENDANCE
# GET /employee/attendance?year=2026&month=11
# --------------------------------------------------

@app.get("/employee/attendance")
def get_employee_attendance(
    year: int = Query(..., ge=2020, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Find the employee using the authenticated user's email.
    employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) ==
        func.lower(func.trim(current_user.email)),
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee profile not found."
        )

    today = get_indian_time().date()

    first_day = Date(year, month, 1)
    last_day = Date(
        year,
        month,
        calendar.monthrange(year, month)[1]
    )

    # Do not calculate attendance for future dates.
    end_date = min(last_day, today)

    if first_day > today:
        return {
            "employee_id": employee.employee_id,
            "year": year,
            "month": month,
            "attendance_percentage": 0,
            "total_days": 0,
            "present": 0,
            "absent": 0,
            "half_day": 0,
            "today_status": "Not Available",
            "records": []
        }

    # Fetch only this employee's attendance records.
    attendance_records = db.query(Attendance).filter(
        Attendance.employee_id == employee.employee_id,
        Attendance.attendance_date >= first_day,
        Attendance.attendance_date <= end_date
    ).order_by(
        Attendance.attendance_date
    ).all()

    attendance_by_date = {
        record.attendance_date: record
        for record in attendance_records
    }

    # Fetch public holidays in the selected month.
    holidays = db.query(Holiday).filter(
        Holiday.holiday_date >= first_day,
        Holiday.holiday_date <= end_date,
        Holiday.holiday_type == "Public"
    ).all()

    holiday_dates = {
        holiday.holiday_date
        for holiday in holidays
    }

    records = []

    total_days = 0
    present_count = 0
    absent_count = 0
    half_day_count = 0
    attendance_credits = 0

    current_date = first_day

    while current_date <= end_date:

        # Exclude Saturday, Sunday, and public holidays.
        if (
            current_date.weekday() < 5
            and current_date not in holiday_dates
        ):
            total_days += 1

            attendance = attendance_by_date.get(current_date)

            check_in = (
                attendance.check_in
                if attendance else None
            )

            check_out = (
                attendance.check_out
                if attendance else None
            )

            if attendance:
                status = attendance.status or "Not Marked"

                # Use the saved status, but apply the existing
                # half-day rule when a checkout is available.
                if check_in and check_out:
                    duration = (
                        datetime.combine(current_date, check_out)
                        - datetime.combine(current_date, check_in)
                    )

                    if duration < timedelta(0):
                        duration += timedelta(days=1)

                    if duration <= timedelta(hours=4):
                        status = "Half Day"

                if status in ["Present", "Late"]:
                    present_count += 1
                    attendance_credits += 1

                elif status == "Half Day":
                    half_day_count += 1
                    attendance_credits += 0.5

                elif status == "Absent":
                    absent_count += 1

            else:
                # Missing attendance on a past working day = Absent.
                if current_date < today:
                    status = "Absent"
                    absent_count += 1
                else:
                    status = "Not Marked"

            # Calculate working duration.
            duration_text = None

            if check_in and check_out:
                duration = (
                    datetime.combine(current_date, check_out)
                    - datetime.combine(current_date, check_in)
                )

                if duration < timedelta(0):
                    duration += timedelta(days=1)

                total_minutes = int(duration.total_seconds() // 60)
                hours, minutes = divmod(total_minutes, 60)

                duration_text = f"{hours}h {minutes}m"

            records.append({
                "attendance_date": current_date.isoformat(),
                "check_in": str(check_in) if check_in else None,
                "check_out": str(check_out) if check_out else None,
                "duration": duration_text,
                "status": status
            })

        current_date += timedelta(days=1)

    attendance_percentage = (
        round((attendance_credits / total_days) * 100, 2)
        if total_days else 0
    )

    today_record = attendance_by_date.get(today)

    today_status = (
        today_record.status
        if today_record and today_record.status
        else "Not Marked"
    )

    if today_record and today_record.check_in:
        if today_record.check_in.replace(
            second=0,
            microsecond=0
        ) > time(9, 45):
            today_status = "Late"
        else:
            today_status = "Present"

        if today_record.check_out:
            today_duration = (
                datetime.combine(today, today_record.check_out)
                - datetime.combine(today, today_record.check_in)
            )

            if today_duration < timedelta(0):
                today_duration += timedelta(days=1)

            if today_duration <= timedelta(hours=4):
                today_status = "Half Day"

    return {
        "employee_id": employee.employee_id,
        "year": year,
        "month": month,
        "attendance_percentage": attendance_percentage,
        "total_days": total_days,
        "present": present_count,
        "absent": absent_count,
        "half_day": half_day_count,
        "today_status": today_status,
        "records": records
    }


# --------------------------------------------------
# EMPLOYEE LEAVE MANAGEMENT
# --------------------------------------------------

def get_logged_in_employee(current_user: User, db: Session):
    employee = db.query(Employee).filter(
        func.lower(func.trim(Employee.email)) ==
        func.lower(func.trim(current_user.email)),
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee profile not found."
        )

    return employee


# GET EMPLOYEE LEAVE REQUESTS AND BALANCE
@app.get("/employee/leaves")
def get_employee_leaves(
    year: int = Query(default=None, ge=2020, le=2100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    employee = get_logged_in_employee(current_user, db)

    selected_year = year or get_indian_time().year

    requests = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee.employee_id,
        LeaveRequest.start_date >= Date(selected_year, 1, 1),
        LeaveRequest.start_date <= Date(selected_year, 12, 31)
    ).order_by(
        LeaveRequest.created_at.desc()
    ).all()

    balance = get_employee_leave_balance(
        db,
        employee.employee_id,
        selected_year
    )

    pending_days = sum(
        count_leave_working_days(
            db,
            item.start_date,
            item.end_date
        )
        for item in requests
        if item.status == "Pending"
    )

    return {
        **balance,
        "pending_days": pending_days,
        "requests": [
            leave_response(db, item, employee)
            for item in requests
        ]
    }


# SUBMIT EMPLOYEE LEAVE REQUEST
@app.post("/employee/leaves")
def create_employee_leave(
    data: LeaveRequestCreateSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    employee = get_logged_in_employee(current_user, db)

    today = get_indian_time().date()

    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date."
        )

    if data.start_date < today:
        raise HTTPException(
            status_code=400,
            detail="You cannot request leave for past dates."
        )

    if data.start_date.year != data.end_date.year:
        raise HTTPException(
            status_code=400,
            detail="A leave request must be within the same calendar year."
        )

    reason = data.reason.strip()

    if len(reason) < 5:
        raise HTTPException(
            status_code=400,
            detail="Please provide a valid leave reason."
        )

    leave_days = count_leave_working_days(
        db,
        data.start_date,
        data.end_date
    )

    if leave_days <= 0:
        raise HTTPException(
            status_code=400,
            detail="The selected dates contain no working days."
        )

    # Prevent overlapping pending or approved requests.
    overlapping_request = db.query(LeaveRequest).filter(
        LeaveRequest.employee_id == employee.employee_id,
        LeaveRequest.status.in_(["Pending", "Approved"]),
        LeaveRequest.start_date <= data.end_date,
        LeaveRequest.end_date >= data.start_date
    ).first()

    if overlapping_request:
        raise HTTPException(
            status_code=409,
            detail="You already have a pending or approved request for these dates."
        )

    new_request = LeaveRequest(
        employee_id=employee.employee_id,
        start_date=data.start_date,
        end_date=data.end_date,
        reason=reason,
        status="Pending"
    )

    try:
        db.add(new_request)
        db.commit()
        db.refresh(new_request)

    except Exception as error:
        db.rollback()
        print("LEAVE REQUEST ERROR:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to submit leave request."
        )

    return {
        "message": "Leave request submitted successfully.",
        "request": leave_response(db, new_request, employee)
    }


# --------------------------------------------------
# ADMIN LEAVE MANAGEMENT
# --------------------------------------------------

# GET ALL EMPLOYEE LEAVE REQUESTS
@app.get("/admin/leaves")
def get_all_leave_requests(
    status: str = Query(default="All"),
    year: int = Query(default=None, ge=2020, le=2100),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    selected_year = year or get_indian_time().year

    query = db.query(
        LeaveRequest,
        Employee
    ).join(
        Employee,
        LeaveRequest.employee_id == Employee.employee_id
    ).filter(
        LeaveRequest.start_date >= Date(selected_year, 1, 1),
        LeaveRequest.start_date <= Date(selected_year, 12, 31)
    )

    if status != "All":
        if status not in ["Pending", "Approved", "Rejected"]:
            raise HTTPException(
                status_code=400,
                detail="Invalid leave status filter."
            )

        query = query.filter(
            LeaveRequest.status == status
        )

    records = query.order_by(
        LeaveRequest.created_at.desc()
    ).all()

    requests = [
        leave_response(db, leave, employee)
        for leave, employee in records
    ]

    return {
        "year": selected_year,
        "total_requests": len(requests),
        "pending_requests": sum(
            1 for item in requests if item["status"] == "Pending"
        ),
        "approved_requests": sum(
            1 for item in requests if item["status"] == "Approved"
        ),
        "rejected_requests": sum(
            1 for item in requests if item["status"] == "Rejected"
        ),
        "requests": requests
    }


# APPROVE OR REJECT LEAVE REQUEST
@app.patch("/admin/leaves/{leave_id}/status")
def update_leave_status(
    leave_id: int,
    data: LeaveStatusUpdateSchema,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    leave = db.query(LeaveRequest).filter(
        LeaveRequest.leave_id == leave_id
    ).first()

    if not leave:
        raise HTTPException(
            status_code=404,
            detail="Leave request not found."
        )

    if leave.status != "Pending":
        raise HTTPException(
            status_code=400,
            detail="This leave request has already been reviewed."
        )

    employee = db.query(Employee).filter(
        Employee.employee_id == leave.employee_id,
        Employee.is_deleted.is_(False)
    ).first()

    if not employee:
        raise HTTPException(
            status_code=404,
            detail="Employee not found."
        )

    rejection_reason = None

    if data.status == "Rejected":
        rejection_reason = (
            data.rejection_reason.strip()
            if data.rejection_reason
            else ""
        )

        if len(rejection_reason) < 5:
            raise HTTPException(
                status_code=400,
                detail="Please provide a rejection reason of at least 5 characters."
            )

    if data.status == "Approved":

        overlapping_approved = db.query(LeaveRequest).filter(
            LeaveRequest.employee_id == leave.employee_id,
            LeaveRequest.leave_id != leave.leave_id,
            LeaveRequest.status == "Approved",
            LeaveRequest.start_date <= leave.end_date,
            LeaveRequest.end_date >= leave.start_date
        ).first()

        if overlapping_approved:
            raise HTTPException(
                status_code=409,
                detail="These dates overlap with another approved leave."
            )

        balance = get_employee_leave_balance(
            db,
            leave.employee_id,
            leave.start_date.year
        )

        requested_days = count_leave_working_days(
            db,
            leave.start_date,
            leave.end_date
        )

        if requested_days > balance["leave_balance"]:
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Insufficient leave balance. "
                    f"Available: {balance['leave_balance']} days; "
                    f"Requested: {requested_days} days."
                )
            )

    leave.status = data.status
    leave.rejection_reason = rejection_reason
    leave.reviewed_by = current_admin.admin_id
    leave.reviewed_at = get_indian_time().replace(tzinfo=None)

    try:
        db.commit()
        db.refresh(leave)

    except Exception as error:
        db.rollback()
        print("LEAVE REVIEW ERROR:", str(error))

        raise HTTPException(
            status_code=500,
            detail="Unable to update leave request."
        )

    updated_balance = get_employee_leave_balance(
        db,
        leave.employee_id,
        leave.start_date.year
    )

    return {
        "message": f"Leave request {data.status.lower()} successfully.",
        "request": leave_response(db, leave, employee),
        "leave_balance": updated_balance
    }