
import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import "../App.css";

function AdminLogin() {
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors }
    } = useForm();

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [showSuccess, setShowSuccess] = useState(false);
    const [showError, setShowError] = useState(false);

    const onSubmit = async (data) => {
        setLoading(true);
        setShowSuccess(false);
        setShowError(false);
        setMessage("");

        try {
            const response = await fetch(
                "http://127.0.0.1:8000/admin/login",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(data)
                }
            );

            const result = await response.json();

            // Handle backend errors
            if (!response.ok) {
                throw new Error(
                    result.detail ||
                    "Invalid administrator credentials."
                );
            }

            // Check whether the token was received
            if (!result.access_token) {
                throw new Error(
                    "Admin login token was not received."
                );
            }

            // Store admin authentication token separately
            sessionStorage.removeItem("access_token");

            sessionStorage.setItem(
                "admin_access_token",
                result.access_token
            );

            // Store admin details
            sessionStorage.setItem(
                "admin_name",
                result.full_name || ""
            );

            sessionStorage.setItem(
                "admin_email",
                result.email || ""
            );

            // Display success message
            setShowError(false);
            setShowSuccess(true);

            // Redirect to existing dashboard
            setTimeout(() => {
                navigate("/dashboard");
            }, 1500);

        } catch (error) {
            setShowSuccess(false);
            setMessage(
                error.message ||
                "Admin login failed. Please try again."
            );
            setShowError(true);

        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">

                <h2>Admin Login</h2>

                <h3>Employee Management System</h3>

                <p>Login as an administrator</p>

                {/* Success Message */}
                {showSuccess && (
                    <div className="success-alert">
                        <div className="success-icon">✓</div>

                        <div className="success-text">
                            <h3>Login Successful!</h3>
                            <p>
                                Redirecting to dashboard...
                            </p>
                        </div>
                    </div>
                )}

                {/* Error Message */}
                {showError && (
                    <div className="error-alert">
                        <div className="error-icon">!</div>

                        <div className="error-text">
                            <h3>Login Failed!</h3>
                            <p>{message}</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)}>

                    {/* Email Field */}
                    <div className="form-group">
                        <label>Email Address</label>

                        <input
                            type="email"
                            placeholder="Enter admin email"
                            {...register("email", {
                                required: "Email is required."
                            })}
                        />

                        <small className="error-message">
                            {errors.email?.message}
                        </small>
                    </div>

                    {/* Password Field */}
                    <div className="form-group">
                        <label>Password</label>

                        <input
                            type="password"
                            placeholder="Enter admin password"
                            {...register("password", {
                                required: "Password is required."
                            })}
                        />

                        <small className="error-message">
                            {errors.password?.message}
                        </small>
                    </div>

                    {/* Buttons */}
                    <div className="button-group">

                        <button
                            type="submit"
                            className="register-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Logging in..."
                                : "Admin Login"}
                        </button>

                        <button
                            type="button"
                            className="reset-btn"
                            onClick={() => {
                                reset();
                                setMessage("");
                                setShowError(false);
                                setShowSuccess(false);
                            }}
                            disabled={loading}
                        >
                            Reset
                        </button>

                    </div>

                    {/* Employee Login Link */}
                    <p className="login-link">
                        Employee?
                        <Link to="/login">
                            {" "}Employee Login
                        </Link>
                    </p>

                </form>

            </div>
        </div>
    );
}

export default AdminLogin;
