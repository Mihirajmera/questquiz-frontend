import React, { useState, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { 
  Upload as UploadIcon, 
  FileText, 
  X, 
  CheckCircle, 
  AlertCircle, 
  HelpCircle,
  File,
  BookOpen,
  Zap
} from 'lucide-react';

const Upload: React.FC = () => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    timeLimit: 30,
    numQuestions: 10,
    classId: '',
    isAdaptive: false,
    adaptiveQuestionCount: 5,
    adaptiveDifficultyLevels: 3,
    adaptiveRetakeThreshold: 70
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [showHelp, setShowHelp] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileValidation, setFileValidation] = useState<{
    isValid: boolean;
    message: string;
    type: 'success' | 'warning' | 'error';
  } | null>(null);
  const [progressInterval, setProgressInterval] = useState<NodeJS.Timeout | undefined>(undefined);
  const [classes, setClasses] = useState<Array<{id: string, name: string}>>([]);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const response = await axios.get('/class/instructor');
      const mappedClasses = response.data.classes.map((cls: any) => ({
        id: cls._id || cls.id,
        name: cls.name
      }));
      setClasses(mappedClasses);
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const validateFile = (file: File) => {
    const maxSize = 10 * 1024 * 1024; // 10MB
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    const allowedExtensions = ['.pdf', '.docx', '.txt'];

    // Check file size
    if (file.size > maxSize) {
      return {
        isValid: false,
        message: `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds the 10MB limit`,
        type: 'error' as const
      };
    }

    // Check file type
    if (!allowedTypes.includes(file.type) && !allowedExtensions.some(ext => file.name.toLowerCase().endsWith(ext))) {
      return {
        isValid: false,
        message: 'Invalid file type. Only PDF, DOCX, and TXT files are supported',
        type: 'error' as const
      };
    }

    // Check if file is empty
    if (file.size === 0) {
      return {
        isValid: false,
        message: 'File is empty. Please select a file with content',
        type: 'error' as const
      };
    }

    // Warning for very small files
    if (file.size < 1024) { // Less than 1KB
      return {
        isValid: true,
        message: 'File seems very small. Make sure it contains sufficient content for quiz generation',
        type: 'warning' as const
      };
    }

    // Warning for large files that might cause timeouts
    if (file.size > 5 * 1024 * 1024) { // More than 5MB
      return {
        isValid: true,
        message: 'Large file detected. This may cause AI processing timeouts. Consider using a smaller file (under 2MB) or breaking it into sections.',
        type: 'warning' as const
      };
    }

    // Warning for medium-large files
    if (file.size > 2 * 1024 * 1024) { // More than 2MB
      return {
        isValid: true,
        message: 'File is moderately large. If you experience timeouts, try reducing the number of questions or using a smaller file.',
        type: 'warning' as const
      };
    }

    return {
      isValid: true,
      message: 'File looks good! Ready for upload.',
      type: 'success' as const
    };
  };

  const onDrop = (acceptedFiles: File[], rejectedFiles: any[]) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0];
      let errorMessage = 'File upload failed';
      
      if (rejection.errors[0]?.code === 'file-too-large') {
        errorMessage = 'File size exceeds 10MB limit';
      } else if (rejection.errors[0]?.code === 'file-invalid-type') {
        errorMessage = 'Invalid file type. Only PDF, DOCX, and TXT files are allowed';
      }
      
      setFileValidation({
        isValid: false,
        message: errorMessage,
        type: 'error'
      });
      return;
    }

    if (acceptedFiles.length > 0) {
      const selectedFile = acceptedFiles[0];
      const validation = validateFile(selectedFile);
      
      setFile(selectedFile);
      setFileValidation(validation);
      setUploadError(null);
      
      if (!formData.title) {
        setFormData(prev => ({
          ...prev,
          title: selectedFile.name.split('.')[0]
        }));
      }
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024 // 10MB
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : 
              type === 'number' ? parseInt(value) || 0 : value
    });
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};

    // Title validation
    if (!formData.title.trim()) {
      newErrors.title = 'Quiz title is required';
    } else if (formData.title.trim().length < 3) {
      newErrors.title = 'Title must be at least 3 characters long';
    }

    // Time limit validation
    const timeLimit = parseInt(formData.timeLimit.toString());
    if (timeLimit < 5 || timeLimit > 120) {
      newErrors.timeLimit = 'Time limit must be between 5 and 120 minutes';
    }

    // Number of questions validation
    const numQuestions = parseInt(formData.numQuestions.toString());
    if (numQuestions < 5 || numQuestions > 50) {
      newErrors.numQuestions = 'Number of questions must be between 5 and 50';
    }

    // File validation
    if (!file) {
      newErrors.file = 'Please select a file to upload';
    } else if (fileValidation && !fileValidation.isValid) {
      newErrors.file = fileValidation.message;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors before submitting');
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setUploadError(null);
    setErrors({});


    try {
      // Pre-upload validation
      if (!file) {
        throw new Error('No file selected');
      }
      
      if (!user || user.role !== 'instructor') {
        throw new Error('Only instructors can upload lectures');
      }
      
      if (!formData.title.trim()) {
        throw new Error('Quiz title is required');
      }
      
      if (formData.timeLimit < 5 || formData.timeLimit > 120) {
        throw new Error('Time limit must be between 5 and 120 minutes');
      }
      
      if (formData.numQuestions < 5 || formData.numQuestions > 50) {
        throw new Error('Number of questions must be between 5 and 50');
      }
      
      // Debug: Log form data before sending
      console.log('=== UPLOAD DEBUG ===');
      console.log('File:', file);
      console.log('File name:', file?.name);
      console.log('File size:', file?.size);
      console.log('File type:', file?.type);
      console.log('Form data:', formData);
      console.log('User role:', user?.role);
      console.log('User ID:', user?.id);
      console.log('Auth token exists:', !!localStorage.getItem('token'));
      console.log('Auth token length:', localStorage.getItem('token')?.length || 0);
      console.log('Base URL:', axios.defaults.baseURL);
      
      const formDataToSend = new FormData();
      formDataToSend.append('file', file!);
      formDataToSend.append('title', formData.title.trim());
      formDataToSend.append('description', formData.description.trim());
      formDataToSend.append('timeLimit', formData.timeLimit.toString());
      formDataToSend.append('numQuestions', formData.numQuestions.toString());
      
      // Add adaptive test settings
      formDataToSend.append('isAdaptive', formData.isAdaptive.toString());
      if (formData.isAdaptive) {
        formDataToSend.append('adaptiveQuestionCount', formData.adaptiveQuestionCount.toString());
        // Convert difficulty levels to string format expected by backend
        const difficultyLevels = ['easy', 'medium', 'hard', 'expert', 'master'];
        const selectedLevels = difficultyLevels.slice(0, formData.adaptiveDifficultyLevels);
        formDataToSend.append('adaptiveDifficultyLevels', selectedLevels.join(','));
        formDataToSend.append('adaptiveRetakeThreshold', formData.adaptiveRetakeThreshold.toString());
      }
      
      // Add classId if selected
      if (formData.classId) {
        formDataToSend.append('classId', formData.classId);
      }
      
      // Debug: Log FormData contents
      console.log('FormData contents:');
      const formDataEntries = Array.from(formDataToSend.entries());
      formDataEntries.forEach(([key, value]) => {
        console.log(`${key}:`, value);
      });

      // Simulate progress with realistic stages
      const interval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 95) {
            clearInterval(interval);
            setProgressInterval(undefined);
            return prev;
          }
          return prev + Math.random() * 15; // Random increment for more realistic progress
        });
      }, 300);
      setProgressInterval(interval);
      
      // Show AI processing message after 30 seconds
      setTimeout(() => {
        if (uploading) {
          toast.loading('AI is processing your file and generating questions. This may take a few minutes...', {
            duration: 10000,
            id: 'ai-processing'
          });
        }
      }, 30000);

      console.log('Sending request to:', '/upload/lecture');
      console.log('Request headers:', {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      });
      
      // Test backend connectivity first
      try {
        console.log('Testing backend connectivity...');
        const healthCheck = await axios.get('/health', { timeout: 5000 });
        console.log('Backend health check:', healthCheck.data);
      } catch (healthError) {
        console.warn('Backend health check failed:', healthError);
        console.log('Proceeding with upload anyway...');
      }
      
      const response = await axios.post('/upload/lecture', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        timeout: 300000, // 5 minute timeout for AI processing
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(Math.min(progress, 95)); // Cap at 95% until complete
        }
      });
      
      console.log('Upload response received:', response.data);

      if (progressInterval) {
        clearInterval(progressInterval);
        setProgressInterval(undefined);
      }

      // Clear AI processing toast
      toast.dismiss('ai-processing');
      
      setUploadProgress(100);

      toast.success('Quiz generated successfully! 🎉', {
        duration: 4000,
        style: {
          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
          color: '#fff',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(16, 185, 129, 0.3)',
        },
      });
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        timeLimit: 30,
        numQuestions: 10,
        classId: '',
        isAdaptive: false,
        adaptiveQuestionCount: 5,
        adaptiveDifficultyLevels: 3,
        adaptiveRetakeThreshold: 70
      });
      setFile(null);
      setFileValidation(null);
      setUploadProgress(0);

      // Redirect to quiz list
      setTimeout(() => {
        window.location.href = '/quizzes';
      }, 2000);

    } catch (error: any) {
      if (progressInterval) {
        clearInterval(progressInterval);
        setProgressInterval(undefined);
      }
      // Enhanced error logging
      console.error('=== UPLOAD ERROR DEBUG ===');
      console.error('Full error object:', error);
      console.error('Error response:', error.response);
      console.error('Error status:', error.response?.status);
      console.error('Error data:', error.response?.data);
      console.error('Error message:', error.message);
      console.error('Error code:', error.code);
      console.error('Request config:', error.config);
      
      let errorMessage = 'Failed to upload lecture';
      let errorDetails = 'Please try again later';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        console.error('Server response status:', status);
        console.error('Server response data:', data);
        
        switch (status) {
          case 400:
            if (data.message?.includes('Class ID is required')) {
              errorMessage = 'Class assignment required';
              errorDetails = 'Please select a class for this quiz or contact support if you need to create a general quiz.';
            } else {
              errorMessage = data.message || 'Invalid file or request';
              errorDetails = 'Please check your file format and try again';
            }
            break;
          case 401:
            errorMessage = 'Authentication required';
            errorDetails = 'Please log in again';
            break;
          case 403:
            errorMessage = 'Access denied';
            errorDetails = 'Only instructors can upload lectures';
            break;
          case 413:
            errorMessage = 'File too large';
            errorDetails = 'Please reduce file size to under 10MB';
            break;
          case 500:
            console.error('500 Error Details:', {
              message: data.message,
              error: data.error,
              stack: data.stack,
              details: data.details
            });
            
            if (data.message?.includes('extract topics') || data.error?.includes('Topic extraction timeout')) {
              errorMessage = 'Content too complex for processing';
              errorDetails = `The file content is too complex or large for our AI to analyze quickly. File size: ${file ? (file.size / 1024 / 1024).toFixed(2) + 'MB' : 'Unknown'}. Try using a simpler, shorter document (under 2MB) or break it into smaller sections.`;
            } else if (data.message?.includes('Gemini') || data.message?.includes('API') || data.message?.includes('AI service') || data.message?.includes('timeout') || data.error?.includes('timeout')) {
              errorMessage = 'AI service temporarily unavailable';
              errorDetails = 'Our AI service is experiencing issues or taking too long to process. Try reducing the number of questions (5-8) or using a smaller file, then try again.';
            } else if (data.message?.includes('file') || data.message?.includes('upload')) {
              errorMessage = 'File processing error';
              errorDetails = data.message || 'There was an issue processing your file. Please try a different file format.';
            } else if (data.message?.includes('database') || data.message?.includes('save')) {
              errorMessage = 'Database error';
              errorDetails = 'Unable to save the quiz. Please try again.';
            } else if (data.message?.includes('class') || data.message?.includes('Class')) {
              errorMessage = 'Class assignment error';
              errorDetails = 'There was an issue assigning the quiz to the class. Please try again.';
            } else {
              errorMessage = 'Server error';
              errorDetails = data.message || 'Something went wrong on our end. Please try again';
              
              // Try alternative upload approach
              console.log('Attempting alternative upload approach...');
              try {
                const altFormData = new FormData();
                altFormData.append('file', file!);
                altFormData.append('title', formData.title.trim());
                altFormData.append('description', formData.description.trim());
                altFormData.append('timeLimit', formData.timeLimit.toString());
                altFormData.append('numQuestions', formData.numQuestions.toString());
                altFormData.append('isAdaptive', formData.isAdaptive.toString());
                if (formData.isAdaptive) {
                  const difficultyLevels = ['easy', 'medium', 'hard', 'expert', 'master'];
                  const selectedLevels = difficultyLevels.slice(0, formData.adaptiveDifficultyLevels);
                  altFormData.append('adaptiveDifficultyLevels', selectedLevels.join(','));
                  altFormData.append('adaptiveQuestionCount', formData.adaptiveQuestionCount.toString());
                  altFormData.append('adaptiveRetakeThreshold', formData.adaptiveRetakeThreshold.toString());
                }
                altFormData.append('classId', formData.classId || '');
                
                console.log('Trying alternative endpoint: /upload/lecture');
                const altResponse = await axios.post('/upload/lecture', altFormData, {
                  headers: {
                    'Content-Type': 'multipart/form-data',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                  },
                  timeout: 300000 // 5 minute timeout for AI processing
                });
                
                console.log('Alternative upload successful:', altResponse.data);
                setUploadProgress(100);
                toast.success('Quiz uploaded successfully!');
                setTimeout(() => {
                  window.location.href = '/quizzes';
                }, 2000);
                return;
              } catch (altError) {
                console.error('Alternative upload also failed:', altError);
              }
              
              // Offer fallback for development/testing
              if (process.env.NODE_ENV === 'development') {
                console.log('Development mode: Offering local storage fallback');
                const shouldUseFallback = window.confirm(
                  'Server error detected. Would you like to simulate a successful upload for testing purposes?'
                );
                
                if (shouldUseFallback) {
                  // Simulate successful upload
                  setUploadProgress(100);
                  toast.success('Quiz uploaded successfully (Simulated)');
                  setTimeout(() => {
                    window.location.href = '/quizzes';
                  }, 2000);
                  return;
                }
              }
              
              // Offer manual quiz creation as fallback for AI timeouts
              if (data.message?.includes('AI service') || data.message?.includes('generate questions') || data.message?.includes('extract topics') || data.error?.includes('timeout')) {
                const shouldCreateManual = window.confirm(
                  'AI service is experiencing delays. Would you like to create a manual quiz instead? You can add questions yourself.'
                );
                
                if (shouldCreateManual) {
                  // Redirect to a manual quiz creation page or show a form
                  toast('Redirecting to manual quiz creation...', {
                    icon: 'ℹ️',
                    duration: 2000
                  });
                  setTimeout(() => {
                    // You could redirect to a manual quiz creation page here
                    // For now, just show a message
                    alert('Manual quiz creation feature coming soon! For now, please try again with a smaller file or fewer questions.');
                  }, 1000);
                  return;
                }
              }
              
              // Offer to try with reduced settings for topic extraction timeouts
              if (data.message?.includes('extract topics') || data.error?.includes('Topic extraction timeout')) {
                const shouldRetryReduced = window.confirm(
                  'Content is too complex for AI processing. Would you like to try again with reduced settings (fewer questions, simpler processing)?'
                );
                
                if (shouldRetryReduced) {
                  // Reduce the number of questions and try again
                  const reducedQuestions = Math.min(5, formData.numQuestions);
                  setFormData(prev => ({
                    ...prev,
                    numQuestions: reducedQuestions
                  }));
                  
                  toast(`Reduced questions to ${reducedQuestions}. Please try uploading again.`, {
                    icon: '🔄',
                    duration: 3000
                  });
                  return;
                }
              }
            }
            break;
          default:
            errorMessage = data.message || 'Upload failed';
            errorDetails = 'Please check your connection and try again';
        }
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Processing timeout';
        errorDetails = 'The AI processing is taking longer than expected. This can happen with large files or complex content. Please try again with a smaller file or simpler content.';
        
        // Offer to retry with longer timeout
        if (process.env.NODE_ENV === 'development') {
          const shouldRetry = window.confirm(
            'Processing timed out. Would you like to retry with a longer timeout (10 minutes)?'
          );
          
          if (shouldRetry) {
            console.log('Retrying with extended timeout...');
            // Retry with 10 minute timeout
            try {
              // Recreate FormData for retry
              const retryFormData = new FormData();
              retryFormData.append('file', file!);
              retryFormData.append('title', formData.title.trim());
              retryFormData.append('description', formData.description.trim());
              retryFormData.append('timeLimit', formData.timeLimit.toString());
              retryFormData.append('numQuestions', formData.numQuestions.toString());
              retryFormData.append('isAdaptive', formData.isAdaptive.toString());
              if (formData.isAdaptive) {
                retryFormData.append('adaptiveQuestionCount', formData.adaptiveQuestionCount.toString());
                const difficultyLevels = ['easy', 'medium', 'hard', 'expert', 'master'];
                const selectedLevels = difficultyLevels.slice(0, formData.adaptiveDifficultyLevels);
                retryFormData.append('adaptiveDifficultyLevels', selectedLevels.join(','));
                retryFormData.append('adaptiveRetakeThreshold', formData.adaptiveRetakeThreshold.toString());
              }
              retryFormData.append('classId', formData.classId || '');
              
              const retryResponse = await axios.post('/upload/lecture', retryFormData, {
                headers: {
                  'Content-Type': 'multipart/form-data',
                  'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                timeout: 600000, // 10 minute timeout
                onUploadProgress: (progressEvent) => {
                  const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
                  setUploadProgress(Math.min(progress, 95));
                }
              });
              
              console.log('Retry upload successful:', retryResponse.data);
              setUploadProgress(100);
              toast.success('Quiz uploaded successfully!');
              setTimeout(() => {
                window.location.href = '/quizzes';
              }, 2000);
              return;
            } catch (retryError) {
              console.error('Retry also failed:', retryError);
            }
          }
        }
      } else if (error.message.includes('Network Error')) {
        errorMessage = 'Network error';
        errorDetails = 'Please check your internet connection';
      }
      
      setUploadError(errorMessage);
      
      toast.error(`${errorMessage}: ${errorDetails}`, {
        duration: 6000,
        style: {
          background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
          color: '#fff',
          borderRadius: '12px',
          boxShadow: '0 10px 25px rgba(239, 68, 68, 0.3)',
        },
      });
    } finally {
      setUploading(false);
    }
  };

  const removeFile = () => {
    setFile(null);
    setFileValidation(null);
    setUploadError(null);
  };

  const HelpModal = () => (
    <AnimatePresence>
      {showHelp && (
        <motion.div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-900">File Upload Guide</h3>
              <button
                onClick={() => setShowHelp(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Supported File Types */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <File className="w-5 h-5 mr-2 text-blue-600" />
                  Supported File Types
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="font-medium text-blue-900">PDF Files</div>
                    <div className="text-sm text-blue-700">.pdf format</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="font-medium text-green-900">Word Documents</div>
                    <div className="text-sm text-green-700">.docx format</div>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="font-medium text-purple-900">Text Files</div>
                    <div className="text-sm text-purple-700">.txt format</div>
                  </div>
                </div>
              </div>

              {/* File Requirements */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <AlertCircle className="w-5 h-5 mr-2 text-orange-600" />
                  File Requirements
                </h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Maximum file size: <strong>10MB</strong></span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>File must contain readable text content</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Minimum content length: 100 words recommended</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Recommended size: under 2MB for optimal AI processing</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-orange-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>File should not be password protected</span>
                  </li>
                </ul>
              </div>

              {/* Best Practices */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <BookOpen className="w-5 h-5 mr-2 text-green-600" />
                  Best Practices
                </h4>
                <ul className="space-y-2 text-gray-700">
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-green-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Use clear, well-structured content</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-green-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Include headings and subheadings for better organization</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-green-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Ensure text is readable and not scanned images</span>
                  </li>
                  <li className="flex items-start">
                    <span className="w-2 h-2 bg-green-400 rounded-full mt-2 mr-3 flex-shrink-0"></span>
                    <span>Remove any personal or sensitive information</span>
                  </li>
                </ul>
              </div>

              {/* Processing Information */}
              <div>
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                  <Zap className="w-5 h-5 mr-2 text-purple-600" />
                  How It Works
                </h4>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <ol className="space-y-2 text-gray-700">
                    <li className="flex items-start">
                      <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full mr-3 mt-0.5">1</span>
                      <span>We extract text from your uploaded file</span>
                    </li>
                    <li className="flex items-start">
                      <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full mr-3 mt-0.5">2</span>
                      <span>AI analyzes the content and identifies key topics</span>
                    </li>
                    <li className="flex items-start">
                      <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full mr-3 mt-0.5">3</span>
                      <span>Questions are generated based on the content</span>
                    </li>
                    <li className="flex items-start">
                      <span className="bg-purple-100 text-purple-800 text-xs font-medium px-2 py-1 rounded-full mr-3 mt-0.5">4</span>
                      <span>Your quiz is ready to use!</span>
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex justify-between items-start">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Upload Lecture</h1>
        <p className="text-gray-600 mt-2">
          Upload your lecture materials and let AI generate engaging quiz questions
        </p>
        </div>
        <motion.button
          onClick={() => setShowHelp(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <HelpCircle className="w-4 h-4" />
          <span>Help</span>
        </motion.button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* File Upload Section */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <UploadIcon className="w-5 h-5 mr-2 text-blue-600" />
            Upload File
          </h2>
          
          {!file ? (
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-300 ${
                isDragActive
                  ? 'border-blue-500 bg-blue-50 scale-105'
                  : errors.file
                  ? 'border-red-300 bg-red-50'
                  : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
              }`}
            >
              <input {...getInputProps()} />
              <motion.div
                animate={isDragActive ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
                transition={{ duration: 0.2 }}
              >
                <UploadIcon className={`w-12 h-12 mx-auto mb-4 ${
                  isDragActive ? 'text-blue-500' : errors.file ? 'text-red-400' : 'text-gray-400'
                }`} />
              </motion.div>
              <p className={`text-lg font-medium mb-2 ${
                isDragActive ? 'text-blue-700' : errors.file ? 'text-red-600' : 'text-gray-900'
              }`}>
                {isDragActive ? 'Drop the file here' : 'Drag & drop your file here'}
              </p>
              <p className="text-gray-500 mb-4">
                or click to select a file
              </p>
              <div className="flex items-center justify-center space-x-6 text-sm text-gray-400">
                <div className="flex items-center">
                  <File className="w-4 h-4 mr-1" />
                  <span>PDF</span>
                </div>
                <div className="flex items-center">
                  <FileText className="w-4 h-4 mr-1" />
                  <span>DOCX</span>
                </div>
                <div className="flex items-center">
                  <File className="w-4 h-4 mr-1" />
                  <span>TXT</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Maximum file size: 10MB • Recommended: under 2MB for best performance
              </p>
            </div>
          ) : (
            <motion.div
              className="space-y-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className={`flex items-center justify-between p-4 rounded-lg border ${
                fileValidation?.type === 'error' 
                  ? 'bg-red-50 border-red-200' 
                  : fileValidation?.type === 'warning'
                  ? 'bg-yellow-50 border-yellow-200'
                  : 'bg-green-50 border-green-200'
              }`}>
              <div className="flex items-center space-x-3">
                  <FileText className={`w-8 h-8 ${
                    fileValidation?.type === 'error' 
                      ? 'text-red-600' 
                      : fileValidation?.type === 'warning'
                      ? 'text-yellow-600'
                      : 'text-green-600'
                  }`} />
                <div>
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={removeFile}
                className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

              {/* File Validation Message */}
              {fileValidation && (
                <motion.div
                  className={`p-3 rounded-lg flex items-start space-x-2 ${
                    fileValidation.type === 'error'
                      ? 'bg-red-50 border border-red-200'
                      : fileValidation.type === 'warning'
                      ? 'bg-yellow-50 border border-yellow-200'
                      : 'bg-green-50 border border-green-200'
                  }`}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  {fileValidation.type === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                  ) : fileValidation.type === 'warning' ? (
                    <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5 flex-shrink-0" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                  )}
                  <p className={`text-sm ${
                    fileValidation.type === 'error'
                      ? 'text-red-700'
                      : fileValidation.type === 'warning'
                      ? 'text-yellow-700'
                      : 'text-green-700'
                  }`}>
                    {fileValidation.message}
                  </p>
                </motion.div>
              )}

              {/* Upload Error Display */}
              {uploadError && (
                <motion.div
                  className="p-3 bg-red-50 border border-red-200 rounded-lg"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="flex items-start space-x-2">
                    <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-red-700">Upload Failed</p>
                      <p className="text-sm text-red-600">{uploadError}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Form Field Error */}
          {errors.file && (
            <motion.p
              className="mt-2 text-sm text-red-600 flex items-center"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              {errors.file}
            </motion.p>
          )}
        </div>

        {/* Quiz Settings */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quiz Settings</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Quiz Title
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors ${
                  errors.title 
                    ? 'border-red-300 focus:ring-red-500 bg-red-50' 
                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                }`}
                placeholder="Enter quiz title"
                required
              />
              {errors.title && (
                <motion.p
                  className="mt-1 text-sm text-red-600 flex items-center"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                  {errors.title}
                </motion.p>
              )}
            </div>

            <div>
              <label htmlFor="timeLimit" className="block text-sm font-medium text-gray-700 mb-2">
                Time Limit (minutes)
              </label>
              <input
                type="number"
                id="timeLimit"
                name="timeLimit"
                value={formData.timeLimit}
                onChange={handleChange}
                min="5"
                max="120"
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors ${
                  errors.timeLimit 
                    ? 'border-red-300 focus:ring-red-500 bg-red-50' 
                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                }`}
              />
              {errors.timeLimit && (
                <motion.p
                  className="mt-1 text-sm text-red-600 flex items-center"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                  {errors.timeLimit}
                </motion.p>
              )}
            </div>

            <div>
              <label htmlFor="numQuestions" className="block text-sm font-medium text-gray-700 mb-2">
                Number of Questions
              </label>
              <input
                type="number"
                id="numQuestions"
                name="numQuestions"
                value={formData.numQuestions}
                onChange={handleChange}
                min="5"
                max="50"
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 transition-colors ${
                  errors.numQuestions 
                    ? 'border-red-300 focus:ring-red-500 bg-red-50' 
                    : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'
                }`}
              />
              <p className="mt-1 text-xs text-gray-500">
                Use fewer questions (5-8) if experiencing AI processing timeouts.
              </p>
              {errors.numQuestions && (
                <motion.p
                  className="mt-1 text-sm text-red-600 flex items-center"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                  {errors.numQuestions}
                </motion.p>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description (Optional)
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter quiz description"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="classId" className="block text-sm font-medium text-gray-700 mb-2">
                Assign to Class (Optional)
              </label>
              <select
                id="classId"
                name="classId"
                value={formData.classId}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">No class assignment</option>
                {classes.map(cls => (
                  <option key={cls.id} value={cls.id}>{cls.name}</option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                Select a class to assign this quiz to. Students in that class will be able to see and take this quiz.
              </p>
            </div>

            {/* Adaptive Test Settings */}
            <div className="md:col-span-2">
              <div className="border border-gray-200 rounded-lg p-4 bg-gradient-to-r from-purple-50 to-blue-50">
                <div className="flex items-center mb-4">
                  <Zap className="w-5 h-5 text-purple-600 mr-2" />
                  <h3 className="text-lg font-semibold text-gray-900">Adaptive Test Settings</h3>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="isAdaptive"
                      name="isAdaptive"
                      checked={formData.isAdaptive}
                      onChange={handleChange}
                      className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                    />
                    <label htmlFor="isAdaptive" className="ml-2 block text-sm font-medium text-gray-700">
                      Enable Adaptive Testing
                    </label>
                  </div>
                  <p className="text-sm text-gray-600 ml-6">
                    Adaptive tests adjust difficulty based on student performance and provide personalized learning paths.
                  </p>

                  {formData.isAdaptive && (
                    <div className="ml-6 space-y-4 border-l-2 border-purple-200 pl-4">
                      <div>
                        <label htmlFor="adaptiveQuestionCount" className="block text-sm font-medium text-gray-700 mb-1">
                          Adaptive Question Count
                        </label>
                        <input
                          type="number"
                          id="adaptiveQuestionCount"
                          name="adaptiveQuestionCount"
                          value={formData.adaptiveQuestionCount}
                          onChange={handleChange}
                          min="3"
                          max="20"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Number of questions in the adaptive test (3-20). Use fewer questions (5-8) if experiencing timeouts.
                        </p>
                      </div>

                      <div>
                        <label htmlFor="adaptiveDifficultyLevels" className="block text-sm font-medium text-gray-700 mb-1">
                          Difficulty Levels
                        </label>
                        <input
                          type="number"
                          id="adaptiveDifficultyLevels"
                          name="adaptiveDifficultyLevels"
                          value={formData.adaptiveDifficultyLevels}
                          onChange={handleChange}
                          min="2"
                          max="5"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Number of difficulty levels (2-5)
                        </p>
                      </div>

                      <div>
                        <label htmlFor="adaptiveRetakeThreshold" className="block text-sm font-medium text-gray-700 mb-1">
                          Retake Threshold (%)
                        </label>
                        <input
                          type="number"
                          id="adaptiveRetakeThreshold"
                          name="adaptiveRetakeThreshold"
                          value={formData.adaptiveRetakeThreshold}
                          onChange={handleChange}
                          min="50"
                          max="95"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                        />
                        <p className="mt-1 text-xs text-gray-500">
                          Minimum score required to pass (50-95%)
                        </p>
                      </div>

                      <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                        <h4 className="text-sm font-medium text-blue-800 mb-2">Adaptive Test Features:</h4>
                        <ul className="text-xs text-blue-700 space-y-1">
                          <li>• Questions adjust based on student performance</li>
                          <li>• Multiple difficulty levels for personalized learning</li>
                          <li>• Automatic retake suggestions for improvement</li>
                          <li>• Real-time difficulty adjustment</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Upload Progress */}
        {uploading && (
          <div className="bg-white rounded-xl shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Generating Quiz</h3>
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
                <span className="text-sm text-gray-600">Processing lecture content...</span>
              </div>
              
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              
              <p className="text-sm text-gray-500">
                {uploadProgress < 30 && 'Extracting text from file...'}
                {uploadProgress >= 30 && uploadProgress < 60 && 'Analyzing content and topics...'}
                {uploadProgress >= 60 && uploadProgress < 90 && 'Generating questions...'}
                {uploadProgress >= 90 && 'Finalizing quiz...'}
              </p>
            </div>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <motion.button
            type="submit"
            disabled={!file || uploading || (fileValidation !== null && !fileValidation.isValid)}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            whileHover={{ scale: uploading ? 1 : 1.05 }}
            whileTap={{ scale: uploading ? 1 : 0.95 }}
          >
            {uploading ? (
              <>
                <motion.div
                  className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                />
                <span>Generating Quiz...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Generate Quiz</span>
              </>
            )}
          </motion.button>
        </div>
      </form>

      {/* Help Modal */}
      <HelpModal />
    </div>
  );
};

export default Upload;
