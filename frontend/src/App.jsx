
import React from "react";

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import Register from "./components/Register";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import EmployeeManagement from "./components/EmployeeManagement";
import Attendance from "./components/Attendance";
import ProtectedRoute from "./components/ProtectedRoute";
import AddEmployee from "./components/AddEmployee";
import EditEmployee from "./components/EditEmployee";
import Reports from "./components/Reports";
import AdminLogin from "./components/AdminLogin";
import UserDashboard from "./components/UserDashboard";
import UserAttendance from "./components/UserAttendance";
import UserProfile from "./components/UserProfile";
import UserLeave from "./components/UserLeave";
import LeaveManagement from "./components/LeaveManagement";

function App() {

    return (

        <BrowserRouter>

            
<Routes>

    {/* Default Route */}
    <Route
        path="/"
        element={<Navigate to="/register" replace />}
    />

    {/* Registration */}
    <Route path="/register" element={<Register />} />

    {/* Employee Login */}
    <Route path="/login" element={<Login />} />

    {/* Admin Login */}
    <Route path="/admin-login" element={<AdminLogin />} />

    {/* =========================
        ADMIN PORTAL
    ========================= */}

    <Route
        path="/dashboard"
        element={
            <ProtectedRoute role="admin">
                <Dashboard />
            </ProtectedRoute>
        }
    />

    <Route
        path="/employee-management"
        element={
            <ProtectedRoute role="admin">
                <EmployeeManagement />
            </ProtectedRoute>
        }
    />

    <Route
        path="/attendance"
        element={
            <ProtectedRoute role="admin">
                <Attendance />
            </ProtectedRoute>
        }
    />

    <Route
        path="/add-employee"
        element={
            <ProtectedRoute role="admin">
                <AddEmployee />
            </ProtectedRoute>
        }
    />

    <Route
        path="/edit-employee"
        element={
            <ProtectedRoute role="admin">
                <EditEmployee />
            </ProtectedRoute>
        }
    />

    <Route
        path="/reports"
        element={
            <ProtectedRoute role="admin">
                <Reports />
            </ProtectedRoute>
        }
    />

    {/* =========================
        EMPLOYEE PORTAL
    ========================= */}

    <Route
        path="/user-dashboard"
        element={
            <ProtectedRoute role="employee">
                <UserDashboard />
            </ProtectedRoute>
        }
    />

    <Route
        path="/user-attendance"
        element={
            <ProtectedRoute role="employee">
                <UserAttendance />
            </ProtectedRoute>
        }
    />

    <Route
        path="/user-profile"
        element={
            <ProtectedRoute role="employee">
                <UserProfile />
            </ProtectedRoute>
        }
    />

    <Route
    path="/user-leave"
    element={
        <ProtectedRoute role="employee">
            <UserLeave />
        </ProtectedRoute>
    }
/>

<Route
    path="/leave-management"
    element={
        <ProtectedRoute role="admin">
            <LeaveManagement />
        </ProtectedRoute>
    }
/>

    {/* Fallback Route */}
    <Route
        path="*"
        element={<Navigate to="/login" replace />}
    />

</Routes>


        </BrowserRouter>

    );
}

export default App;
