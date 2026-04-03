import { useAuth } from '../contexts/AuthContext';
import { useNavigate, Navigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, LogIn, Shield, GraduationCap, Users } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { user, login, role, loading } = useAuth();
  const navigate = useNavigate();
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  if (loading) return null;
  if (user && role) return <Navigate to="/" replace />;

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      await login();
      toast.success('Logged in successfully!');
      navigate('/');
    } catch (error) {
      toast.error('Login failed. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const features = [
    { icon: Shield, title: 'Admin Control', desc: 'Manage students and professors with ease.' },
    { icon: GraduationCap, title: 'Professor Tools', desc: 'Create classrooms and assignments effortlessly.' },
    { icon: Users, title: 'Student Portal', desc: 'Track your assignments and submit work on time.' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left side - Branding & Info */}
      <div className="lg:w-1/2 bg-indigo-700 p-8 lg:p-16 flex flex-col justify-center text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-indigo-600 rounded-full opacity-20 blur-3xl" />
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-indigo-800 rounded-full opacity-20 blur-3xl" />
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10"
        >
          <div className="flex items-center space-x-3 mb-8">
            <div className="bg-white p-3 rounded-2xl shadow-xl">
              <BookOpen className="h-8 w-8 text-indigo-700" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">Assignment Alerter</h1>
          </div>
          
          <h2 className="text-4xl lg:text-5xl font-extrabold mb-6 leading-tight">
            Streamline Your Academic Workflow
          </h2>
          <p className="text-indigo-100 text-lg mb-12 max-w-lg leading-relaxed">
            A unified platform for students, professors, and administrators to manage assignments, classrooms, and notifications in real-time.
          </p>

          <div className="space-y-6">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 }}
                className="flex items-start space-x-4"
              >
                <div className="bg-indigo-600/50 p-2 rounded-lg backdrop-blur-sm">
                  <f.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg">{f.title}</h3>
                  <p className="text-indigo-200 text-sm">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right side - Login form */}
      <div className="lg:w-1/2 p-8 lg:p-16 flex flex-col justify-center items-center bg-white">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <div className="mb-12">
            <h3 className="text-3xl font-bold text-slate-900 mb-2">Welcome Back</h3>
            <p className="text-slate-500">Sign in with your Google account to continue</p>
          </div>

          <button
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="w-full flex items-center justify-center space-x-3 py-4 px-6 bg-white border-2 border-slate-200 rounded-xl text-slate-700 font-bold text-lg hover:bg-slate-50 hover:border-indigo-200 transition-all shadow-sm active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoggingIn ? (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full"
              />
            ) : (
              <>
                <svg className="h-6 w-6" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Sign in with Google</span>
              </>
            )}
          </button>

          <div className="mt-12 pt-12 border-t border-slate-100">
            <p className="text-slate-400 text-sm mb-4 uppercase font-bold tracking-widest">Trusted by Educators</p>
            <div className="flex justify-center space-x-8 opacity-40 grayscale">
              <div className="h-8 w-24 bg-slate-200 rounded-md" />
              <div className="h-8 w-24 bg-slate-200 rounded-md" />
              <div className="h-8 w-24 bg-slate-200 rounded-md" />
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
