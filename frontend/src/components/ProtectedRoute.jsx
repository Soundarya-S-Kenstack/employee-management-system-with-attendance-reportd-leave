
import React from "react";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, role }) {

    const employeeToken = sessionStorage.getItem("access_token");
    const adminToken = sessionStorage.getItem("admin_access_token");

    // Employee-only pages
    if (role === "employee") {
        if (!employeeToken || adminToken) {
            return <Navigate to="/login" replace />;
        }
    }

    // Admin-only pages
    if (role === "admin") {
        if (!adminToken || employeeToken) {
            return <Navigate to="/admin-login" replace />;
        }
    }

    return children;
}

export default ProtectedRoute;
