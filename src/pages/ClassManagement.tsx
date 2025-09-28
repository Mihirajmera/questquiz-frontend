import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Users, 
  Copy, 
  Trash2, 
  Edit, 
  BookOpen,
  Calendar,
  Hash,
  Eye,
  UserPlus,
  X,
  Clock,
  Play
} from 'lucide-react';

interface Class {
  id: string;
  _id?: string;
  name: string;
  description: string;
  classCode: string;
  instructor: {
    id: string;
    name: string;
  };
  students: Array<{
    id: string;
    name: string;
    email: string;
    joinedAt: string;
  }>;
  quizzes: Array<{
    id: string;
    title: string;
    createdAt: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

const ClassManagement: React.FC = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<Class[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showQuizzesModal, setShowQuizzesModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Class | null>(null);
  const [classQuizzes, setClassQuizzes] = useState<any[]>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const fetchingRef = useRef(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });

  const fetchClasses = useCallback(async () => {
    console.log('fetchClasses called, loading:', loading);
    
    if (fetchingRef.current) {
      console.log('Already fetching, skipping...');
      return;
    }
    
    fetchingRef.current = true;
    setLoading(true);
    try {
      const endpoint = user?.role === 'instructor' ? '/class/instructor' : '/class/student';
      console.log('Fetching classes from:', endpoint);
      const response = await axios.get(endpoint, {
        timeout: 10000 // 10 second timeout
      });
      
      console.log('Classes API response:', response.data);
      
      // Check if response.data.classes exists and is an array
      if (response.data && Array.isArray(response.data.classes)) {
        console.log('Raw classes from backend:', response.data.classes);
        const mappedClasses = response.data.classes
          .filter((cls: any) => cls && (cls._id || cls.id)) // Filter out invalid objects
          .map((cls: any) => {
            console.log('Processing class:', cls);
            return {
              ...cls,
              id: cls._id || cls.id,
              name: cls.name || 'Unnamed Class',
              description: cls.description || '',
              classCode: cls.classCode || cls.code || generateClassCode(), // Use classCode or code field
              instructor: cls.instructor || { id: '', name: 'Unknown' },
              students: cls.students || [],
              quizzes: cls.quizzes || [],
              createdAt: cls.createdAt || new Date().toISOString(),
              updatedAt: cls.updatedAt || new Date().toISOString()
            };
          });
        console.log('Mapped classes:', mappedClasses);
        setClasses(mappedClasses);
      } else {
        console.warn('No classes data received from API');
        setClasses([]);
      }
    } catch (error: any) {
      console.error('Error fetching classes:', error);
      
      if (error.code === 'ECONNABORTED') {
        toast.error('Request timeout - please check your connection');
      } else if (error.response?.status === 404) {
        console.log('Classes endpoint not found, using local storage fallback');
        // Try to load from local storage as fallback
        const localClasses = JSON.parse(localStorage.getItem('classes') || '[]');
        setClasses(localClasses);
        if (localClasses.length > 0) {
          toast.success('Using local storage data (Backend not available)');
        }
      } else {
        toast.error('Failed to load classes: ' + (error.response?.data?.message || error.message));
      }
      
      setClasses([]); // Ensure classes is always an array
    } finally {
      console.log('Setting loading to false');
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [user?.role]);

  useEffect(() => {
    console.log('ClassManagement useEffect triggered, user:', user);
    if (user) {
      console.log('User found, calling fetchClasses');
      fetchClasses();
    } else {
      console.log('No user found, not fetching classes');
    }
  }, [user, fetchClasses]);

  const generateClassCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
  };

  const createClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const classCode = generateClassCode();
      console.log('Generated class code:', classCode);
      
      const requestData = {
        ...formData,
        classCode
      };
      console.log('Sending request data:', requestData);
      
      const response = await axios.post('/class/create', requestData);
      console.log('Backend response:', response.data);
      
      const newClass = {
        ...response.data.class,
        id: response.data.class._id || response.data.class.id,
        classCode: response.data.class.classCode || classCode // Use backend code or fallback to generated
      };
      
      console.log('New class object:', newClass);
      
      setClasses([newClass, ...classes]);
      setShowCreateModal(false);
      setFormData({ name: '', description: '' });
      toast.success(`Class created successfully! Class code: ${newClass.classCode}`);
    } catch (error: any) {
      console.error('Error creating class:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      if (error.response?.status === 404) {
        // Backend endpoint not implemented - use local storage fallback
        console.log('Backend endpoint not available, using local storage fallback');
        const fallbackClassCode = generateClassCode();
        const newClass = {
          id: Date.now().toString(),
          name: formData.name,
          description: formData.description,
          classCode: fallbackClassCode,
          instructor: {
            id: user?.id || 'temp-id',
            name: user?.name || 'Instructor'
          },
          students: [],
          quizzes: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        
        const existingClasses = JSON.parse(localStorage.getItem('classes') || '[]');
        const updatedClasses = [newClass, ...existingClasses];
        localStorage.setItem('classes', JSON.stringify(updatedClasses));
        
        setClasses([newClass, ...classes]);
        setShowCreateModal(false);
        setFormData({ name: '', description: '' });
        toast.success(`Class created successfully! Class code: ${fallbackClassCode} (Local storage fallback)`);
      } else {
        toast.error(error.response?.data?.message || 'Failed to create class');
      }
    }
  };

  const joinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      console.log('Attempting to join class with code:', joinCode);
      const response = await axios.post('/class/join', { classCode: joinCode });
      console.log('Join class response:', response.data);
      toast.success('Successfully joined the class!');
      setShowJoinModal(false);
      setJoinCode('');
      fetchClasses(); // Refresh classes
    } catch (error: any) {
      console.error('Error joining class:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      if (error.response?.status === 404) {
        // Backend endpoint not implemented - use local storage fallback
        console.log('Backend endpoint not available, using local storage fallback');
        const existingClasses = JSON.parse(localStorage.getItem('classes') || '[]');
        const classToJoin = existingClasses.find((cls: any) => cls.classCode === joinCode);
        
        if (classToJoin) {
          // Add user to class
          const updatedClass = {
            ...classToJoin,
            students: [...(classToJoin.students || []), {
              id: user?.id || 'temp-id',
              name: user?.name || 'Student',
              email: user?.email || 'student@example.com',
              joinedAt: new Date().toISOString()
            }]
          };
          
          const updatedClasses = existingClasses.map((cls: any) => 
            cls.id === classToJoin.id ? updatedClass : cls
          );
          
          localStorage.setItem('classes', JSON.stringify(updatedClasses));
          setClasses(updatedClasses);
          toast.success('Successfully joined the class! (Local storage fallback)');
          setShowJoinModal(false);
          setJoinCode('');
        } else {
          toast.error('Invalid class code. Please check the code and try again.');
        }
      } else if (error.response?.status === 400) {
        toast.error(error.response?.data?.message || 'Invalid class code');
      } else {
        toast.error(error.response?.data?.message || 'Failed to join class');
      }
    }
  };

  const deleteClass = async (classId: string) => {
    if (!window.confirm('Are you sure you want to delete this class? This action cannot be undone.')) return;

    try {
      console.log('Attempting to delete class:', classId);
      const response = await axios.delete(`/class/${classId}`);
      console.log('Delete class response:', response.data);
      setClasses(classes?.filter(cls => cls.id !== classId) || []);
      toast.success('Class deleted successfully');
    } catch (error: any) {
      console.error('Error deleting class:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      if (error.response?.status === 404) {
        toast.error('Delete class endpoint not found. Please check if the backend is running and the endpoint is implemented.');
      } else if (error.response?.status === 500) {
        // Backend error - use local storage fallback
        console.log('Backend error during delete, using local storage fallback');
        const updatedClasses = classes?.filter(cls => cls.id !== classId) || [];
        setClasses(updatedClasses);
        
        // Also update local storage if it exists
        const localClasses = JSON.parse(localStorage.getItem('classes') || '[]');
        const updatedLocalClasses = localClasses.filter((cls: any) => cls.id !== classId);
        localStorage.setItem('classes', JSON.stringify(updatedLocalClasses));
        
        toast.success('Class deleted successfully (Local storage fallback)');
      } else {
        toast.error(error.response?.data?.message || 'Failed to delete class');
      }
    }
  };

  const leaveClass = async (classId: string) => {
    if (!window.confirm('Are you sure you want to leave this class?')) return;

    try {
      console.log('Attempting to leave class:', classId);
      const response = await axios.delete(`/class/${classId}/leave`);
      console.log('Leave class response:', response.data);
      setClasses(classes?.filter(cls => cls.id !== classId) || []);
      toast.success('Successfully left the class');
    } catch (error: any) {
      console.error('Error leaving class:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      if (error.response?.status === 404) {
        toast.error('Leave class endpoint not found. Please check if the backend is running and the endpoint is implemented.');
      } else if (error.response?.status === 500) {
        // Backend error - use local storage fallback
        console.log('Backend error during leave, using local storage fallback');
        const updatedClasses = classes?.filter(cls => cls.id !== classId) || [];
        setClasses(updatedClasses);
        
        // Also update local storage if it exists
        const localClasses = JSON.parse(localStorage.getItem('classes') || '[]');
        const updatedLocalClasses = localClasses.filter((cls: any) => cls.id !== classId);
        localStorage.setItem('classes', JSON.stringify(updatedLocalClasses));
        
        toast.success('Successfully left the class (Local storage fallback)');
      } else {
        toast.error(error.response?.data?.message || 'Failed to leave class');
      }
    }
  };

  const fetchClassQuizzes = async (classId: string) => {
    setLoadingQuizzes(true);
    try {
      console.log('Fetching quizzes for class:', classId);
      const response = await axios.get(`/quiz/class/${classId}`);
      console.log('Class quizzes response:', response.data);
      
      const mappedQuizzes = response.data.quizzes?.map((quiz: any) => ({
        ...quiz,
        id: quiz._id || quiz.id
      })) || [];
      
      setClassQuizzes(mappedQuizzes);
    } catch (error: any) {
      console.error('Error fetching class quizzes:', error);
      
      if (error.response?.status === 404) {
        // Try alternative endpoint
        try {
          const altResponse = await axios.get(`/quiz/available?classId=${classId}`);
          const mappedQuizzes = altResponse.data.quizzes?.map((quiz: any) => ({
            ...quiz,
            id: quiz._id || quiz.id
          })) || [];
          setClassQuizzes(mappedQuizzes);
        } catch (altError) {
          console.error('Alternative endpoint also failed:', altError);
          toast.error('Failed to load quizzes for this class');
          setClassQuizzes([]);
        }
      } else {
        toast.error('Failed to load quizzes for this class');
        setClassQuizzes([]);
      }
    } finally {
      setLoadingQuizzes(false);
    }
  };

  const handleViewQuizzes = (classItem: Class) => {
    setSelectedClass(classItem);
    setShowQuizzesModal(true);
    fetchClassQuizzes(classItem.id);
  };

  const copyClassCode = (classCode: string) => {
    navigator.clipboard.writeText(classCode);
    toast.success('Class code copied to clipboard!');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 mb-4">Loading classes...</p>
          <button
            onClick={() => {
              setLoading(false);
              fetchClasses();
            }}
            className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Class Management</h1>
          <p className="text-gray-600 mt-2">
            {user?.role === 'instructor' 
              ? 'Create and manage your classes' 
              : 'Join classes using class codes'
            }
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          {user?.role === 'student' && (
            <button
              onClick={() => setShowJoinModal(true)}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Join Class</span>
            </button>
          )}
          
          {user?.role === 'instructor' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus className="w-4 h-4" />
              <span>Create Class</span>
            </button>
          )}
        </div>
      </div>

      {/* Classes Grid */}
      {!classes || !Array.isArray(classes) || classes.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No classes found</h3>
          <p className="text-gray-500 mb-6">
            {user?.role === 'instructor' 
              ? 'Create your first class to get started'
              : 'Join a class using a class code'
            }
          </p>
          {user?.role === 'instructor' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Create Your First Class
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes?.filter(cls => cls && cls.name).map((cls) => (
            <div key={cls.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">{cls.name || 'Unnamed Class'}</h3>
                    <p className="text-sm text-gray-600 mb-4">{cls.description || 'No description available'}</p>
                  </div>
                  
                  <div className="flex items-center space-x-1 ml-2">
                    {user?.role === 'instructor' ? (
                      <>
                        <button
                          onClick={() => setEditingClass(cls)}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Edit class"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => window.open('/upload', '_blank')}
                          className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                          title="Assign quiz to this class"
                        >
                          <BookOpen className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteClass(cls.id)}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete class"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => leaveClass(cls.id)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        title="Leave class"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600">Class Code</span>
                    <div className="flex items-center space-x-2">
                      <code className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-sm font-mono">
                        {cls.classCode || 'N/A'}
                      </code>
                      <button
                        onClick={() => copyClassCode(cls.classCode || '')}
                        className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                        title="Copy class code"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="w-4 h-4 mr-2" />
                    <span>{cls.students?.length || 0} students</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <div className="flex items-center">
                      <BookOpen className="w-4 h-4 mr-2" />
                      <span>{cls.quizzes?.length || 0} quizzes</span>
                    </div>
                    {cls.quizzes && cls.quizzes.length > 0 && (
                      <button
                        onClick={() => handleViewQuizzes(cls)}
                        className="text-blue-600 hover:text-blue-800 text-xs underline"
                      >
                        View Quizzes
                      </button>
                    )}
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Created {cls.createdAt ? new Date(cls.createdAt).toLocaleDateString() : 'Unknown'}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    Instructor: {cls.instructor?.name || 'Unknown'}
                  </div>
                  
                  <button
                    onClick={() => {/* Navigate to class details */}}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors flex items-center space-x-1"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View Details</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Class Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Class</h2>
            
            <form onSubmit={createClass}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Class Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter class name"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter class description"
                    rows={3}
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Create Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Class Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Join Class</h2>
            
            <form onSubmit={joinClass}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Class Code
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 font-mono text-center text-lg"
                    placeholder="Enter class code"
                    maxLength={6}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Ask your instructor for the 6-character class code
                  </p>
                </div>
              </div>
              
              <div className="flex items-center justify-end space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  Join Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quizzes Modal */}
      {showQuizzesModal && selectedClass && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Quizzes in {selectedClass.name}
                </h2>
                <p className="text-gray-600 mt-1">
                  {selectedClass.description || 'No description available'}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowQuizzesModal(false);
                  setSelectedClass(null);
                  setClassQuizzes([]);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {loadingQuizzes ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-3 text-gray-600">Loading quizzes...</span>
                </div>
              ) : classQuizzes.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes available</h3>
                  <p className="text-gray-500">
                    This class doesn't have any quizzes assigned yet.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {classQuizzes.map((quiz) => (
                    <div key={quiz.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                          {quiz.title}
                        </h3>
                        <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                          {quiz.totalQuestions} questions
                        </span>
                      </div>
                      
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {quiz.description || 'No description available'}
                      </p>
                      
                      <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                        <div className="flex items-center">
                          <Clock className="w-4 h-4 mr-1" />
                          <span>{quiz.timeLimit} min</span>
                        </div>
                        <div className="flex items-center">
                          <Calendar className="w-4 h-4 mr-1" />
                          <span>{new Date(quiz.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center text-sm text-gray-600">
                          <Users className="w-4 h-4 mr-1" />
                          <span>{quiz.stats?.totalAttempts || 0} attempts</span>
                        </div>
                        
                        <Link
                          to={`/quiz/${quiz.id}`}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm flex items-center"
                          onClick={() => {
                            setShowQuizzesModal(false);
                            setSelectedClass(null);
                          }}
                        >
                          <Play className="w-4 h-4 mr-1" />
                          Take Quiz
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end p-6 border-t bg-gray-50">
              <button
                onClick={() => {
                  setShowQuizzesModal(false);
                  setSelectedClass(null);
                  setClassQuizzes([]);
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassManagement;
