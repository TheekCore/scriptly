import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ThemeProvider } from "./context/ThemeContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import SubjectDetails from "./pages/SubjectDetails.jsx";
import SubjectStudy from "./pages/SubjectStudy.jsx";
import UploadNote from "./pages/UploadNote.jsx";
import NoteDetails from "./pages/NoteDetails.jsx";

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public authentication route */}
            <Route path="/login" element={<Login />} />

            {/* Protected routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/upload"
              element={
                <ProtectedRoute>
                  <UploadNote />
                </ProtectedRoute>
              }
            />

            <Route
              path="/subjects/:id"
              element={
                <ProtectedRoute>
                  <SubjectDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/subjects/:id/study"
              element={
                <ProtectedRoute>
                  <SubjectStudy />
                </ProtectedRoute>
              }
            />

            <Route
              path="/notes/:id"
              element={
                <ProtectedRoute>
                  <NoteDetails />
                </ProtectedRoute>
              }
            />

            {/* Fallback route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
