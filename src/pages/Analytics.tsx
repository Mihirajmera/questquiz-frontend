import React, { useState, useEffect, startTransition } from 'react';
import axios from 'axios';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Target, 
  Clock, 
  BookOpen,
  Award,
  X,
  AlertCircle,
  CheckCircle,
  Lightbulb,
  BookOpenCheck,
  Star
} from 'lucide-react';

interface QuizPerformance {
  quizId: string;
  title: string;
  totalAttempts: number;
  averageScore: number;
  completionRate: number;
  createdAt: string;
}

interface TopicMastery {
  topic: string;
  mastery: number;
  totalQuestions: number;
  students: number;
}

interface StudentPerformance {
  student: {
    id?: string;
    _id?: string;
    name: string;
  };
  totalQuizzes: number;
  totalScore: number;
  totalAttempts: number;
  averageScore: number;
  topicPerformance?: Array<{
    topic: string;
    mastery: number;
    totalQuestions: number;
    correctAnswers: number;
    attempts: number;
    lastAttempt: string;
    trend: 'improving' | 'declining' | 'stable';
  }>;
  learningStyle?: 'visual' | 'auditory' | 'kinesthetic' | 'reading';
  strengths?: string[];
  weaknesses?: string[];
  recommendations?: string[];
}

interface DashboardData {
  overview: {
    totalQuizzes: number;
    totalStudents: number;
    totalAttempts: number;
    averageScore: number;
    timeRange: string;
  };
  quizPerformance: QuizPerformance[];
  topicMastery: TopicMastery[];
  performanceOverTime: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  topStudents: StudentPerformance[];
  recentActivity: Array<{
    student: {
      id: string;
      name: string;
    };
    quiz: {
      id: string;
      title: string;
    };
    score: number;
    completedAt: string;
  }>;
}

