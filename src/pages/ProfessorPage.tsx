import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { collection, getDocs, setDoc, doc, query, where, addDoc } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, BookOpen, Users, Calendar, FileText, ChevronRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

interface Classroom {
  id: string;
  name: string;
  professorId: string;
  studentIds: string[];
}

interface Student {
  uid: string;
  name: string;
  email: string;
}

export default function ProfessorPage() {
  const { user } = useAuth();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  
  // New Classroom Form
  const [newClassName, setNewClassName] = useState('');
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');

  useEffect(() => {
    if (user) {
      fetchClassrooms();
      fetchStudents();
    }
  }, [user]);

  const fetchClassrooms = async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'classrooms'), where('professorId', '==', user.uid));
      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Classroom));
      setClassrooms(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'classrooms');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'student'));
      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map(doc => doc.data() as Student);
      setStudents(list);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName || selectedStudents.length === 0) {
      toast.error('Please provide a name and select at least one student');
      return;
    }

    try {
      const classroomId = `class_${Date.now()}`;
      const classroomData: Classroom = {
        id: classroomId,
        name: newClassName,
        professorId: user!.uid,
        studentIds: selectedStudents
      };

      await setDoc(doc(db, 'classrooms', classroomId), classroomData);
      toast.success('Classroom created!');
      setNewClassName('');
      setSelectedStudents([]);
      setIsCreating(false);
      fetchClassrooms();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'classrooms');
    }
  };

  const toggleStudent = (uid: string) => {
    setSelectedStudents(prev => 
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(studentSearch.toLowerCase()) || 
    s.email.toLowerCase().includes(studentSearch.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Professor Dashboard</h1>
          <p className="text-slate-500">Manage your classrooms and assignments</p>
        </div>
        <button
          onClick={() => setIsCreating(true)}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-95"
        >
          <Plus className="h-5 w-5" />
          <span>New Classroom</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 animate-pulse h-48" />
          ))}
        </div>
      ) : classrooms.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
          <div className="bg-slate-50 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <BookOpen className="h-8 w-8 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">No Classrooms Yet</h3>
          <p className="text-slate-500 mb-6 max-w-sm mx-auto">Create your first classroom to start assigning work to your students.</p>
          <button
            onClick={() => setIsCreating(true)}
            className="text-indigo-600 font-bold hover:underline"
          >
            Create Classroom &rarr;
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
                <div className="flex items-center space-x-1 text-slate-400 text-sm font-medium">
                  <Users className="h-4 w-4" />
                  <span>{classroom.studentIds.length} Students</span>
                </div>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">
                {classroom.name}
              </h3>
              <div className="flex items-center space-x-4 mt-6">
                <Link
                  to={`/classroom/${classroom.id}`}
                  className="flex-1 flex items-center justify-center space-x-2 py-2.5 bg-slate-50 text-slate-700 rounded-lg font-bold hover:bg-slate-100 transition-colors"
                >
                  <span>View Details</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create Classroom Modal */}
      <AnimatePresence>
        {isCreating && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-2xl font-bold text-slate-900">Create New Classroom</h2>
                <button
                  onClick={() => setIsCreating(false)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="h-6 w-6 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleCreateClassroom} className="p-6 space-y-6 overflow-y-auto">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Classroom Name</label>
                  <input
                    type="text"
                    required
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="e.g. Advanced Mathematics 101"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-sm font-bold text-slate-700">Select Students</label>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">
                      {selectedStudents.length} Selected
                    </span>
                  </div>
                  
                  <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder="Search students by name or email..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto p-1 border border-slate-100 rounded-xl bg-slate-50/30">
                    {filteredStudents.map(student => (
                      <button
                        key={student.uid}
                        type="button"
                        onClick={() => toggleStudent(student.uid)}
                        className={`flex items-center space-x-3 p-3 rounded-xl border-2 transition-all text-left ${
                          selectedStudents.includes(student.uid)
                            ? 'bg-indigo-50 border-indigo-600'
                            : 'bg-white border-transparent hover:border-slate-200'
                        }`}
                      >
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold ${
                          selectedStudents.includes(student.uid) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {student.name[0]}
                        </div>
                        <div className="overflow-hidden">
                          <p className={`text-sm font-bold truncate ${selectedStudents.includes(student.uid) ? 'text-indigo-900' : 'text-slate-700'}`}>
                            {student.name}
                          </p>
                          <p className="text-xs text-slate-400 truncate">{student.email}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="flex-1 py-3 px-6 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-6 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    Create Classroom
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
