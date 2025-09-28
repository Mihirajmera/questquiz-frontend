import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface SocketContextType {
  socket: Socket | null;
  connected: boolean;
  joinQuiz: (quizId: string) => void;
  leaveQuiz: (quizId: string) => void;
  submitAnswer: (data: { quizId: string; userId: string; questionId: string; isCorrect: boolean }) => void;
  onAnswerSubmitted: (callback: (data: any) => void) => void;
  offAnswerSubmitted: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      console.log('Initializing Socket.io connection to:', process.env.REACT_APP_SOCKET_URL || 'http://localhost:8000');
      const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:8000', {
        auth: {
          userId: user.id,
          role: user.role
        },
        transports: ['websocket', 'polling'], // Fallback to polling if WebSocket fails
        timeout: 20000, // 20 second timeout
        forceNew: true // Force new connection
      });

      newSocket.on('connect', () => {
        setConnected(true);
        console.log('Connected to server via Socket.io');
      });

      newSocket.on('disconnect', (reason) => {
        setConnected(false);
        console.log('Disconnected from server:', reason);
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket.io connection error:', error);
        console.log('Note: If you see "WebSocket connection to ws://localhost:3000/ws failed", this is likely from a browser extension or external script, not our application.');
        setConnected(false);
      });

      setSocket(newSocket);

      return () => {
        newSocket.close();
      };
    }
  }, [user]);

  const joinQuiz = (quizId: string) => {
    if (socket) {
      socket.emit('join-quiz', quizId);
    }
  };

  const leaveQuiz = (quizId: string) => {
    if (socket) {
      socket.emit('leave-quiz', quizId);
    }
  };

  const submitAnswer = (data: { quizId: string; userId: string; questionId: string; isCorrect: boolean }) => {
    if (socket) {
      socket.emit('submit-answer', data);
    }
  };

  const onAnswerSubmitted = (callback: (data: any) => void) => {
    if (socket) {
      socket.on('answer-submitted', callback);
    }
  };

  const offAnswerSubmitted = () => {
    if (socket) {
      socket.off('answer-submitted');
    }
  };

  const value: SocketContextType = {
    socket,
    connected,
    joinQuiz,
    leaveQuiz,
    submitAnswer,
    onAnswerSubmitted,
    offAnswerSubmitted
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
