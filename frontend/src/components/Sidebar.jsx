
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../Sidebar.css";

function Sidebar({ userName = "Admin", activePage }) {

    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const navigate = useNavigate();

    // Admin Logout
    const handleLogout = () => {

        if (loggingOut) return;

        setLoggingOut(true);

        // Clear only admin session
        sessionStorage.removeItem("admin_access_token");
        sessionStorage.removeItem("admin_name");
        sessionStorage.removeItem("admin_email");

        setShowLogoutConfirm(false);

        navigate("/admin-login", { replace: true });
    };

    return (
        <aside className="sidebar">

            {/* Sidebar Brand */}
            <div className="sidebar-brand">
                <h2>EMS</h2>
                <p>Employee Management</p>
            </div>

            {/* Navigation Menu */}
            <nav className="sidebar-nav">

                <p className="sidebar-heading">MAIN MENU</p>

                {/* Dashboard */}
                <Link
                    to="/dashboard#employee-overview"
                    className={`sidebar-link ${
                        activePage === "employees" ? "active" : ""
                    }`}
                >
                    <span>♙</span> Dashboard
                </Link>

                {/* Employee Management */}
                <Link
                    to="/employee-management"
                    className={`sidebar-link ${
                        activePage === "manage" ? "active" : ""
                    }`}
                >
                    <span>＋</span> Employees
                </Link>

                {/* Attendance */}
                <Link
                    to="/attendance"
                    className={`sidebar-link ${
                        activePage === "attendance" ? "active" : ""
                    }`}
                >
                    <span>▣</span> Attendance
                </Link>

                {/* Leave Management */}
                <Link
                    to="/leave-management"
                    className={`sidebar-link ${
                        activePage === "leave" ? "active" : ""
                    }`}
                >
                    <span>▤</span> Leave Management
                </Link>

                {/* Reports */}
                <Link
                    to="/reports"
                    className={`sidebar-link ${
                        activePage === "reports" ? "active" : ""
                    }`}
                >
                    <span>▥</span> Reports
                </Link>

            </nav>

            {/* Logout Button */}
            <button
                type="button"
                className="sidebar-logout"
                onClick={() => setShowLogoutConfirm(true)}
            >
                ↪ Logout
            </button>

            {/* Logout Confirmation Modal */}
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

export default Sidebar;
