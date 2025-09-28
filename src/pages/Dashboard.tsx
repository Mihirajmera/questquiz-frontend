import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { 
  BookOpen, 
  Upload, 
  BarChart3, 
  Trophy, 
  Play, 
  Clock, 
  TrendingUp,
  Users,
  Target,
  Award
} from 'lucide-react';

interface Quiz {
  id: string;
  _id?: string; // MongoDB ID
  title: string;
  description: string;
  totalQuestions: number;
  timeLimit: number;
  createdAt: string;
  stats: {
    totalAttempts: number;
    averageScore: number;
    completionRate: number;
  };
}

interface GameState {
  xp: number;
  level: number;
  levelInfo: {
    level: number;
    xpForCurrentLevel: number;
    xpForNextLevel: number;
    progress: number;
  };
  badges: Array<{
    id: string;
    name: string;
    description: string;
    icon: string;
    category: string;
    unlockedAt: string;
  }>;
  streaks: {
    current: number;
    longest: number;
  };
  stats: {
    totalQuizzesCompleted: number;
    totalQuestionsAnswered: number;
    averageAccuracy: number;
  };
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalQuizzes: 0,
    totalStudents: 0,
    totalAttempts: 0,
    averageScore: 0
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      if (user?.role === 'instructor') {
        // Fetch instructor dashboard data
        const [quizzesRes, analyticsRes] = await Promise.all([
          axios.get('/upload/quizzes'),
          axios.get('/analytics/dashboard').catch(() => ({ 
            data: { 
              overview: { 
                totalQuizzes: 0, 
                totalStudents: 0, 
                totalAttempts: 0, 
                averageScore: 0 
              } 
            } 
          }))
        ]);
        
        // Map MongoDB _id to id for frontend compatibility
        const mappedQuizzes = quizzesRes.data.quizzes.map((quiz: any) => ({
          ...quiz,
          id: quiz._id || quiz.id
        }));
        
        setQuizzes(mappedQuizzes);
        setStats(analyticsRes.data.overview);
      } else {
        // Fetch student dashboard data
        const [quizzesRes, progressRes] = await Promise.all([
          axios.get('/quiz/available'),
          axios.get('/progress/overview')
        ]);
        
        // Map MongoDB _id to id for frontend compatibility
        const mappedQuizzes = quizzesRes.data.quizzes.map((quiz: any) => ({
          ...quiz,
          id: quiz._id || quiz.id
        }));
        
        setQuizzes(mappedQuizzes);
        setGameState(progressRes.data.gameState);
        setStats({
          totalQuizzes: progressRes.data.progress.totalQuizzes,
          totalStudents: 0,
          totalAttempts: 0,
          averageScore: progressRes.data.progress.averageScore
        });
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.name}! 👋
        </h1>
        <p className="text-blue-100">
          {user?.role === 'instructor' 
            ? 'Manage your quizzes and track student progress'
            : 'Continue your learning journey and unlock new achievements'
          }
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Quizzes</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalQuizzes}</p>
            </div>
          </div>
        </div>

        {user?.role === 'instructor' ? (
          <>
            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Users className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Students</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalStudents}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Target className="w-6 h-6 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Attempts</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalAttempts}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-orange-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Average Score</p>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(stats.averageScore)}%</p>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-100 rounded-lg">
                  <Trophy className="w-6 h-6 text-yellow-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Level</p>
                  <p className="text-2xl font-bold text-gray-900">{gameState?.level || 1}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Award className="w-6 h-6 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">XP</p>
                  <p className="text-2xl font-bold text-gray-900">{gameState?.xp || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-sm border">
              <div className="flex items-center">
                <div className="p-2 bg-red-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-red-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Accuracy</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {Math.round(gameState?.stats.averageAccuracy || 0)}%
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Game State for Students */}
      {user?.role === 'student' && gameState && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Level Progress</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Level {gameState.level}</span>
                <span>{gameState.xp} / {gameState.levelInfo.xpForNextLevel} XP</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${gameState.levelInfo.progress}%` }}
                ></div>
              </div>
            </div>
            
            {gameState.badges.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Badges</h4>
                <div className="flex space-x-2">
                  {gameState.badges.slice(-3).map((badge, index) => (
                    <div key={index} className="flex items-center space-x-1 bg-gray-50 px-3 py-1 rounded-full">
                      <span className="text-lg">{badge.icon}</span>
                      <span className="text-xs text-gray-600">{badge.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {user?.role === 'instructor' ? (
            <>
              <Link
                to="/upload"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Upload className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Upload Lecture</p>
                  <p className="text-sm text-gray-500">Create a new quiz</p>
                </div>
              </Link>

              <Link
                to="/quizzes"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-green-100 rounded-lg">
                  <BookOpen className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">My Quizzes</p>
                  <p className="text-sm text-gray-500">Manage existing quizzes</p>
                </div>
              </Link>

              <Link
                to="/analytics"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Analytics</p>
                  <p className="text-sm text-gray-500">View student progress</p>
                </div>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/quizzes"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Play className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Take Quiz</p>
                  <p className="text-sm text-gray-500">Start a new quiz</p>
                </div>
              </Link>

              <Link
                to="/progress"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-green-100 rounded-lg">
                  <Trophy className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">My Progress</p>
                  <p className="text-sm text-gray-500">View achievements</p>
                </div>
              </Link>

              <Link
                to="/progress"
                className="flex items-center space-x-3 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="font-medium text-gray-900">Leaderboard</p>
                  <p className="text-sm text-gray-500">See rankings</p>
                </div>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Recent Quizzes */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">
            {user?.role === 'instructor' ? 'My Quizzes' : 'Available Quizzes'}
          </h3>
          <Link
            to="/quizzes"
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            View all
          </Link>
        </div>
        
        {quizzes.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              {user?.role === 'instructor' 
                ? 'No quizzes created yet. Upload a lecture to get started!'
                : 'No quizzes available at the moment.'
              }
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {quizzes.slice(0, 3).map((quiz) => (
              <div key={quiz.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">{quiz.title}</h4>
                    <p className="text-sm text-gray-500">
                      {quiz.totalQuestions} questions • {quiz.timeLimit} min
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  {user?.role === 'instructor' && (
                    <div className="text-sm text-gray-500">
                      <p>{quiz.stats.totalAttempts} attempts</p>
                      <p>{Math.round(quiz.stats.averageScore)}% avg score</p>
                    </div>
                  )}
                  <Link
                    to={`/quiz/${quiz.id}`}
                    className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                    onClick={() => {
                      // Quiz start functionality is working
                    }}
                  >
                    {user?.role === 'instructor' ? 'View' : 'Start'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
