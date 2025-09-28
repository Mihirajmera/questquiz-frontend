import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Trophy, 
  Award, 
  Target, 
  TrendingUp, 
  Clock, 
  Star,
  BarChart3,
  Users,
  Zap
} from 'lucide-react';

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
    totalCorrectAnswers: number;
    averageAccuracy: number;
    totalTimeSpent: number;
    fastestQuiz: number | null;
  };
  unlockedWorlds: Array<{
    worldId: string;
    name: string;
    unlockedAt: string;
  }>;
  achievements: Array<{
    id: string;
    name: string;
    description: string;
    unlockedAt: string;
    progress: number;
  }>;
}

interface RecentQuiz {
  quizId: string;
  quizTitle: string;
  bestScore: number;
  totalAttempts: number;
  lastAttempt: string;
  topicMastery: Array<{
    topic: string;
    mastery: number;
    questionsAnswered: number;
    correctAnswers: number;
  }>;
}

interface ProgressData {
  gameState: GameState;
  progress: {
    totalQuizzes: number;
    averageScore: number;
    recentQuizzes: RecentQuiz[];
    overallMastery: number;
  };
}

const Progress: React.FC = () => {
  const [data, setData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'badges' | 'achievements' | 'leaderboard'>('overview');

  useEffect(() => {
    fetchProgressData();
  }, []);

  const fetchProgressData = async () => {
    try {
      const response = await axios.get('/progress/overview');
      setData(response.data);
    } catch (error) {
      console.error('Error fetching progress data:', error);
      
      // Create fallback data when backend is not available
      const fallbackData: ProgressData = {
        gameState: {
          xp: 0,
          level: 1,
          levelInfo: {
            level: 1,
            xpForCurrentLevel: 0,
            xpForNextLevel: 100,
            progress: 0
          },
          badges: [
            {
              id: 'welcome',
              name: 'Welcome!',
              description: 'You\'ve started your learning journey',
              icon: '🎉',
              category: 'achievement',
              unlockedAt: new Date().toISOString()
            }
          ],
          streaks: {
            current: 0,
            longest: 0
          },
          stats: {
            totalQuizzesCompleted: 0,
            totalQuestionsAnswered: 0,
            totalCorrectAnswers: 0,
            averageAccuracy: 0,
            totalTimeSpent: 0,
            fastestQuiz: null
          },
          unlockedWorlds: [],
          achievements: [
            {
              id: 'first-quiz',
              name: 'First Quiz',
              description: 'Complete your first quiz',
              unlockedAt: '',
              progress: 0
            },
            {
              id: 'streak-7',
              name: 'Week Warrior',
              description: 'Maintain a 7-day streak',
              unlockedAt: '',
              progress: 0
            },
            {
              id: 'accuracy-90',
              name: 'Accuracy Master',
              description: 'Achieve 90% accuracy on any quiz',
              unlockedAt: '',
              progress: 0
            }
          ]
        },
        progress: {
          totalQuizzes: 0,
          averageScore: 0,
          recentQuizzes: [],
          overallMastery: 0
        }
      };
      
      setData(fallbackData);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'achievement': return <Trophy className="w-4 h-4" />;
      case 'streak': return <Zap className="w-4 h-4" />;
      case 'mastery': return <Target className="w-4 h-4" />;
      case 'speed': return <Clock className="w-4 h-4" />;
      case 'accuracy': return <Star className="w-4 h-4" />;
      default: return <Award className="w-4 h-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'achievement': return 'bg-yellow-100 text-yellow-800';
      case 'streak': return 'bg-orange-100 text-orange-800';
      case 'mastery': return 'bg-blue-100 text-blue-800';
      case 'speed': return 'bg-green-100 text-green-800';
      case 'accuracy': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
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
          <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Failed to load progress data</p>
          <p className="text-sm text-gray-500 mt-2">Please check your connection and try again</p>
        </div>
      </div>
    );
  }

  const { gameState, progress } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Your Progress</h1>
        <p className="text-blue-100">Track your learning journey and achievements</p>
        {gameState.stats.totalQuizzesCompleted === 0 && (
          <div className="mt-4 p-3 bg-blue-400 bg-opacity-30 rounded-lg">
            <p className="text-sm text-blue-100">
              <strong>Getting Started:</strong> Complete quizzes to unlock achievements and track your progress!
            </p>
          </div>
        )}
      </div>

      {/* Level Progress */}
      <div className="bg-white rounded-xl shadow-sm border p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Level Progress</h2>
          <div className="text-right">
            <div className="text-2xl font-bold text-gray-900">Level {gameState.level}</div>
            <div className="text-sm text-gray-500">{gameState.xp} XP</div>
          </div>
        </div>
        
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Progress to Level {gameState.level + 1}</span>
              <span>{gameState.xp} / {gameState.levelInfo.xpForNextLevel} XP</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-3 rounded-full transition-all duration-500"
                style={{ width: `${gameState.levelInfo.progress}%` }}
              ></div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{gameState.stats.totalQuizzesCompleted}</div>
              <div className="text-sm text-gray-500">Quizzes</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{gameState.stats.totalQuestionsAnswered}</div>
              <div className="text-sm text-gray-500">Questions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{Math.round(gameState.stats.averageAccuracy)}%</div>
              <div className="text-sm text-gray-500">Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-gray-900">{gameState.streaks.current}</div>
              <div className="text-sm text-gray-500">Day Streak</div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'badges', label: 'Badges', icon: Award },
              { id: 'achievements', label: 'Achievements', icon: Trophy },
              { id: 'leaderboard', label: 'Leaderboard', icon: Users }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Quizzes</h3>
                  <div className="space-y-3">
                    {progress.recentQuizzes.length > 0 ? (
                      progress.recentQuizzes.slice(0, 5).map((quiz, index) => (
                        <div key={`quiz-${quiz.quizId}-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="font-medium text-gray-900">{quiz.quizTitle}</p>
                            <p className="text-sm text-gray-500">
                              {quiz.totalAttempts} attempt{quiz.totalAttempts !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-lg font-semibold text-gray-900">{quiz.bestScore}%</div>
                            <div className="text-xs text-gray-500">
                              {new Date(quiz.lastAttempt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No quizzes completed yet</p>
                        <p className="text-sm text-gray-400 mt-1">Complete your first quiz to see your progress here!</p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Topic Mastery</h3>
                  <div className="space-y-3">
                    {progress.recentQuizzes[0]?.topicMastery && progress.recentQuizzes[0].topicMastery.length > 0 ? (
                      progress.recentQuizzes[0].topicMastery.slice(0, 5).map((topic, index) => (
                        <div key={`topic-${topic.topic}-${index}`}>
                          <div className="flex justify-between text-sm text-gray-600 mb-1">
                            <span>{topic.topic}</span>
                            <span>{Math.round(topic.mastery)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                              style={{ width: `${topic.mastery}%` }}
                            ></div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8">
                        <Target className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                        <p className="text-gray-500">No topic mastery data yet</p>
                        <p className="text-sm text-gray-400 mt-1">Complete quizzes to build your topic mastery!</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Badges Tab */}
          {activeTab === 'badges' && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-900 mb-2">{gameState.badges.length}</div>
                <div className="text-gray-600">Badges Earned</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gameState.badges.length > 0 ? (
                  gameState.badges.map((badge, index) => (
                    <div key={`badge-${badge.id}-${index}`} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow">
                      <div className="flex items-center space-x-3 mb-3">
                        <span className="text-2xl">{badge.icon}</span>
                        <div>
                          <h4 className="font-medium text-gray-900">{badge.name}</h4>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(badge.category)}`}>
                            {getCategoryIcon(badge.category)}
                            <span className="ml-1 capitalize">{badge.category}</span>
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{badge.description}</p>
                      <p className="text-xs text-gray-500">
                        Earned {new Date(badge.unlockedAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="col-span-full text-center py-12">
                    <Award className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No badges earned yet</p>
                    <p className="text-sm text-gray-400 mt-2">Complete quizzes and achieve goals to earn badges!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Achievements Tab */}
          {activeTab === 'achievements' && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {gameState.achievements.filter(a => a.progress >= 100).length} / {gameState.achievements.length}
                </div>
                <div className="text-gray-600">Achievements Completed</div>
              </div>

              <div className="space-y-4">
                {gameState.achievements.length > 0 ? (
                  gameState.achievements.map((achievement, index) => (
                    <div key={`achievement-${achievement.id}-${index}`} className="p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900">{achievement.name}</h4>
                        <span className="text-sm text-gray-500">{achievement.progress}%</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-3">{achievement.description}</p>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                          style={{ width: `${achievement.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">No achievements available yet</p>
                    <p className="text-sm text-gray-400 mt-2">Complete quizzes to unlock achievements!</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Leaderboard Tab */}
          {activeTab === 'leaderboard' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performers</h3>
                <p className="text-gray-600">See how you rank against other students</p>
              </div>
              
              <div className="text-center py-12">
                <Trophy className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">Leaderboard coming soon!</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Progress;
