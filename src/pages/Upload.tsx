import React, { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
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
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    timeLimit: 30,
    numQuestions: 10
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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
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
      const formDataToSend = new FormData();
      formDataToSend.append('file', file!);
      formDataToSend.append('title', formData.title.trim());
      formDataToSend.append('description', formData.description.trim());
      formDataToSend.append('timeLimit', formData.timeLimit.toString());
      formDataToSend.append('numQuestions', formData.numQuestions.toString());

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

      const response = await axios.post('/upload/lecture', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 60000, // 60 second timeout
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / (progressEvent.total || 1));
          setUploadProgress(Math.min(progress, 95)); // Cap at 95% until complete
        }
      });

      if (progressInterval) {
        clearInterval(progressInterval);
        setProgressInterval(undefined);
      }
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
        numQuestions: 10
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
      console.error('Upload error:', error);
      
      let errorMessage = 'Failed to upload lecture';
      let errorDetails = 'Please try again later';
      
      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;
        
        switch (status) {
          case 400:
            errorMessage = data.message || 'Invalid file or request';
            errorDetails = 'Please check your file format and try again';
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
            if (data.message?.includes('Gemini') || data.message?.includes('API')) {
              errorMessage = 'AI service temporarily unavailable';
              errorDetails = 'Our AI service is experiencing issues. Please try again in a few minutes';
            } else {
              errorMessage = 'Server error';
              errorDetails = 'Something went wrong on our end. Please try again';
            }
            break;
          default:
            errorMessage = data.message || 'Upload failed';
            errorDetails = 'Please check your connection and try again';
        }
      } else if (error.code === 'ECONNABORTED') {
        errorMessage = 'Upload timeout';
        errorDetails = 'The upload took too long. Please try with a smaller file';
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
                Maximum file size: 10MB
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
