
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import "../LeaveManagement.css";

const API_URL = "http://127.0.0.1:8000";

function LeaveManagement() {
    const navigate = useNavigate();

    const currentYear = new Date().getFullYear();

    const [year, setYear] = useState(currentYear);
    const [status, setStatus] = useState("All");

    const [leaveData, setLeaveData] = useState({
        total_requests: 0,
        pending_requests: 0,
        approved_requests: 0,
        rejected_requests: 0,
        requests: []
    });

    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [showRejectModal, setShowRejectModal] = useState(false);
const [selectedLeaveId, setSelectedLeaveId] = useState(null);
const [rejectionReason, setRejectionReason] = useState("");

    const fetchLeaveRequests = async () => {
        const token = sessionStorage.getItem("admin_access_token");

        if (!token) {
            navigate("/admin-login", { replace: true });
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/admin/leaves?year=${year}&status=${status}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            if (response.status === 401) {
                sessionStorage.removeItem("admin_access_token");
                navigate("/admin-login", { replace: true });
                return;
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail || "Unable to load leave requests."
                );
            }

            setLeaveData(result);

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLeaveRequests();
    }, [year, status]);

    const handleReview = async (
    leaveId,
    newStatus,
    rejectionReason = ""
) => {
    const token = sessionStorage.getItem("admin_access_token");

    if (!token) {
        navigate("/admin-login", { replace: true });
        return;
    }

    try {
        setUpdatingId(leaveId);
        setError("");
        setSuccess("");

        const response = await fetch(
            `${API_URL}/admin/leaves/${leaveId}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    status: newStatus,
                    rejection_reason: rejectionReason
                })
            }
        );

        if (response.status === 401) {
            sessionStorage.removeItem("admin_access_token");
            navigate("/admin-login", { replace: true });
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Unable to update leave status."
            );
        }

        setSuccess(result.message);
        setShowRejectModal(false);
        setSelectedLeaveId(null);
        setRejectionReason("");

        await fetchLeaveRequests();

    } catch (err) {
        setError(err.message);
    } finally {
        setUpdatingId(null);
    }
};

const openRejectModal = (leaveId) => {
    setSelectedLeaveId(leaveId);
    setRejectionReason("");
    setError("");
    setShowRejectModal(true);
};

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date + "T00:00:00").toLocaleDateString("en-IN");
    };

    const getStatusClass = (value) => {
        if (value === "Approved") return "admin-leave-approved";
        if (value === "Rejected") return "admin-leave-rejected";

        return "admin-leave-pending";
    };

    return (
        <div className="dashboard-layout">

            <Sidebar activePage="leave"/>

            <main className="admin-leave-main">

                <div className="admin-leave-header">
                    <div>
                        <h1>Leave Management</h1>
                        <p>Review and manage employee leave requests.</p>
                    </div>
                </div>

                {success && (
                    <div className="admin-leave-alert admin-leave-alert-success">
                        <span>{success}</span>
                        <button onClick={() => setSuccess("")}>×</button>
                    </div>
                )}

                {error && (
                    <div className="admin-leave-alert admin-leave-alert-error">
                        <span>{error}</span>
                        <button onClick={() => setError("")}>×</button>
                    </div>
                )}

                {/* Summary Cards */}
                <div className="admin-leave-summary">

                    <div className="admin-leave-card">
                        <span>Total Requests</span>
                        <h2>{leaveData.total_requests}</h2>
                    </div>

                    <div className="admin-leave-card">
                        <span>Pending Requests</span>
                        <h2>{leaveData.pending_requests}</h2>
                    </div>

                    <div className="admin-leave-card">
                        <span>Approved Requests</span>
                        <h2>{leaveData.approved_requests}</h2>
                    </div>

                    <div className="admin-leave-card">
                        <span>Rejected Requests</span>
                        <h2>{leaveData.rejected_requests}</h2>
                    </div>

                </div>

                {/* Filters */}
                <section className="admin-leave-panel">

                    <div className="admin-leave-toolbar">

                        <div>
                            <h2>Employee Leave Requests</h2>
                            <p>View requests and update their approval status.</p>
                        </div>

                        <div className="admin-leave-filters">

                            <select
                                value={year}
                                onChange={(e) => setYear(Number(e.target.value))}
                            >
                                {[currentYear - 1, currentYear, currentYear + 1].map(item => (
                                    <option key={item} value={item}>
                                        {item}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="All">All Status</option>
                                <option value="Pending">Pending</option>
                                <option value="Approved">Approved</option>
                                <option value="Rejected">Rejected</option>
                            </select>

                        </div>

                    </div>

                    {/* Requests Table */}
                    <div className="admin-leave-table-wrapper">

                        <table className="admin-leave-table">

                            <thead>
                                <tr>
                                    <th>Leave ID</th>
                                    <th>Employee</th>
                                    <th>Department</th>
                                    <th>From Date</th>
                                    <th>To Date</th>
                                    <th>Days</th>
                                    <th>Reason</th>
                                    <th>Status</th>
                                    <th>Rejection Reason</th>
                                    <th>Action</th>
                                    
                                </tr>
                            </thead>

                            <tbody>

                                {loading ? (
                                    <tr>
                                        <td colSpan="9" className="admin-leave-empty">
                                            Loading leave requests...
                                        </td>
                                    </tr>
                                ) : leaveData.requests.length > 0 ? (

                                    leaveData.requests.map(item => (
                                        <tr key={item.leave_id}>

                                            <td>
                                                LV-{String(item.leave_id).padStart(3, "0")}
                                            </td>

                                            <td>
                                                <strong>{item.employee_name}</strong>
                                                <small className="admin-leave-email">
                                                    {item.employee_email}
                                                </small>
                                            </td>

                                            <td>{item.department || "N/A"}</td>

                                            <td>{formatDate(item.start_date)}</td>

                                            <td>{formatDate(item.end_date)}</td>

                                            <td>{item.leave_days}</td>

                                            <td className="admin-leave-reason">
                                                {item.reason}
                                            </td>

                                            <td>
                                                <span className={`admin-leave-status ${getStatusClass(item.status)}`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                            <td className="admin-leave-reason">
    {item.status === "Rejected"
        ? item.rejection_reason || "No reason provided."
        : "—"}
</td>

                                            <td>
                                                {item.status === "Pending" ? (
                                                    <div className="admin-leave-actions">

                                                        <button
                                                            className="admin-leave-approve"
                                                            onClick={() => handleReview(item.leave_id, "Approved")}
                                                            disabled={updatingId !== null}
                                                        >
                                                            {updatingId === item.leave_id
                                                                ? "Updating..."
                                                                : "Approve"}
                                                        </button>

                                                        <button
    type="button"
    className="admin-leave-reject"
    onClick={() => openRejectModal(item.leave_id)}
    disabled={updatingId !== null}
>
    Reject
</button>

                                                    </div>
                                                ) : (
                                                    <span className="admin-leave-reviewed">
                                                        Reviewed
                                                    </span>
                                                )}
                                            </td>

                                        </tr>
                                    ))

                                ) : (
                                    <tr>
                                        <td colSpan="10" className="admin-leave-empty">
                                            No leave requests found.
                                        </td>
                                    </tr>
                                )}

                            </tbody>

                        </table>

                    </div>

                </section>
{showRejectModal && (
    <div className="leave-modal-overlay">
        <div className="leave-reject-modal">

            <h2>Reject Leave Request</h2>

            <p>
                Please provide a reason for rejecting this leave request.
                The employee will be able to see this reason.
            </p>

            <label htmlFor="rejection-reason">
                Rejection Reason *
            </label>

            <textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter the reason for rejecting this leave..."
                rows={4}
                minLength={5}
                maxLength={1000}
            />

            <div className="leave-reject-modal-actions">

                <button
                    type="button"
                    className="leave-modal-cancel"
                    onClick={() => {
                        setShowRejectModal(false);
                        setSelectedLeaveId(null);
                        setRejectionReason("");
                    }}
                    disabled={updatingId !== null}
                >
                    Cancel
                </button>

                <button
                    type="button"
                    className="leave-modal-confirm"
                    onClick={() => {
                        if (rejectionReason.trim().length < 5) {
                            setError(
                                "Please enter a rejection reason of at least 5 characters."
                            );
                            return;
                        }

                        handleReview(
                            selectedLeaveId,
                            "Rejected",
                            rejectionReason.trim()
                        );
                    }}
                    disabled={updatingId !== null}
                >
                    {updatingId !== null
                        ? "Rejecting..."
                        : "Confirm Rejection"}
                </button>

            </div>
        </div>
    </div>
)}
            </main>
        </div>
    );
}

export default LeaveManagement;
