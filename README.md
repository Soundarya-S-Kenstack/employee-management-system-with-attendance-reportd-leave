# Employee Management System (EMS)

A full-stack Employee Management System developed to simplify employee administration, attendance tracking, leave management, and report generation through a modern web interface.

## 🚀 Project Overview

The Employee Management System (EMS) is a web-based application built using React.js, Python FastAPI, and PostgreSQL.

It provides separate access for administrators and employees. Administrators can manage employee records, monitor attendance, review leave requests, and generate reports. Employees can access their dashboard, view attendance, manage their profiles, and apply for leave.

## ✨ Key Features

### 🔐 Authentication and Authorization
- User registration with form validation.
- Separate Admin and Employee login.
- Secure password hashing using Argon2.
- Duplicate email verification during registration.
- JWT-based authentication.
- Protected routes based on user roles.
- Secure logout functionality.

### 👨‍💼 Employee Management
- Add new employee records.
- View employee details.
- Edit employee information.
- Manage employee ID, name, official email, and contact number.
- Maintain department and designation details.
- Track joining dates.
- Manage Active and Inactive employee statuses.

### 📊 Admin Dashboard
- Overview of employee information.
- Employee statistics.
- Attendance monitoring.
- Quick access to employee management modules.
- Administrative navigation and controls.

### 🕒 Attendance Management
- Employee check-in and check-out.
- Daily attendance tracking.
- Present, Absent, Late, and Half Day status.
- Attendance history.
- Working hours calculation.
- Holiday management.
- Admin attendance monitoring.

### 🏖️ Leave Management
- Employees can submit leave requests with dates and reasons.
- Annual paid leave entitlement of 12 days per employee.
- Automatic calculation of leave days, excluding weekends and configured holidays.
- Track total leave, leave taken, pending requests, and remaining balance.
- Employees can view their leave request history and approval status.
- Administrators can view all employee leave requests.
- Admins can approve or reject leave requests.
- Rejection reasons are displayed to employees.
- Approved leave records are considered in leave balance calculations.

### 📑 Reports and Data Export
Generate reports using date ranges and available filters.

Supported reports:
- Employee Overview
- Department-wise Report
- Daily Attendance Report
- Monthly Attendance Report
- Joining Report
- Employee Status Report
- Late Arrival Report
- Absence Report
- Working Hours Report
- Approved Leave Report
- Rejected Leave Report

Export reports in:
- PDF
- Excel (XLSX)
- CSV

### 👤 Employee Portal
- Employee dashboard.
- View attendance information.
- View and update profile details.
- Apply for leave.
- Track leave balance and request status.
- View administrator responses to leave requests.

### 🗄️ Database Management
- PostgreSQL database integration.
- Structured tables for users, administrators, employees, attendance, holidays, and leave requests.
- SQLAlchemy ORM for database operations.
- Relational database design with foreign key relationships.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| JavaScript | Application functionality |
| HTML5 | Web structure |
| CSS3 | Styling and responsive design |
| Python | Backend development |
| FastAPI | REST API development |
| PostgreSQL | Database management |
| SQLAlchemy | Database interaction |
| JWT | Authentication and authorization |
| Argon2 / pwdlib | Password hashing |
| Uvicorn | ASGI server |
| Chart.js | Dashboard charts |
| React Router | Frontend navigation |
| ReportLab | PDF report generation |
| OpenPyXL | Excel report generation |

## 📂 Project Structure

```text
soundarya-s-employee-management-system/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AddEmployee.jsx
│   │   │   ├── AdminLogin.jsx
│   │   │   ├── Attendance.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── EditEmployee.jsx
│   │   │   ├── EmployeeManagement.jsx
│   │   │   ├── EmployeeSidebar.jsx
│   │   │   ├── LeaveManagement.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Reports.jsx
│   │   │   ├── UserAttendance.jsx
│   │   │   ├── UserDashboard.jsx
│   │   │   ├── UserLeave.jsx
│   │   │   └── UserProfile.jsx
│   │   │
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   ├── package.json
│   └── index.html
│
├── backend/
│   ├── routers/
│   │   └── reports.py
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── auth.py
│   ├── create_admin.py
│   └── requirements.txt
│
├── .gitignore
└── README.md
```

*Note: This structure highlights the main project files. Additional files may exist in the actual project.*

## 💻 Getting Started

Follow these steps to run the application locally.

### Prerequisites

- Node.js and npm
- Python 3
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Soundarya-S-Kenstack/employee-management-system-with-attendance-reportd-leave.git
```

### 2. Navigate to the Project Directory

```bash
cd employee-management-system-with-attendance-reportd-leave
```

### 3. Set Up the PostgreSQL Database

- Install and start PostgreSQL.
- Create the required database and schema.
- Configure the database connection in your backend `.env` file.
- Ensure the required database tables are created.

### 4. Set Up the Backend

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your backend `.env` file with the required values:

```env
DATABASE_URL=your_postgresql_connection_string
SECRET_KEY=your_secure_jwt_secret
```

Start the FastAPI server:

```bash
python -m uvicorn main:app --reload
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 5. Set Up the Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the React development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

http://localhost:5173

## 🔒 Security Considerations

- Passwords are stored as secure hashes rather than plain text.
- JWT secrets and database credentials are maintained using environment variables.
- Environment files are excluded from Git commits.
- Backend authentication protects restricted API endpoints.
- Administrator and employee access are handled separately.
- Protected frontend routes help prevent unauthorized navigation.
