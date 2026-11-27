
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EmployeeSidebar from "./EmployeeSidebar";
import "../UserPortal.css";

const API_URL = "http://127.0.0.1:8000";

function UserLeave() {
    const navigate = useNavigate();

    const currentYear = new Date().getFullYear();

    const [year, setYear] = useState(currentYear);

    const [leaveData, setLeaveData] = useState({
        total_leave: 12,
        leave_taken: 0,
        leave_balance: 12,
        pending_days: 0,
        requests: []
    });

    const [formData, setFormData] = useState({
        start_date: "",
        end_date: "",
        reason: ""
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const fetchLeaves = async () => {
        const token = sessionStorage.getItem("access_token");

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        try {
            setLoading(true);
            setError("");

            const response = await fetch(
                `${API_URL}/employee/leaves?year=${year}`,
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
                    result.detail || "Unable to load leave information."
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
        fetchLeaves();
    }, [year]);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (!formData.start_date || !formData.end_date) {
            setError("Please select both leave dates.");
            return;
        }

        if (formData.end_date < formData.start_date) {
            setError("End date cannot be before start date.");
            return;
        }

        if (!formData.reason.trim()) {
            setError("Please enter your leave reason.");
            return;
        }

        const token = sessionStorage.getItem("access_token");

        try {
            setSubmitting(true);

            const response = await fetch(`${API_URL}/employee/leaves`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    start_date: formData.start_date,
                    end_date: formData.end_date,
                    reason: formData.reason.trim()
                })
            });

            if (response.status === 401) {
                sessionStorage.removeItem("access_token");
                navigate("/login", { replace: true });
                return;
            }

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.detail || "Unable to submit leave request."
                );
            }

            setSuccess("Leave request submitted successfully!");

            setFormData({
                start_date: "",
                end_date: "",
                reason: ""
            });

            await fetchLeaves();

        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date + "T00:00:00").toLocaleDateString("en-IN");
    };

    const getStatusClass = (status) => {
        if (status === "Approved") return "leave-status-approved";
        if (status === "Rejected") return "leave-status-rejected";

        return "leave-status-pending";
    };

    return (
        <div className="user-layout">

            <EmployeeSidebar activePage="leave" />

            <main className="user-main">

                <div className="user-header">
                    <h1>Leave Management</h1>
                    <p>Apply for leave and track your leave requests.</p>
                </div>

                {success && (
                    <div className="leave-alert leave-alert-success">
                        {success}
                        <button onClick={() => setSuccess("")}>×</button>
                    </div>
                )}

                {error && (
                    <div className="leave-alert leave-alert-error">
                        {error}
                        <button onClick={() => setError("")}>×</button>
                    </div>
                )}

                <div className="leave-year-filter">
                    <label htmlFor="leave-year">Leave Year</label>

                    <select
                        id="leave-year"
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                    >
                        {[currentYear - 1, currentYear, currentYear + 1].map(
                            item => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            )
                        )}
                    </select>
                </div>

                {loading ? (
                    <div className="user-loading">
                        Loading leave information...
                    </div>
                ) : (
                    <>
                        {/* Leave Summary */}
                        <div className="leave-summary-grid">

                            <div className="leave-summary-card">
                                <span>Total Paid Leave</span>
                                <h2>{leaveData.total_leave}</h2>
                                <small>Days per year</small>
                            </div>

                            <div className="leave-summary-card">
                                <span>Leave Taken</span>
                                <h2>{leaveData.leave_taken}</h2>
                                <small>Approved days</small>
                            </div>

                            <div className="leave-summary-card leave-balance-card">
                                <span>Leave Balance</span>
                                <h2>{leaveData.leave_balance}</h2>
                                <small>Available days</small>
                            </div>

                            <div className="leave-summary-card">
                                <span>Pending Days</span>
                                <h2>{leaveData.pending_days}</h2>
                                <small>Awaiting approval</small>
                            </div>

                        </div>

                        {/* Apply Leave Form */}
                        <section className="leave-panel">

                            <div className="leave-panel-heading">
                                <h2>Apply for Leave</h2>
                                <p>Submit your leave request for admin approval.</p>
                            </div>

                            <form onSubmit={handleSubmit}>

                                <div className="leave-form-grid">

                                    <div className="leave-form-field">
                                        <label>From Date *</label>

                                        <input
                                            type="date"
                                            name="start_date"
                                            value={formData.start_date}
                                            onChange={handleChange}
                                            min={`${year}-01-01`}
                                            max={`${year}-12-31`}
                                            required
                                        />
                                    </div>

                                    <div className="leave-form-field">
                                        <label>To Date *</label>

                                        <input
                                            type="date"
                                            name="end_date"
                                            value={formData.end_date}
                                            onChange={handleChange}
                                            min={formData.start_date || `${year}-01-01`}
                                            max={`${year}-12-31`}
                                            required
                                        />
                                    </div>

                                    <div className="leave-form-field leave-reason-field">
                                        <label>Reason for Leave *</label>

                                        <textarea
                                            name="reason"
                                            value={formData.reason}
                                            onChange={handleChange}
                                            placeholder="Enter your reason for requesting leave..."
                                            rows={4}
                                            minLength={5}
                                            maxLength={1000}
                                            required
                                        />
                                    </div>

                                </div>

                                <button
                                    type="submit"
                                    className="leave-submit-button"
                                    disabled={submitting}
                                >
                                    {submitting
                                        ? "Submitting..."
                                        : "Submit Leave Request"}
                                </button>

                            </form>

                        </section>

                        {/* Leave Request History */}
                        <section className="leave-panel">

                            <div className="leave-panel-heading">
                                <h2>My Leave Requests</h2>
                                <p>Track the status of your applications.</p>
                            </div>

                            <div className="leave-table-wrapper">

                                <table className="leave-table">
                                    <thead>
                                        <tr>
                                            <th>Leave ID</th>
                                            <th>From Date</th>
                                            <th>To Date</th>
                                            <th>Days</th>
                                            <th>Reason</th>
                                            <th>Status</th>
                                            <th>Admin's Response</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {leaveData.requests.length > 0 ? (
                                            leaveData.requests.map(item => (
                                                <tr key={item.leave_id}>
                                                    <td>LV-{String(item.leave_id).padStart(3, "0")}</td>

                                                    <td>{formatDate(item.start_date)}</td>

                                                    <td>{formatDate(item.end_date)}</td>

                                                    <td>{item.leave_days}</td>

                                                    <td className="leave-reason-cell">
                                                        {item.reason}
                                                    </td>

                                                    <td>
    <span className={`leave-status ${getStatusClass(item.status)}`}>
        {item.status}
    </span>
</td>

{/* NEW: Admin rejection reason */}
<td>
    {item.status === "Rejected" ? (
        <div className="leave-rejection-reason">
            <strong>Rejection Reason</strong>
            <p>{item.rejection_reason || "No reason provided."}</p>
        </div>
    ) : item.status === "Approved" ? (
        <span className="leave-response-approved">
            Your leave has been approved.
        </span>
    ) : (
        <span className="leave-response-pending">
            Awaiting admin review
        </span>
    )}
</td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="7" className="leave-empty">
                                                    No leave requests found for {year}.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>

                            </div>

                        </section>
                    </>
                )}

            </main>
        </div>
    );
}

export default UserLeave;
