
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import EmployeeSidebar from "./EmployeeSidebar";
import "../UserPortal.css";

const API_URL = "http://127.0.0.1:8000";

function UserProfile() {
    const navigate = useNavigate();

    const [employee, setEmployee] = useState(null);

    const [formData, setFormData] = useState({
        first_name: "",
        last_name: "",
        mobile: "",
        gender: "",
        date_of_birth: "",
        address: ""
    });

    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Automatically hide success and error messages
    useEffect(() => {
        if (!success && !error) return;

        const timer = setTimeout(() => {
            setSuccess("");
            setError("");
        }, 4000);

        return () => clearTimeout(timer);
    }, [success, error]);

    // Fetch employee profile
    useEffect(() => {
        const token = sessionStorage.getItem("access_token");

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        const fetchProfile = async () => {
            try {
                const response = await fetch(`${API_URL}/employee/me`, {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                if (response.status === 401) {
                    sessionStorage.removeItem("access_token");
                    navigate("/login", { replace: true });
                    return;
                }

                const result = await response.json();

                if (!response.ok) {
                    throw new Error(
                        result.detail || "Unable to load profile."
                    );
                }

                setEmployee(result);

                const nameParts = (result.full_name || "")
                    .trim()
                    .split(/\s+/);

                setFormData({
                    first_name: nameParts[0] || "",
                    last_name: nameParts.slice(1).join(" ") || "",
                    mobile: result.mobile || "",
                    gender: result.gender || "",
                    date_of_birth: result.date_of_birth || "",
                    address: result.address || ""
                });

            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [navigate]);

    // Handle input changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Cancel editing and restore original values
    const handleCancel = () => {
        const nameParts = (employee.full_name || "")
            .trim()
            .split(/\s+/);

        setFormData({
            first_name: nameParts[0] || "",
            last_name: nameParts.slice(1).join(" ") || "",
            mobile: employee.mobile || "",
            gender: employee.gender || "",
            date_of_birth: employee.date_of_birth || "",
            address: employee.address || ""
        });

        setEditing(false);
        setError("");
        setSuccess("");
    };

    // Save updated employee profile
    const handleSave = async () => {
        setError("");
        setSuccess("");

        if (!formData.first_name.trim()) {
            setError("First name is required.");
            return;
        }

        if (!/^\d{10}$/.test(formData.mobile.trim())) {
            setError("Please enter a valid 10-digit mobile number.");
            return;
        }

        const token = sessionStorage.getItem("access_token");

        if (!token) {
            navigate("/login", { replace: true });
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(`${API_URL}/employee/me`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    first_name: formData.first_name.trim(),
                    last_name: formData.last_name.trim(),
                    mobile: formData.mobile.trim(),
                    gender: formData.gender || null,
                    date_of_birth: formData.date_of_birth || null,
                    address: formData.address.trim()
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
                    result.detail || "Unable to update profile."
                );
            }

            const updatedEmployee = result.employee || result;

            setEmployee(updatedEmployee);

            const nameParts = (updatedEmployee.full_name || "")
                .trim()
                .split(/\s+/);

            setFormData({
                first_name: nameParts[0] || "",
                last_name: nameParts.slice(1).join(" ") || "",
                mobile: updatedEmployee.mobile || "",
                gender: updatedEmployee.gender || "",
                date_of_birth: updatedEmployee.date_of_birth || "",
                address: updatedEmployee.address || ""
            });

            setEditing(false);
            setSuccess("Profile updated successfully!");

        } catch (error) {
            setError(error.message);
        } finally {
            setSaving(false);
        }
    };

    // Format date
    const formatDate = (date) => {
        if (!date) return "N/A";

        return new Date(date + "T00:00:00").toLocaleDateString("en-IN");
    };

    const fieldClass = editing
        ? "profile-input"
        : "profile-input profile-readonly";

    if (loading) {
        return <div className="user-loading">Loading profile...</div>;
    }

    return (
        <div className="user-layout">

            <EmployeeSidebar activePage="profile" />

            <main className="user-main">

                <div className="user-header">
                    <h1>My Profile</h1>
                    <p>View and manage your personal information.</p>
                </div>

                {/* Success Message */}
                {success && (
                    <div className="profile-message profile-success">
                        <span className="message-icon">✓</span>

                        <span>{success}</span>

                        <button
                            type="button"
                            className="message-close"
                            onClick={() => setSuccess("")}
                            aria-label="Close success message"
                        >
                            ×
                        </button>
                    </div>
                )}

                {/* Error Message */}
                {error && (
                    <div className="profile-message profile-error">
                        <span className="message-icon">!</span>

                        <span>{error}</span>

                        <button
                            type="button"
                            className="message-close"
                            onClick={() => setError("")}
                            aria-label="Close error message"
                        >
                            ×
                        </button>
                    </div>
                )}

                {employee && (
                    <div className="profile-card">

                        {/* Profile Heading */}
                        <div className="profile-heading">

                            <div className="profile-avatar">
                                {employee.full_name?.charAt(0).toUpperCase()}
                            </div>

                            <div>
                                <h2>{employee.full_name}</h2>
                                <p>{employee.designation || "Employee"}</p>
                            </div>

                            <button
                                type="button"
                                className="profile-edit-button"
                                onClick={() => {
                                    setEditing(true);
                                    setError("");
                                    setSuccess("");
                                }}
                                hidden={editing}
                            >
                                Edit Profile
                            </button>

                        </div>

                        {/* Personal Information */}
                        <h3 className="profile-section-title">
                            Personal Information
                        </h3>

                        <div className="profile-details">

                            <div className="profile-field">
                                <label>First Name *</label>

                                <input
                                    type="text"
                                    className={fieldClass}
                                    name="first_name"
                                    value={formData.first_name}
                                    onChange={handleChange}
                                    disabled={!editing}
                                />
                            </div>

                            <div className="profile-field">
                                <label>Last Name</label>

                                <input
                                    type="text"
                                    className={fieldClass}
                                    name="last_name"
                                    value={formData.last_name}
                                    onChange={handleChange}
                                    disabled={!editing}
                                />
                            </div>

                            <div className="profile-field">
                                <label>Official Email</label>

                                <input
                                    type="email"
                                    className="profile-input profile-readonly"
                                    value={employee.email || ""}
                                    disabled
                                    readOnly
                                />
                            </div>

                            <div className="profile-field">
                                <label>Mobile Number *</label>

                                <input
                                    type="text"
                                    className={fieldClass}
                                    name="mobile"
                                    value={formData.mobile}
                                    onChange={handleChange}
                                    disabled={!editing}
                                    maxLength={10}
                                    inputMode="numeric"
                                />
                            </div>

                            <div className="profile-field">
                                <label>Gender</label>

                                <select
                                    className={fieldClass}
                                    name="gender"
                                    value={formData.gender}
                                    onChange={handleChange}
                                    disabled={!editing}
                                >
                                    <option value="">Select Gender</option>
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div className="profile-field">
                                <label>Date of Birth</label>

                                <input
                                    type="date"
                                    className={fieldClass}
                                    name="date_of_birth"
                                    value={formData.date_of_birth || ""}
                                    onChange={handleChange}
                                    disabled={!editing}
                                />
                            </div>

                            <div className="profile-field profile-full-width">
                                <label>Address</label>

                                <textarea
                                    className={fieldClass}
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    disabled={!editing}
                                    rows={3}
                                />
                            </div>

                        </div>

                        {/* Employment Information */}
                        <h3 className="profile-section-title">
                            Employment Information
                        </h3>

                        <div className="profile-details">

                            <div className="profile-field">
                                <label>Employee ID</label>

                                <input
                                    className="profile-input profile-readonly"
                                    value={employee.employee_id || ""}
                                    disabled
                                    readOnly
                                />
                            </div>

                            <div className="profile-field">
                                <label>Department</label>

                                <input
                                    className="profile-input profile-readonly"
                                    value={employee.department || "N/A"}
                                    disabled
                                    readOnly
                                />
                            </div>

                            <div className="profile-field">
                                <label>Designation</label>

                                <input
                                    className="profile-input profile-readonly"
                                    value={employee.designation || "N/A"}
                                    disabled
                                    readOnly
                                />
                            </div>

                            <div className="profile-field">
                                <label>Joining Date</label>

                                <input
                                    className="profile-input profile-readonly"
                                    value={formatDate(employee.joining_date)}
                                    disabled
                                    readOnly
                                />
                            </div>

                            <div className="profile-field">
                                <label>Employment Status</label>

                                <input
                                    className="profile-input profile-readonly"
                                    value={employee.status || "N/A"}
                                    disabled
                                    readOnly
                                />
                            </div>

                        </div>

                        {/* Save and Cancel Buttons */}
                        {editing && (
                            <div className="profile-actions">

                                <button
                                    type="button"
                                    className="profile-save-button"
                                    onClick={handleSave}
                                    disabled={saving}
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    className="profile-cancel-button"
                                    onClick={handleCancel}
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                            </div>
                        )}

                    </div>
                )}

            </main>
        </div>
    );
}

export default UserProfile;
