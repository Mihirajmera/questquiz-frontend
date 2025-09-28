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
      const newSocket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: {
          userId: user.id,
          role: user.role
        }
      });

      newSocket.on('connect', () => {
        setConnected(true);
        console.log('Connected to server');
      });

      newSocket.on('disconnect', () => {
        setConnected(false);
        console.log('Disconnected from server');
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
