import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import AdminPage from './pages/AdminPage';
import ProfessorPage from './pages/ProfessorPage';
import StudentPage from './pages/StudentPage';
import ClassroomPage from './pages/ClassroomPage';
import { motion, AnimatePresence } from 'motion/react';

function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) {
  const { user, loading, role } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && role && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function HomeRedirect() {
  const { role, loading } = useAuth();
  
  if (loading) return null;
  
  if (role === 'admin') return <Navigate to="/admin" replace />;
  if (role === 'professor') return <Navigate to="/professor" replace />;
  if (role === 'student') return <Navigate to="/student" replace />;
  
  return <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <AnimatePresence mode="wait">
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            
            <Route path="/" element={<Layout />}>
              <Route index element={<HomeRedirect />} />
              
              <Route path="admin" element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminPage />
                </ProtectedRoute>
              } />
              
              <Route path="professor" element={
                <ProtectedRoute allowedRoles={['professor']}>
                  <ProfessorPage />
                </ProtectedRoute>
              } />
              
              <Route path="student" element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentPage />
                </ProtectedRoute>
              } />
              
              <Route path="classroom/:id" element={
                <ProtectedRoute allowedRoles={['professor', 'student', 'admin']}>
                  <ClassroomPage />
                </ProtectedRoute>
              } />
            </Route>
          </Routes>
        </AnimatePresence>
      </Router>
    </AuthProvider>
  );
}

