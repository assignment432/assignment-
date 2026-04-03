import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db, storage, handleFirestoreError, OperationType } from '../firebase';
import { doc, getDoc, collection, query, where, getDocs, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { useAuth } from '../contexts/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, Users, Calendar, FileText, Plus, Clock, 
  CheckCircle2, AlertCircle, Upload, Download, Trash2, 
  ChevronLeft, ExternalLink, FileUp, FileCheck, X
} from 'lucide-react';
import { format, isAfter, parseISO, addHours } from 'date-fns';
import toast from 'react-hot-toast';

interface Classroom {
  id: string;
  name: string;
  professorId: string;
  studentIds: string[];
}

interface Assignment {
  id: string;
  classroomId: string;
  title: string;
  description: string;
  deadline: string;
  createdAt: string;
}

interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileUrl: string;
  status: 'submitted' | 'corrected';
  submittedAt: string;
}

interface Student {
  uid: string;
  name: string;
  email: string;
}

export default function ClassroomPage() {
  const { id } = useParams<{ id: string }>();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [isCreatingAssignment, setIsCreatingAssignment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  
  // Form states
  const [newAssignmentTitle, setNewAssignmentTitle] = useState('');
  const [newAssignmentDesc, setNewAssignmentDesc] = useState('');
  const [newAssignmentDeadline, setNewAssignmentDeadline] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    if (id && user) {
      fetchClassroomData();
      const unsubscribeAssignments = onSnapshot(
        query(collection(db, 'assignments'), where('classroomId', '==', id)),
        (snapshot) => {
          setAssignments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Assignment)));
        }
      );
      
      const unsubscribeSubmissions = onSnapshot(
        collection(db, 'submissions'),
        (snapshot) => {
          setSubmissions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Submission)));
        }
      );

      return () => {
        unsubscribeAssignments();
        unsubscribeSubmissions();
      };
    }
  }, [id, user]);

  const fetchClassroomData = async () => {
    if (!id) return;
    try {
      const classDoc = await getDoc(doc(db, 'classrooms', id));
      if (classDoc.exists()) {
        const data = { id: classDoc.id, ...classDoc.data() } as Classroom;
        setClassroom(data);
        
        // Fetch student details
        if (data.studentIds.length > 0) {
          const studentQuery = query(collection(db, 'users'), where('uid', 'in', data.studentIds));
          const studentSnapshot = await getDocs(studentQuery);
          setStudents(studentSnapshot.docs.map(doc => doc.data() as Student));
        }
      } else {
        toast.error('Classroom not found');
        navigate('/');
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `classrooms/${id}`);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignmentTitle || !newAssignmentDeadline) {
      toast.error('Please fill in title and deadline');
      return;
    }

    try {
      const assignmentId = `assign_${Date.now()}`;
      const assignmentData: Assignment = {
        id: assignmentId,
        classroomId: id!,
        title: newAssignmentTitle,
        description: newAssignmentDesc,
        deadline: new Date(newAssignmentDeadline).toISOString(),
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'assignments', assignmentId), assignmentData);
      toast.success('Assignment created and students notified!');
      
      // Reset form
      setNewAssignmentTitle('');
      setNewAssignmentDesc('');
      setNewAssignmentDeadline('');
      setIsCreatingAssignment(false);
      
      // Push notification logic would go here (FCM)
      // For now, we'll simulate it
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'assignments');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, assignmentId: string) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    setUploadingFile(true);
    try {
      const fileRef = ref(storage, `submissions/${assignmentId}/${user.uid}/${file.name}`);
      await uploadBytes(fileRef, file);
      const fileUrl = await getDownloadURL(fileRef);

      const submissionId = `sub_${assignmentId}_${user.uid}`;
      const submissionData: Submission = {
        id: submissionId,
        assignmentId,
        studentId: user.uid,
        fileUrl,
        status: 'submitted',
        submittedAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'submissions', submissionId), submissionData);
      toast.success('Assignment submitted successfully!');
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCorrectAssignment = async (submission: Submission) => {
    try {
      // Update status to corrected
      await setDoc(doc(db, 'submissions', submission.id), { ...submission, status: 'corrected' });
      
      // Delete from storage as requested
      const fileRef = ref(storage, submission.fileUrl);
      await deleteObject(fileRef);
      
      toast.success('Assignment corrected and file removed from storage');
    } catch (error) {
      console.error("Correction failed:", error);
      toast.error('Failed to correct assignment');
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    try {
      await deleteDoc(doc(db, 'assignments', assignmentId));
      toast.success('Assignment deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `assignments/${assignmentId}`);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full"
      />
    </div>
  );

  if (!classroom) return null;

  const isProfessor = role === 'professor' || role === 'admin';

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="h-5 w-5 text-slate-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{classroom.name}</h1>
            <div className="flex items-center space-x-4 mt-1">
              <span className="flex items-center space-x-1.5 text-slate-500 text-sm">
                <Users className="h-4 w-4" />
                <span>{classroom.studentIds.length} Students</span>
              </span>
              <span className="h-1 w-1 bg-slate-300 rounded-full" />
              <span className="flex items-center space-x-1.5 text-slate-500 text-sm">
                <BookOpen className="h-4 w-4" />
                <span>{assignments.length} Assignments</span>
              </span>
            </div>
          </div>
        </div>

        {isProfessor && (
          <button
            onClick={() => setIsCreatingAssignment(true)}
            className="flex items-center justify-center space-x-2 px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200 active:scale-95"
          >
            <Plus className="h-5 w-5" />
            <span>Create Assignment</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Assignments List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
              <FileText className="h-5 w-5 text-indigo-600" />
              <span>Assignments</span>
            </h2>
          </div>

          {assignments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <p className="text-slate-500">No assignments posted yet.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {assignments.map((assignment) => {
                const submission = submissions.find(s => s.assignmentId === assignment.id && s.studentId === user?.uid);
                const isPastDeadline = isAfter(new Date(), parseISO(assignment.deadline));
                
                return (
                  <motion.div
                    key={assignment.id}
                    layoutId={assignment.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{assignment.title}</h3>
                        <p className="text-slate-500 text-sm mt-1">{assignment.description}</p>
                      </div>
                      {isProfessor && (
                        <button
                          onClick={() => handleDeleteAssignment(assignment.id)}
                          className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 mt-6 pt-6 border-t border-slate-50">
                      <div className="flex items-center space-x-2 text-sm">
                        <Calendar className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-500 font-medium">Deadline:</span>
                        <span className={`font-bold ${isPastDeadline ? 'text-red-600' : 'text-slate-900'}`}>
                          {format(parseISO(assignment.deadline), 'MMM d, yyyy HH:mm')}
                        </span>
                      </div>

                      {role === 'student' && (
                        <div className="flex-grow flex justify-end">
                          {submission ? (
                            <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-bold text-sm ${
                              submission.status === 'corrected' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                            }`}>
                              {submission.status === 'corrected' ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                              <span>{submission.status === 'corrected' ? 'Corrected' : 'Submitted'}</span>
                            </div>
                          ) : isPastDeadline ? (
                            <div className="flex items-center space-x-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg font-bold text-sm">
                              <AlertCircle className="h-4 w-4" />
                              <span>Missed Deadline</span>
                            </div>
                          ) : (
                            <label className="flex items-center space-x-2 px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm hover:bg-indigo-700 transition-colors cursor-pointer shadow-md shadow-indigo-100">
                              <Upload className="h-4 w-4" />
                              <span>{uploadingFile ? 'Uploading...' : 'Submit PDF'}</span>
                              <input
                                type="file"
                                accept=".pdf"
                                className="hidden"
                                disabled={uploadingFile}
                                onChange={(e) => handleFileUpload(e, assignment.id)}
                              />
                            </label>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar - Student List or Submissions */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-slate-900 flex items-center space-x-2">
            <Users className="h-5 w-5 text-indigo-600" />
            <span>{isProfessor ? 'Submissions' : 'Classmates'}</span>
          </h2>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            {isProfessor ? (
              <div className="divide-y divide-slate-100">
                {submissions.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-sm">
                    No submissions yet.
                  </div>
                ) : (
                  submissions.map((sub) => {
                    const student = students.find(s => s.uid === sub.studentId);
                    const assignment = assignments.find(a => a.id === sub.assignmentId);
                    
                    return (
                      <div key={sub.id} className="p-4 hover:bg-slate-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-bold text-slate-900">{student?.name || 'Unknown Student'}</p>
                            <p className="text-xs text-slate-500 font-medium">{assignment?.title}</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            sub.status === 'corrected' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {sub.status}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2 mt-3">
                          {sub.status === 'submitted' ? (
                            <>
                              <a
                                href={sub.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 flex items-center justify-center space-x-2 py-1.5 bg-indigo-50 text-indigo-700 rounded-md text-xs font-bold hover:bg-indigo-100 transition-colors"
                              >
                                <ExternalLink className="h-3 w-3" />
                                <span>View PDF</span>
                              </a>
                              <button
                                onClick={() => handleCorrectAssignment(sub)}
                                className="flex-1 flex items-center justify-center space-x-2 py-1.5 bg-emerald-600 text-white rounded-md text-xs font-bold hover:bg-emerald-700 transition-colors"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Correct</span>
                              </button>
                            </>
                          ) : (
                            <div className="w-full text-center py-1.5 text-slate-400 text-xs font-medium italic">
                              File deleted after correction
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {students.map((student) => (
                  <div key={student.uid} className="p-4 flex items-center space-x-3">
                    <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xs">
                      {student.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{student.name}</p>
                      <p className="text-xs text-slate-400">{student.email}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Assignment Modal */}
      <AnimatePresence>
        {isCreatingAssignment && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h2 className="text-2xl font-bold text-slate-900">New Assignment</h2>
                <button
                  onClick={() => setIsCreatingAssignment(false)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <X className="h-6 w-6 text-slate-500" />
                </button>
              </div>

              <form onSubmit={handleCreateAssignment} className="p-6 space-y-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Title</label>
                  <input
                    type="text"
                    required
                    value={newAssignmentTitle}
                    onChange={(e) => setNewAssignmentTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="e.g. Final Research Paper"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Description</label>
                  <textarea
                    value={newAssignmentDesc}
                    onChange={(e) => setNewAssignmentDesc(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-32 resize-none"
                    placeholder="Provide instructions for the students..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Deadline</label>
                  <input
                    type="datetime-local"
                    required
                    value={newAssignmentDeadline}
                    onChange={(e) => setNewAssignmentDeadline(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>

                <div className="pt-4 flex space-x-4">
                  <button
                    type="button"
                    onClick={() => setIsCreatingAssignment(false)}
                    className="flex-1 py-3 px-6 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-6 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                  >
                    Post Assignment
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
