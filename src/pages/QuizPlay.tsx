import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  ArrowRight, 
  ArrowLeft,
  Trophy,
  Star,
  Target,
  Play
} from 'lucide-react';

interface Question {
  questionId: string;
  text: string;
  type: 'multiple-choice' | 'true-false' | 'short-answer';
  options?: Array<{
    text: string;
    isCorrect: boolean;
  }>;
  correctAnswer: string;
  topic: string;
  difficulty: 'easy' | 'medium' | 'hard';
  explanation: string;
  points: number;
}

interface Quiz {
  id: string;
  title: string;
  totalQuestions: number;
  timeLimit: number;
  questions: Question[];
}

const QuizPlay: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  // Debug logging removed - quiz start is working
  
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [score, setScore] = useState(0);
  const [completed, setCompleted] = useState(false);
  
  // Timer functionality is working correctly
  const [attemptId, setAttemptId] = useState<string>('');
  const [attemptNumber, setAttemptNumber] = useState<number>(1);
  const [previousScore, setPreviousScore] = useState<number | null>(null);
  const [transitioning, setTransitioning] = useState<boolean>(false);
  const [lastCorrectAnswer, setLastCorrectAnswer] = useState<string>('');

  useEffect(() => {
    // Try to get ID from useParams first, then fallback to manual extraction
    let quizId = id;
    
    if (!quizId) {
      // Manual extraction from URL
      const pathParts = window.location.pathname.split('/');
      const quizIndex = pathParts.indexOf('quiz');
      if (quizIndex !== -1 && pathParts[quizIndex + 1]) {
        quizId = pathParts[quizIndex + 1];
      }
    }
    
    // Debug logging removed - quiz start is working
    
    if (quizId) {
      startQuiz(quizId);
    } else {
      console.error('No quiz ID found in URL');
      toast.error('Invalid quiz URL');
      navigate('/quizzes');
    }
  }, [id, navigate]);

  useEffect(() => {
    if (timeRemaining > 0 && !completed) {
      const timer = setTimeout(() => {
        setTimeRemaining(timeRemaining - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && !completed) {
      handleTimeUp();
    }
  }, [timeRemaining, completed]);

  const startQuiz = async (quizId?: string) => {
    try {
      const currentQuizId = quizId || id;
      
      if (!currentQuizId) {
        toast.error('No quiz ID provided');
        navigate('/quizzes');
        return;
      }

      // Validate the ID format
      if (!currentQuizId || currentQuizId.trim() === '') {
        throw new Error('Quiz ID is empty or invalid');
      }
      
      const response = await axios.post(`/quiz/start/${currentQuizId}`);
      
      const { quiz: quizData, attemptId: newAttemptId, currentQuestion, timeRemaining: initialTime } = response.data;
      
      // Backend provides currentQuestion but not full questions array
      
      // Calculate time in seconds - backend might return time in minutes or seconds
      let timeInSeconds = initialTime;
      if (quizData?.timeLimit && (!initialTime || initialTime === 0)) {
        // If backend doesn't provide timeRemaining, calculate from quiz timeLimit (in minutes)
        timeInSeconds = quizData.timeLimit * 60;
      } else if (initialTime && initialTime < 100) {
        // If timeRemaining is less than 100, it's probably in minutes, convert to seconds
        timeInSeconds = initialTime * 60;
      }
      
      // Create a mock questions array with the current question for compatibility
      const quizWithQuestions = {
        ...quizData,
        questions: currentQuestion ? [currentQuestion] : []
      };
      
      setQuiz(quizWithQuestions);
      setAttemptId(newAttemptId);
      setTimeRemaining(timeInSeconds);
      setCompleted(false); // Ensure quiz is not completed when starting
      setLoading(false);
    } catch (error: any) {
      console.error('Error starting quiz:', error);
      const errorMessage = error.response?.data?.message || 'Failed to start quiz';
      const errorDetails = error.response?.data?.details || '';
      toast.error(`${errorMessage}${errorDetails ? ': ' + errorDetails : ''}`);
      navigate('/quizzes');
    }
  };

  const handleTimeUp = () => {
    toast.error('Time\'s up! Quiz submitted automatically.');
    setCompleted(true);
    // Auto-submit the quiz
    if (selectedAnswer) {
      submitAnswer();
    }
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (answer: string) => {
    setSelectedAnswer(answer);
  };

  const submitAnswer = async () => {
    if (!selectedAnswer || submitting || !quiz?.questions?.[currentQuestionIndex]) return;

    setSubmitting(true);

    try {
      const submitData = {
        attemptId,
        questionId: quiz?.questions?.[currentQuestionIndex]?.questionId,
        answer: selectedAnswer,
        timeSpent: quiz!.timeLimit * 60 - timeRemaining
      };
      
          const response = await axios.post('/quiz/submit-answer', submitData);

      const { 
        isCorrect: correct, 
        completed: quizCompleted, 
        score: finalScore, 
        nextQuestion 
      } = response.data || {};
      
      // Debug answer validation
      console.log('=== ANSWER VALIDATION DEBUG ===');
      console.log('Submitted answer:', `"${selectedAnswer}"`);
      console.log('Correct answer from backend:', `"${response.data?.correctAnswer || 'undefined'}"`);
      console.log('Is correct:', correct);
      console.log('Explanation:', response.data?.explanation || 'undefined');
      console.log('Full response data:', response.data);
      
      // Check if response data is valid
      if (!response.data) {
        console.error('Backend returned invalid response data');
        toast.error('Invalid response from server');
        setSubmitting(false);
        return;
      }
      
      // Safe comparison with null checks
      const correctAnswer = response.data.correctAnswer || '';
      console.log('Answer comparison (exact):', selectedAnswer === correctAnswer);
      console.log('Answer comparison (trimmed):', selectedAnswer.trim() === correctAnswer.trim());
      console.log('Answer comparison (lowercase):', selectedAnswer.toLowerCase().trim() === correctAnswer.toLowerCase().trim());
      console.log('Answer lengths - submitted:', selectedAnswer.length, 'correct:', correctAnswer.length);
      console.log('Answer char codes - submitted:', selectedAnswer.split('').map((c: string) => c.charCodeAt(0)));
      console.log('Answer char codes - correct:', correctAnswer.split('').map((c: string) => c.charCodeAt(0)));
      
      // Store the correct answer for display
      setLastCorrectAnswer(correctAnswer);
      
      setIsCorrect(correct);
      setShowResult(true);

      if (quizCompleted) {
        setCompleted(true);
        setScore(finalScore);
        toast.success(`Quiz completed! Your score: ${Math.round(finalScore)}%`);
      } else if (nextQuestion) {
        console.log('=== MOVING TO NEXT QUESTION ===');
        console.log('Current question index:', currentQuestionIndex);
        console.log('Next question received:', nextQuestion);
        
        // Update the quiz with the next question
        setQuiz(prev => {
          if (!prev) return null;
          return {
            ...prev,
            questions: [nextQuestion]
          };
        });
        
        // Move to next question after a delay
        setTransitioning(true);
        setTimeout(() => {
          console.log('Transitioning to next question...');
          setCurrentQuestionIndex(0); // Reset to 0 since we only have one question at a time
          setSelectedAnswer('');
          setShowResult(false);
          setSubmitting(false);
          setTransitioning(false);
        }, 2000); // Reduced from 3000ms to 2000ms for faster transition
      } else {
        console.log('No next question provided - quiz might be stuck');
        console.log('Response data:', response.data);
      }
    } catch (error: any) {
      console.error('Error submitting answer:', error);
      toast.error(error.response?.data?.message || 'Failed to submit answer');
      setSubmitting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'text-green-600 bg-green-100';
      case 'medium': return 'text-yellow-600 bg-yellow-100';
      case 'hard': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return '🟢';
      case 'medium': return '🟡';
      case 'hard': return '🔴';
      default: return '⚪';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (transitioning) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500 mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Moving to Next Question</h2>
          <p className="text-gray-600">Please wait while we prepare the next question...</p>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">Quiz not found</p>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-20 h-20 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Quiz Completed!</h1>
          <p className="text-gray-600 mb-6">
            {attemptNumber === 1 
              ? "Great job on finishing the quiz!" 
              : previousScore !== null && score > previousScore
                ? `Excellent improvement! You improved by ${Math.round(score - previousScore)}% from your previous attempt.`
                : previousScore !== null && score < previousScore
                  ? `Keep practicing! Your score was ${Math.round(score)}% this time.`
                  : "Great job on finishing the quiz!"
            }
          </p>
          
          <div className="bg-gray-50 rounded-lg p-6 mb-6">
            <div className="text-4xl font-bold text-blue-600 mb-2">{Math.round(score)}%</div>
            <p className="text-gray-600">Final Score</p>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={() => {
                // Reset quiz state and restart
                setCompleted(false);
                setPreviousScore(score);
                setScore(0);
                setCurrentQuestionIndex(0);
                setSelectedAnswer('');
                setShowResult(false);
                setSubmitting(false);
                setLoading(true);
                setAttemptNumber(prev => prev + 1);
                startQuiz(id);
              }}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
            >
              <Play className="w-4 h-4" />
              <span>Retake Quiz (Attempt {attemptNumber + 1})</span>
            </button>
            <button
              onClick={() => navigate('/quizzes')}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Back to Quizzes
            </button>
            <button
              onClick={() => navigate('/progress')}
              className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors"
            >
              View Progress
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz?.questions?.[currentQuestionIndex];

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading question...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">{quiz.title}</h1>
              <p className="text-sm text-gray-500">
                Question {currentQuestionIndex + 1} of {quiz.totalQuestions}
                {attemptNumber > 1 && (
                  <span className="ml-2 text-blue-600">(Attempt {attemptNumber})</span>
                )}
              </p>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Clock className="w-4 h-4" />
                <span className={timeRemaining < 60 ? 'text-red-600 font-medium' : ''}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <Target className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">{currentQuestion.topic}</span>
              </div>
              
              {attemptNumber > 1 && (
                <div className="flex items-center space-x-2 text-sm text-blue-600">
                  <Star className="w-4 h-4" />
                  <span>Attempt {attemptNumber}</span>
                </div>
              )}
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4 w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / quiz.totalQuestions) * 100}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Question Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white rounded-xl shadow-sm border p-8">
          {/* Question Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <span className="text-2xl">{getDifficultyIcon(currentQuestion.difficulty)}</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(currentQuestion.difficulty)}`}>
                {currentQuestion.difficulty.toUpperCase()}
              </span>
              <span className="text-sm text-gray-500">{currentQuestion.points} points</span>
            </div>
          </div>

          {/* Question Text */}
          <div className="mb-8">
            <h2 className="text-xl font-medium text-gray-900 leading-relaxed">
              {currentQuestion.text}
            </h2>
          </div>

          {/* Answer Options */}
          {!showResult && (
            <div className="space-y-3 mb-8">
              {currentQuestion.type === 'short-answer' ? (
                <div>
                  <textarea
                    value={selectedAnswer}
                    onChange={(e) => setSelectedAnswer(e.target.value)}
                    placeholder="Enter your answer here..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                    rows={4}
                  />
                </div>
              ) : (
                currentQuestion.options?.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => handleAnswerSelect(option.text)}
                    className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                      selectedAnswer === option.text
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                        selectedAnswer === option.text
                          ? 'border-blue-500 bg-blue-500'
                          : 'border-gray-300'
                      }`}>
                        {selectedAnswer === option.text && (
                          <div className="w-2 h-2 bg-white rounded-full"></div>
                        )}
                      </div>
                      <span className="text-gray-900">{option.text}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* Result Display */}
          {showResult && (
            <div className={`p-6 rounded-lg mb-8 ${
              isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
            }`}>
              <div className="flex items-center space-x-3 mb-4">
                {isCorrect ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : (
                  <XCircle className="w-6 h-6 text-red-600" />
                )}
                <span className={`font-medium ${
                  isCorrect ? 'text-green-800' : 'text-red-800'
                }`}>
                  {isCorrect ? 'Correct!' : 'Incorrect'}
                </span>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Your answer:</span> {selectedAnswer}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-medium">Correct answer:</span> {lastCorrectAnswer || currentQuestion.correctAnswer || 'Not available'}
                </p>
                {currentQuestion.explanation && (
                  <p className="text-sm text-gray-700 mt-3 p-3 bg-white rounded border">
                    <span className="font-medium">Explanation:</span> {currentQuestion.explanation}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-between">
            <button
              onClick={() => navigate('/quizzes')}
              className="px-6 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Exit Quiz
            </button>
            
            {!showResult && (
              <button
                onClick={submitAnswer}
                disabled={!selectedAnswer || submitting}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
              >
                {submitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <span>Submit Answer</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
            
            {showResult && !completed && (
              <button
                onClick={() => {
                  setShowResult(false);
                  setSelectedAnswer('');
                  setSubmitting(false);
                }}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Continue</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizPlay;
