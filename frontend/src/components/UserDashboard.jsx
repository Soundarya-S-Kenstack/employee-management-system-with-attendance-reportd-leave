
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EmployeeSidebar from "./EmployeeSidebar";
import "../UserPortal.css";

const API_URL = "http://127.0.0.1:8000";

function UserDashboard() {

    const navigate = useNavigate();

    const [employee, setEmployee] = useState(null);
    const [attendance, setAttendance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const token = sessionStorage.getItem("access_token");

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        const fetchDashboard = async () => {

            try {
                const headers = {
                    Authorization: `Bearer ${token}`
                };

                const today = new Date();

                const year = today.getFullYear();
                const month = today.getMonth() + 1;

                const [profileResponse, attendanceResponse] =
                    await Promise.all([
                        fetch(`${API_URL}/employee/me`, { headers }),
                        fetch(
                            `${API_URL}/employee/attendance?year=${year}&month=${month}`,
                            { headers }
                        )
                    ]);

                if (
                    profileResponse.status === 401 ||
                    attendanceResponse.status === 401
                ) {
                    sessionStorage.removeItem("access_token");
                    navigate("/login", { replace: true });
                    return;
                }

                if (!profileResponse.ok || !attendanceResponse.ok) {
                    throw new Error("Unable to load dashboard information.");
                }

                const profileData = await profileResponse.json();
                const attendanceData = await attendanceResponse.json();

                setEmployee(profileData);
                setAttendance(attendanceData);

            } catch (error) {
                console.error("Dashboard error:", error);
                setError(error.message);

            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();

    }, [navigate]);

    if (loading) {
        return <div className="user-loading">Loading dashboard...</div>;
    }

    if (error) {
        return <div className="user-loading">{error}</div>;
    }

    if (!employee) return null;

    return (

        <div className="user-layout">

            <EmployeeSidebar
                activePage="dashboard"
                userName={employee.full_name}
            />

            <main className="user-main">

                <div className="user-header">
                    <h1>Employee Dashboard</h1>
                    <p>Welcome back, {employee.full_name}!</p>
                </div>

                <div className="user-welcome-card">
                    <h2>Hello, {employee.full_name}!</h2>
                    <p>
                        Welcome to your Employee Management Portal.
                        Here you can view your profile and attendance.
                    </p>
                </div>

                <h2 className="user-section-title">
                    My Employment Details
                </h2>

                <div className="user-card-grid">

                    <div className="user-info-card">
                        <span>Employee ID</span>
                        <h3>{employee.employee_id || "N/A"}</h3>
                    </div>

                    <div className="user-info-card">
                        <span>Department</span>
                        <h3>{employee.department || "N/A"}</h3>
                    </div>

                    <div className="user-info-card">
                        <span>Designation</span>
                        <h3>{employee.designation || "N/A"}</h3>
                    </div>

                </div>

                <h2 className="user-section-title">
                    My Attendance Summary
                </h2>

                <div className="user-card-grid">

                    <div className="user-info-card">
                        <span>Attendance Percentage</span>
                        <h3>
                            {attendance?.attendance_percentage ?? 0}%
                        </h3>
                    </div>

                    <div className="user-info-card">
                        <span>Present Days</span>
                        <h3>{attendance?.present ?? 0}</h3>
                    </div>

                    <div className="user-info-card">
                        <span>Absent Days</span>
                        <h3>{attendance?.absent ?? 0}</h3>
                    </div>

                    <div className="user-info-card">
                        <span>Half Days</span>
                        <h3>{attendance?.half_day ?? 0}</h3>
                    </div>

                </div>

                <div className="user-today-card">
                    <h3>Today's Attendance Status</h3>

                    <span className="user-status">
                        {attendance?.today_status || "Not Marked"}
                    </span>
                </div>

            </main>

        </div>
    );
}

export default UserDashboard;