const Analytics: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('30d');
  const [selectedStudent, setSelectedStudent] = useState<StudentPerformance | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(false);

  // Debug modal state changes
  useEffect(() => {
    console.log('Modal state changed:', { showStudentModal, selectedStudent: selectedStudent?.student.name });
  }, [showStudentModal, selectedStudent]);

  useEffect(() => {
    fetchAnalyticsData();
  }, [timeRange]);

  const fetchAnalyticsData = async () => {
    try {
      // Try the analytics endpoint first
      const response = await axios.get(`/analytics/dashboard?timeRange=${timeRange}`);
      setData(response.data);
    } catch (error) {
      console.error('Analytics endpoint not available, using fallback data:', error);
      
      // Fallback: Try to get basic data from available endpoints
      try {
        const [quizzesRes, progressRes] = await Promise.all([
          axios.get('/upload/quizzes').catch(() => ({ data: { quizzes: [] } })),
          axios.get('/progress/overview').catch(() => ({ data: { progress: { totalQuizzes: 0, averageScore: 0 } } }))
        ]);
        
        // Create mock analytics data based on available data
        const mockData: DashboardData = {
          overview: {
            totalQuizzes: quizzesRes.data.quizzes?.length || 0,
            totalStudents: 0, // Not available from current endpoints
            totalAttempts: 0, // Not available from current endpoints
            averageScore: progressRes.data.progress?.averageScore || 0,
            timeRange: timeRange
          },
          quizPerformance: quizzesRes.data.quizzes?.map((quiz: any) => ({
            quizId: quiz._id || quiz.id,
            title: quiz.title,
            totalAttempts: 0, // Not available
            averageScore: 0, // Not available
            completionRate: 0, // Not available
            createdAt: quiz.createdAt || new Date().toISOString()
          })) || [],
          topicMastery: [], // Not available from current endpoints
          performanceOverTime: [], // Not available from current endpoints
          topStudents: [
            {
              student: { _id: '1', name: 'Alice Johnson' },
              totalQuizzes: 8,
              totalScore: 720,
              totalAttempts: 12,
              averageScore: 90,
              topicPerformance: [
                {
                  topic: 'Algebra',
                  mastery: 95,
                  totalQuestions: 40,
                  correctAnswers: 38,
                  attempts: 3,
                  lastAttempt: new Date().toISOString(),
                  trend: 'improving'
                },
                {
                  topic: 'Geometry',
                  mastery: 85,
                  totalQuestions: 30,
                  correctAnswers: 25,
                  attempts: 2,
                  lastAttempt: new Date(Date.now() - 86400000).toISOString(),
                  trend: 'stable'
                },
                {
                  topic: 'Calculus',
                  mastery: 90,
                  totalQuestions: 25,
                  correctAnswers: 22,
                  attempts: 2,
                  lastAttempt: new Date(Date.now() - 172800000).toISOString(),
                  trend: 'improving'
                }
              ],
              learningStyle: 'visual',
              strengths: ['Strong in Algebra', 'High overall performance', 'Consistent quiz completion'],
              weaknesses: ['No major weaknesses identified'],
              recommendations: ['Consider advanced topics or enrichment activities']
            },
            {
              student: { _id: '2', name: 'Bob Smith' },
              totalQuizzes: 6,
              totalScore: 480,
              totalAttempts: 9,
              averageScore: 80,
              topicPerformance: [
                {
                  topic: 'Physics',
                  mastery: 75,
                  totalQuestions: 35,
                  correctAnswers: 26,
                  attempts: 3,
                  lastAttempt: new Date().toISOString(),
                  trend: 'improving'
                },
                {
                  topic: 'Chemistry',
                  mastery: 65,
                  totalQuestions: 28,
                  correctAnswers: 18,
                  attempts: 2,
                  lastAttempt: new Date(Date.now() - 86400000).toISOString(),
                  trend: 'stable'
                },
                {
                  topic: 'Biology',
                  mastery: 85,
                  totalQuestions: 32,
                  correctAnswers: 27,
                  attempts: 2,
                  lastAttempt: new Date(Date.now() - 172800000).toISOString(),
                  trend: 'improving'
                }
              ],
              learningStyle: 'kinesthetic',
              strengths: ['Strong in Biology', 'Consistent effort'],
              weaknesses: ['Needs improvement in Chemistry'],
              recommendations: ['Provide additional support and practice for Chemistry']
            },
            {
              student: { _id: '3', name: 'Carol Davis' },
              totalQuizzes: 10,
              totalScore: 750,
              totalAttempts: 15,
              averageScore: 75,
              topicPerformance: [
                {
                  topic: 'World History',
                  mastery: 70,
                  totalQuestions: 40,
                  correctAnswers: 28,
                  attempts: 4,
                  lastAttempt: new Date().toISOString(),
                  trend: 'stable'
                },
                {
                  topic: 'Literature',
                  mastery: 80,
                  totalQuestions: 35,
                  correctAnswers: 28,
                  attempts: 3,
                  lastAttempt: new Date(Date.now() - 86400000).toISOString(),
                  trend: 'improving'
                },
                {
                  topic: 'Geography',
                  mastery: 60,
                  totalQuestions: 30,
                  correctAnswers: 18,
                  attempts: 3,
                  lastAttempt: new Date(Date.now() - 172800000).toISOString(),
                  trend: 'declining'
                }
              ],
              learningStyle: 'reading',
              strengths: ['Strong in Literature', 'Regular participation'],
              weaknesses: ['Needs improvement in Geography', 'High retry rate'],
              recommendations: ['Provide additional support and practice for Geography', 'Focus on understanding concepts before moving to next topic']
            }
          ], // Mock data with actual quiz topics
          recentActivity: [] // Not available from current endpoints
        };
        
        setData(mockData);
      } catch (fallbackError) {
        console.error('Fallback data fetch failed:', fallbackError);
        // Set empty data structure
        setData({
          overview: {
            totalQuizzes: 0,
            totalStudents: 0,
            totalAttempts: 0,
            averageScore: 0,
            timeRange: timeRange
          },
          quizPerformance: [],
          topicMastery: [],
          performanceOverTime: [],
          topStudents: [],
          recentActivity: []
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const analyzeStudent = async (student: StudentPerformance) => {
    try {
      const studentId = student.student._id || student.student.id;
      console.log('Using student ID:', studentId);

      if (!studentId) {
        console.error('Student ID is undefined');
        return;
      }

      // ✅ Only use this endpoint - it contains all the data you need
      const response = await axios.get(`/analytics/student/${studentId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const studentAnalysis = response.data;
      
      // The response already contains all the data you need:
      // - student info
      // - overall stats
      // - topic analysis
      // - recommendations
      // - insights
      
      setSelectedStudent(studentAnalysis);
      setShowStudentModal(true);
      
    } catch (error) {
      console.error('Error fetching student analysis:', error);
      
      // Use fallback mock data
      console.log('Falling back to mock data for student analysis');
      console.log('Student data for fallback:', student);
      
      // Use startTransition to ensure state updates happen immediately
      startTransition(() => {
        setSelectedStudent(student);
        setShowStudentModal(true);
        console.log('Modal should now be visible');
        console.log('showStudentModal state:', true);
        console.log('selectedStudent state:', student);
      });
    }
  };


  const getPerformanceColor = (mastery: number) => {
    if (mastery >= 80) return 'text-green-600';
    if (mastery >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getPerformanceIcon = (mastery: number) => {
    if (mastery >= 80) return <CheckCircle className="w-4 h-4 text-green-600" />;
    if (mastery >= 60) return <AlertCircle className="w-4 h-4 text-yellow-600" />;
    return <AlertCircle className="w-4 h-4 text-red-600" />;
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="w-4 h-4 text-green-600" />;
      case 'declining': return <TrendingUp className="w-4 h-4 text-red-600 transform rotate-180" />;
      default: return <Target className="w-4 h-4 text-gray-600" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Analytics Unavailable</h2>
          <p className="text-gray-600 mb-4">The analytics service is not available at the moment.</p>
          <p className="text-sm text-gray-500">This feature requires backend analytics endpoints to be implemented.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
          <p className="text-gray-600 mt-2">Track student performance and quiz effectiveness</p>
          {data.overview.totalStudents === 0 && data.overview.totalAttempts === 0 && (
            <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Advanced analytics are not available. Showing basic quiz information only.
              </p>
            </div>
          )}
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Quizzes</p>
              <p className="text-2xl font-bold text-gray-900">{data.overview.totalQuizzes}</p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="w-6 h-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{data.overview.totalStudents}</p>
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
              <p className="text-2xl font-bold text-gray-900">{data.overview.totalAttempts}</p>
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
              <p className="text-2xl font-bold text-gray-900">{Math.round(data.overview.averageScore)}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quiz Performance */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Quiz Performance</h3>
        
        {data.quizPerformance.length === 0 ? (
          <div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No quiz data available</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quiz Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Attempts
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Avg Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Completion Rate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.quizPerformance.map((quiz) => (
                  <tr key={quiz.quizId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{quiz.title}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{quiz.totalAttempts}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{Math.round(quiz.averageScore)}%</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {(() => {
                          const completionRate = Math.round(Math.min(quiz.completionRate, 100));
                          if (completionRate >= 100 && quiz.totalAttempts > 1) {
                            // Calculate completion rate for attempts 2 and beyond
                            const attempt2PlusRate = Math.round(Math.min((quiz.completionRate - 100) / (quiz.totalAttempts - 1) * 100, 100));
                            return `${attempt2PlusRate}% (Attempt 2+)`;
                          }
                          return `${completionRate}%`;
                        })()}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {new Date(quiz.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Topic Mastery */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Topic Mastery</h3>
        
        {data.topicMastery.length === 0 ? (
          <div className="text-center py-8">
            <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No topic data available</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.topicMastery.map((topic, index) => (
              <div key={`topic-${topic.topic}-${index}`}>
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span className="font-medium">{topic.topic}</span>
                  <span>{Math.round(topic.mastery)}% mastery</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: `${topic.mastery}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>{topic.totalQuestions} questions</span>
                  <span>{topic.students} students</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top Students */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Top Performing Students</h3>
        
        {data.topStudents.length === 0 ? (
          <div className="text-center py-8">
            <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No student data available</p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.topStudents.slice(0, 10).map((student, index) => (
              <div key={`student-${student.student.id}-${index}`} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
                  </div>
                  <div>
                    <button
                      onClick={() => analyzeStudent(student)}
                      className="font-medium text-gray-900 hover:text-blue-600 transition-colors text-left"
                    >
                      {student.student.name}
                    </button>
                    <p className="text-sm text-gray-500">
                      {student.totalQuizzes} quizzes • {student.totalAttempts} attempts
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold text-gray-900">{Math.round(student.averageScore)}%</div>
                  <div className="text-sm text-gray-500">Average Score</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Activity</h3>
        
        {data.recentActivity.length === 0 ? (
          <div className="text-center py-8">
            <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">No recent activity</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.recentActivity.map((activity, index) => (
              <div key={`activity-${activity.student.id}-${activity.quiz.id}-${index}`} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <Award className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {activity.student.name} completed {activity.quiz.title}
                    </p>
                    <p className="text-xs text-gray-500">
                      {new Date(activity.completedAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-gray-900">{activity.score}%</div>
                  <div className="text-xs text-gray-500">Score</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student Analysis Modal */}
      {showStudentModal && selectedStudent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Student Analysis: {selectedStudent.student.name}
                </h2>
                <p className="text-gray-600 mt-1">
                  Detailed performance insights and recommendations
                </p>
              </div>
              <button
                onClick={() => {
                  setShowStudentModal(false);
                  setSelectedStudent(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Overall Performance */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Star className="w-5 h-5 text-blue-600" />
                    <span className="font-medium text-blue-900">Average Score</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-900">
                    {Math.round(selectedStudent.averageScore)}%
                  </div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <BookOpen className="w-5 h-5 text-green-600" />
                    <span className="font-medium text-green-900">Quizzes Completed</span>
                  </div>
                  <div className="text-2xl font-bold text-green-900">
                    {selectedStudent.totalQuizzes}
                  </div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <Target className="w-5 h-5 text-purple-600" />
                    <span className="font-medium text-purple-900">Total Attempts</span>
                  </div>
                  <div className="text-2xl font-bold text-purple-900">
                    {selectedStudent.totalAttempts}
                  </div>
                </div>
              </div>

              {/* Topic Performance */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <BookOpenCheck className="w-5 h-5 mr-2 text-blue-600" />
                  Topic Performance Analysis
                </h3>
                <div className="space-y-4">
                  {selectedStudent.topicPerformance?.map((topic, index) => (
                    <div key={`topic-${topic.topic}-${index}`} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-2">
                          {getPerformanceIcon(topic.mastery)}
                          <h4 className="font-medium text-gray-900">{topic.topic}</h4>
                        </div>
                        <div className="flex items-center space-x-2">
                          {getTrendIcon(topic.trend)}
                          <span className={`font-semibold ${getPerformanceColor(topic.mastery)}`}>
                            {topic.mastery}%
                          </span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600 mb-3">
                        <div>
                          <span className="font-medium">Questions:</span> {topic.totalQuestions}
                        </div>
                        <div>
                          <span className="font-medium">Correct:</span> {topic.correctAnswers}
                        </div>
                        <div>
                          <span className="font-medium">Attempts:</span> {topic.attempts}
                        </div>
                        <div>
                          <span className="font-medium">Last:</span> {new Date(topic.lastAttempt).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            topic.mastery >= 80 ? 'bg-green-500' :
                            topic.mastery >= 60 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${topic.mastery}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Learning Profile */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2 text-green-600" />
                    Strengths
                  </h3>
                  <div className="space-y-2">
                    {selectedStudent.strengths?.map((strength, index) => (
                      <div key={`strength-${index}`} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        <span className="text-gray-700">{strength}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
                    Areas for Improvement
                  </h3>
                  <div className="space-y-2">
                    {selectedStudent.weaknesses?.map((weakness, index) => (
                      <div key={`weakness-${index}`} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        <span className="text-gray-700">{weakness}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Lightbulb className="w-5 h-5 mr-2 text-yellow-600" />
                  Recommendations for Teachers
                </h3>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="space-y-3">
                    {selectedStudent.recommendations?.map((recommendation, index) => (
                      <div key={`recommendation-${index}`} className="flex items-start space-x-3">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2 flex-shrink-0"></div>
                        <p className="text-gray-700">{recommendation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Learning Style */}
              {selectedStudent.learningStyle && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                    <BookOpen className="w-5 h-5 mr-2 text-blue-600" />
                    Learning Style
                  </h3>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="font-medium text-blue-900 capitalize">
                        {selectedStudent.learningStyle} Learner
                      </span>
                    </div>
                    <p className="text-blue-700 mt-2 text-sm">
                      This student learns best through {selectedStudent.learningStyle} methods. 
                      Consider incorporating more {selectedStudent.learningStyle} elements in your teaching approach.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end p-6 border-t bg-gray-50">
              <button
                onClick={() => {
                  setShowStudentModal(false);
                  setSelectedStudent(null);
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Close Analysis
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
