import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { motion } from 'motion/react';
import { BookOpen, Users, ChevronRight, GraduationCap, Clock, FileCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Classroom {
  id: string;
  name: string;
  professorId: string;
  studentIds: string[];
}

interface Professor {
  uid: string;
  name: string;
}

export default function StudentPage() {
  const { user } = useAuth();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [professors, setProfessors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchClassrooms();
    }
  }, [user]);

  const fetchClassrooms = async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'classrooms'), where('studentIds', 'array-contains', user.uid));
      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Classroom));
      setClassrooms(list);
      
      // Fetch professor names
      const profIds = [...new Set(list.map(c => c.professorId))];
      if (profIds.length > 0) {
        const profQuery = query(collection(db, 'users'), where('uid', 'in', profIds));
        const profSnapshot = await getDocs(profQuery);
        const profMap: Record<string, string> = {};
        profSnapshot.docs.forEach(doc => {
          const data = doc.data();
          profMap[doc.id] = data.name;
        });
        setProfessors(profMap);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'classrooms');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Student Dashboard</h1>
          <p className="text-slate-500">Track your classrooms and assignments</p>
        </div>
        <div className="flex items-center space-x-4 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center space-x-2 px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg font-bold text-sm">
            <Users className="h-4 w-4" />
            <span>Student Portal</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <BookOpen className="h-5 w-5 text-indigo-600" />
            <span>My Classrooms</span>
          </h2>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {[1, 2].map(i => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 animate-pulse h-48" />
              ))}
            </div>
          ) : classrooms.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
              <div className="bg-slate-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <BookOpen className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">No Classrooms Joined</h3>
              <p className="text-slate-500 mb-6 max-w-sm mx-auto">You haven't been added to any classrooms yet. Contact your professor if you think this is a mistake.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {classrooms.map((classroom) => (
                <motion.div
                  key={classroom.id}
                  whileHover={{ y: -4 }}
                  className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="bg-indigo-50 p-3 rounded-xl">
                      <BookOpen className="h-6 w-6 text-indigo-600" />
                    </div>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                    {classroom.name}
                  </h3>
                  <div className="flex items-center space-x-2 text-slate-500 text-sm mb-6">
                    <GraduationCap className="h-4 w-4" />
                    <span className="font-medium">Prof. {professors[classroom.professorId] || 'Loading...'}</span>
                  </div>
                  <Link
                    to={`/classroom/${classroom.id}`}
                    className="w-full flex items-center justify-center space-x-2 py-2.5 bg-slate-50 text-slate-700 rounded-lg font-bold hover:bg-slate-100 transition-colors"
                  >
                    <span>Enter Classroom</span>
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar - Quick Stats */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Clock className="h-5 w-5 text-indigo-600" />
            <span>Recent Activity</span>
          </h2>
          
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-sm">
            <div className="flex items-start space-x-4">
              <div className="bg-emerald-50 p-2 rounded-lg">
                <FileCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">Keep it up!</p>
                <p className="text-xs text-slate-500 mt-1">Check your classrooms regularly for new assignments and deadlines.</p>
              </div>
            </div>
            
            <div className="pt-6 border-t border-slate-100">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-bold text-slate-700">Classrooms</span>
                <span className="text-lg font-bold text-indigo-600">{classrooms.length}</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full w-1/3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
