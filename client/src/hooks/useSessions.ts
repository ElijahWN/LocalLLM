import { useState, useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { ChatSession, ChatMessage } from '../types';

export const useSessions = () => {
  const [sessions, setSessions] = useLocalStorage<ChatSession[]>('ollama-sessions', []);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');

  useEffect(() => {
    if (!currentSessionId && sessions.length > 0) {
      setCurrentSessionId(sessions[0].id);
    } else if (sessions.length === 0) {
      startNewSession();
    }
  }, [sessions, currentSessionId]);

  const startNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Conversation',
      updatedAt: Date.now(),
      messages: []
    };
    setSessions([newSession, ...sessions]);
    setCurrentSessionId(newSession.id);
    return newSession.id;
  };

  const currentSession = sessions.find(s => s.id === currentSessionId) || sessions[0];

  const updateSession = (updater: (s: ChatSession) => ChatSession) => {
    setSessions(prev => prev.map(s => s.id === currentSessionId ? updater(s) : s));
  };

  const deleteSession = (id: string) => {
    const updated = sessions.filter(s => s.id !== id);
    setSessions(updated);
    if (currentSessionId === id && updated.length > 0) {
      setCurrentSessionId(updated[0].id);
    }
  };

  const appendMessage = (message: ChatMessage) => {
    updateSession(s => ({ 
      ...s, 
      messages: [...s.messages, message], 
      title: s.messages.length === 0 && message.content ? message.content.slice(0, 30) + '...' : s.title,
      updatedAt: Date.now() 
    }));
  };

  const truncateAndAppend = (index: number, message: ChatMessage) => {
    updateSession(s => ({
      ...s,
      messages: [...s.messages.slice(0, index), message],
      updatedAt: Date.now()
    }));
  };

  return {
    sessions,
    currentSession,
    currentSessionId,
    setCurrentSessionId,
    startNewSession,
    updateSession,
    deleteSession,
    appendMessage,
    truncateAndAppend
  };
};
