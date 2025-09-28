import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { 
  BookOpen, 
  Clock, 
  Users, 
  TrendingUp, 
  Play, 
  Eye, 
  Edit, 
  Trash2,
  Search,
  Filter
} from 'lucide-react';

interface Quiz {
  id: string;
  _id?: string; // MongoDB ID
  title: string;
  description: string;
  totalQuestions: number;
  timeLimit: number;
  createdAt: string;
  classId?: string;
  className?: string;
  instructor?: {
    name: string;
  };
  stats?: {
    totalAttempts: number;
    averageScore: number;
    completionRate: number;
  };
}

const QuizList: React.FC = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterClass, setFilterClass] = useState('all');
  const [classes, setClasses] = useState<Array<{id: string, name: string}>>([]);

  useEffect(() => {
    fetchQuizzes();
    fetchClasses();
  }, []);

  const fetchQuizzes = async () => {
    try {
      const endpoint = user?.role === 'instructor' ? '/upload/quizzes' : '/quiz/available';
      console.log('Fetching quizzes from endpoint:', endpoint, 'for user role:', user?.role);
      const response = await axios.get(endpoint);
      console.log('Quizzes response:', response.data);
      
      // Check if response has quizzes array
      if (!response.data || !response.data.quizzes) {
        console.warn('No quizzes data in response:', response.data);
        setQuizzes([]);
        return;
      }
      
      // Map MongoDB _id to id for frontend compatibility
      const mappedQuizzes = response.data.quizzes.map((quiz: any) => ({
        ...quiz,
        id: quiz._id || quiz.id // Use _id if available, fallback to id
      }));
      
      console.log('Mapped quizzes:', mappedQuizzes);
      setQuizzes(mappedQuizzes);
    } catch (error: any) {
      console.error('Error fetching quizzes:', error);
      console.error('Error details:', {
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        message: error.message
      });
      
      // Show user-friendly error message
      if (error.response?.status === 404) {
        console.log('Quiz endpoint not found, trying alternative...');
        // Try alternative endpoint for students
        if (user?.role === 'student') {
          try {
            const altResponse = await axios.get('/quiz/student');
            console.log('Alternative endpoint response:', altResponse.data);
            const mappedQuizzes = altResponse.data.quizzes?.map((quiz: any) => ({
              ...quiz,
              id: quiz._id || quiz.id
            })) || [];
            setQuizzes(mappedQuizzes);
            return;
          } catch (altError) {
            console.error('Alternative endpoint also failed:', altError);
          }
        }
      }
      
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const endpoint = user?.role === 'instructor' ? '/class/instructor' : '/class/student';
      const response = await axios.get(endpoint);
      const mappedClasses = response.data.classes.map((cls: any) => ({
        id: cls._id || cls.id,
        name: cls.name
      }));
      setClasses(mappedClasses);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const handleDeleteQuiz = async (quizId: string) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;

    try {
      await axios.delete(`/upload/quiz/${quizId}`);
      setQuizzes(quizzes.filter(quiz => quiz.id !== quizId));
    } catch (error) {
      console.error('Error deleting quiz:', error);
    }
  };

  const filteredQuizzes = quizzes.filter(quiz => {
    const matchesSearch = quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quiz.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClass = filterClass === 'all' || quiz.classId === filterClass;
    return matchesSearch && matchesClass;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {user?.role === 'instructor' ? 'My Quizzes' : 'Available Quizzes'}
          </h1>
          <p className="text-gray-600 mt-2">
            {user?.role === 'instructor' 
              ? 'Manage and track your quiz performance'
              : 'Choose a quiz to test your knowledge'
            }
          </p>
        </div>
        
        {user?.role === 'instructor' && (
          <Link
            to="/upload"
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <BookOpen className="w-4 h-4" />
            <span>Create Quiz</span>
          </Link>
        )}
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search quizzes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Classes</option>
              {classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.name}</option>
              ))}
            </select>
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-gray-400" />
            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="all">All Difficulty</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quizzes Grid */}
      {filteredQuizzes.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
          <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No quizzes found</h3>
          <p className="text-gray-500 mb-6">
            {user?.role === 'instructor' 
              ? 'Create your first quiz by uploading a lecture'
              : 'No quizzes are available at the moment'
            }
          </p>
          {user?.role === 'instructor' && (
            <Link
              to="/upload"
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center space-x-2"
            >
              <BookOpen className="w-4 h-4" />
              <span>Create Quiz</span>
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredQuizzes.map((quiz) => (
            <div key={quiz.id} className="bg-white rounded-xl shadow-sm border hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {quiz.title}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {quiz.description || 'No description available'}
                    </p>
                  </div>
                  
                  {user?.role === 'instructor' && (
                    <div className="flex items-center space-x-1 ml-2">
                      <button
                        onClick={() => handleDeleteQuiz(quiz.id)}
                        className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                        title="Delete quiz"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center text-sm text-gray-600">
                    <BookOpen className="w-4 h-4 mr-2" />
                    <span>{quiz.totalQuestions} questions</span>
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>{quiz.timeLimit} minutes</span>
                  </div>
                  
                  {quiz.instructor && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="w-4 h-4 mr-2" />
                      <span>By {quiz.instructor.name}</span>
                    </div>
                  )}
                  
                  {quiz.className && (
                    <div className="flex items-center text-sm text-blue-600">
                      <BookOpen className="w-4 h-4 mr-2" />
                      <span>{quiz.className}</span>
                    </div>
                  )}
                  
                  {user?.role === 'instructor' && quiz.stats && (
                    <div className="flex items-center text-sm text-gray-600">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      <span>{quiz.stats.totalAttempts} attempts</span>
                    </div>
                  )}
                </div>

                {/* Stats for Instructors */}
                {user?.role === 'instructor' && quiz.stats && (
                  <div className="grid grid-cols-2 gap-4 mb-6 p-3 bg-gray-50 rounded-lg">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">
                        {Math.round(quiz.stats.averageScore)}%
                      </div>
                      <div className="text-xs text-gray-600">Avg Score</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">
                        {Math.round(quiz.stats.completionRate)}%
                      </div>
                      <div className="text-xs text-gray-600">Completion</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="text-xs text-gray-500">
                    Created {new Date(quiz.createdAt).toLocaleDateString()}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {user?.role === 'instructor' ? (
                      <>
                        <Link
                          to={`/quiz/${quiz.id}`}
                          className="p-2 text-gray-400 hover:text-blue-600 transition-colors"
                          title="View quiz"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <button
                          className="p-2 text-gray-400 hover:text-green-600 transition-colors"
                          title="Edit quiz"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <Link
                        to={`/quiz/${quiz.id}`}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-1"
                        onClick={() => {
                          // Quiz start functionality is working
                        }}
                      >
                        <Play className="w-4 h-4" />
                        <span>Start Quiz</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default QuizList;
