import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import LoginPage from './pages/LoginPage';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentView from './pages/StudentView';

// Protected Route Component
function ProtectedRoute({
    children,
    allowedRole
}: {
    children: React.ReactNode;
    allowedRole?: 'TEACHER' | 'STUDENT'
}) {
    const { user, isAuthenticated } = useAuth();

    if (!isAuthenticated) {
        return <Navigate to="/" replace />;
    }

    if (allowedRole && user?.role !== allowedRole) {
        return <Navigate to={user?.role === 'TEACHER' ? '/teacher' : '/student'} replace />;
    }

    return <>{children}</>;
}

// App Routes
function AppRoutes() {
    const { isAuthenticated, user } = useAuth();

    return (
        <Routes>
            {/* Public Route */}
            <Route
                path="/"
                element={
                    isAuthenticated
                        ? <Navigate to={user?.role === 'TEACHER' ? '/teacher' : '/student'} replace />
                        : <LoginPage />
                }
            />

            {/* Teacher Route */}
            <Route
                path="/teacher"
                element={
                    <ProtectedRoute allowedRole="TEACHER">
                        <TeacherDashboard />
                    </ProtectedRoute>
                }
            />

            {/* Student Route */}
            <Route
                path="/student"
                element={
                    <ProtectedRoute allowedRole="STUDENT">
                        <StudentView />
                    </ProtectedRoute>
                }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

// Main App Component
export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <SocketProvider>
                    <AppRoutes />
                </SocketProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
