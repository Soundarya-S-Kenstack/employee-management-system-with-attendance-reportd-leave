
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Sidebar.css";

const API_URL = "http://127.0.0.1:8000";

function EmployeeSidebar({ activePage, userName = "Employee" }) {
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const navigate = useNavigate();

    const handleLogout = async () => {
        if (loggingOut) return;

        const token = sessionStorage.getItem("access_token");

        if (!token) {
            sessionStorage.removeItem("access_token");
            navigate("/login", { replace: true });
            return;
        }

        setLoggingOut(true);

        try {
            const response = await fetch(`${API_URL}/logout`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                alert(data.detail || "Unable to logout.");
                return;
            }

            sessionStorage.removeItem("access_token");
            sessionStorage.removeItem("user_name");
            setShowLogoutConfirm(false);
            navigate("/login", { replace: true });

        } catch (error) {
            console.error("Employee logout error:", error);
            alert("Unable to connect to the server.");

        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <aside className="sidebar">

            <div className="sidebar-brand">
                <h2>EMS</h2>
                <p>Employee Management</p>
            </div>

            <nav className="sidebar-nav">

                <p className="sidebar-heading">EMPLOYEE MENU</p>

                {/* Dashboard */}
                <Link
                    to="/user-dashboard"
                    className={`sidebar-link ${
                        activePage === "dashboard" ? "active" : ""
                    }`}
                >
                    <span>⌂</span> Dashboard
                </Link>

                {/* Attendance */}
                <Link
                    to="/user-attendance"
                    className={`sidebar-link ${
                        activePage === "attendance" ? "active" : ""
                    }`}
                >
                    <span>▣</span> Attendance
                </Link>

                {/* Leave Management */}
                <Link
                    to="/user-leave"
                    className={`sidebar-link ${
                        activePage === "leave" ? "active" : ""
                    }`}
                >
                    <span>▤</span> Leave
                </Link>

                {/* Profile */}
                <Link
                    to="/user-profile"
                    className={`sidebar-link ${
                        activePage === "profile" ? "active" : ""
                    }`}
                >
                    <span>♙</span> Profile
                </Link>

            </nav>

            {/* Logout */}
            <button
                type="button"
                className="sidebar-logout"
                onClick={() => setShowLogoutConfirm(true)}
            >
                ↪ Logout
            </button>

            {/* Logout Confirmation */}
            {showLogoutConfirm && (
                <div className="logout-modal-overlay">

                    <div className="logout-modal">

                        <h3>Confirm Logout</h3>

                        <p>Are you sure you want to logout?</p>

                        <div className="logout-modal-actions">

                            <button
                                type="button"
                                className="logout-cancel-btn"
                                onClick={() => setShowLogoutConfirm(false)}
                                disabled={loggingOut}
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                className="logout-confirm-btn"
                                onClick={handleLogout}
                                disabled={loggingOut}
                            >
                                {loggingOut ? "Logging out..." : "Yes, Logout"}
                            </button>

                        </div>

                    </div>

                </div>
            )}

        </aside>
    );
}

export default EmployeeSidebar;
