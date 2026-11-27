
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EmployeeSidebar from "./EmployeeSidebar";
import "../UserPortal.css";

const API_URL = "http://127.0.0.1:8000";

function UserAttendance() {

    const navigate = useNavigate();

    const currentDate = new Date();

    const [month, setMonth] = useState(currentDate.getMonth() + 1);
    const [year, setYear] = useState(currentDate.getFullYear());

    const [attendance, setAttendance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const monthNames = [
        "January", "February", "March", "April",
        "May", "June", "July", "August",
        "September", "October", "November", "December"
    ];

    useEffect(() => {

        const token = sessionStorage.getItem("access_token");

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        const fetchAttendance = async () => {

            setLoading(true);
            setError("");

            try {

                const response = await fetch(
                    `${API_URL}/employee/attendance?year=${year}&month=${month}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (response.status === 401) {
                    sessionStorage.removeItem("access_token");
                    navigate("/login", { replace: true });
                    return;
                }

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.detail || "Unable to load attendance."
                    );
                }

                setAttendance(result);

            } catch (error) {
                console.error(error);
                setError(error.message);

            } finally {
                setLoading(false);
            }
        };

        fetchAttendance();

    }, [month, year, navigate]);

    const getStatusClass = (status) => {
        switch (status) {
            case "Present":
                return "status-present";
            case "Late":
                return "status-late";
            case "Absent":
                return "status-absent";
            case "Half Day":
                return "status-half";
            default:
                return "status-pending";
        }
    };

    return (

        <div className="user-layout">

            <EmployeeSidebar activePage="attendance" />

            <main className="user-main">

                <div className="user-header">
                    <h1>My Attendance</h1>
                    <p>View your monthly attendance records.</p>
                </div>

                <div className="attendance-filter">

                    <div>
                        <label>Select Month</label>

                        <select
                            value={month}
                            onChange={(e) => setMonth(Number(e.target.value))}
                        >
                            {monthNames.map((name, index) => (
                                <option key={index} value={index + 1}>
                                    {name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label>Select Year</label>

                        <select
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                        >
                            {Array.from(
                                { length: 5 },
                                (_, index) => currentDate.getFullYear() - index
                            ).map((yearOption) => (
                                <option key={yearOption} value={yearOption}>
                                    {yearOption}
                                </option>
                            ))}
                        </select>
                    </div>

                </div>

                {loading ? (

                    <p className="user-loading">Loading attendance...</p>

                ) : error ? (

                    <p className="user-error">{error}</p>

                ) : attendance && (

                    <>

                        <div className="user-card-grid">

                            <div className="user-info-card">
                                <span>Attendance Percentage</span>
                                <h3>{attendance.attendance_percentage}%</h3>
                            </div>

                            <div className="user-info-card">
                                <span>Working Days</span>
                                <h3>{attendance.total_days}</h3>
                            </div>

                            <div className="user-info-card">
                                <span>Present Days</span>
                                <h3>{attendance.present}</h3>
                            </div>

                            <div className="user-info-card">
                                <span>Absent Days</span>
                                <h3>{attendance.absent}</h3>
                            </div>

                            <div className="user-info-card">
                                <span>Half Days</span>
                                <h3>{attendance.half_day}</h3>
                            </div>

                        </div>

                        <div className="attendance-table-container">

                            <h2>
                                {monthNames[month - 1]} {year} Attendance History
                            </h2>

                            <div className="table-scroll">

                                <table className="user-attendance-table">

                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Check In</th>
                                            <th>Check Out</th>
                                            <th>Duration</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>

                                        {attendance.records?.length > 0 ? (

                                            attendance.records.map((record) => (

                                                <tr key={record.attendance_date}>

                                                    <td>
                                                        {new Date(
                                                            record.attendance_date + "T00:00:00"
                                                        ).toLocaleDateString("en-IN")}
                                                    </td>

                                                    <td>{record.check_in || "--"}</td>

                                                    <td>{record.check_out || "--"}</td>

                                                    <td>{record.duration || "--"}</td>

                                                    <td>
                                                        <span className={`attendance-status ${getStatusClass(record.status)}`}>
                                                            {record.status}
                                                        </span>
                                                    </td>

                                                </tr>

                                            ))

                                        ) : (

                                            <tr>
                                                <td colSpan="5">
                                                    No attendance records found.
                                                </td>
                                            </tr>

                                        )}

                                    </tbody>

                                </table>

                            </div>

                        </div>

                    </>

                )}

            </main>

        </div>
    );
}

export default UserAttendance;
