import React, { useState, useCallback, useEffect, useRef } from 'react';
import Sidebar from './components/Sidebar';
import ChatBox from './components/ChatBox';
import Dashboard from './components/Dashboard';
import SettingsModal from './components/SettingsModal';
import MedicineInfo from './components/MedicineInfo';
import PrescriptionReader from './components/PrescriptionReader';
import NearbyDoctors from './components/NearbyDoctors';
import { ChatSession, Message, Language, Attachment, AppSettings, MedicalHistory } from './types';
import { streamMessage } from './services/apiService';
import { Heart, Plus } from 'lucide-react';
import Login from './components/Login';
import HealthcareHome, { PatientData } from './components/HealthcareHome';
import SchemeChecker from './components/SchemeChecker';
import { useAuth } from './contexts/AuthContext';
import { fetchUserSessions, saveSession, fetchMedicalHistory } from './services/firestoreService';
import { useTranslation } from './lib/translations';

type ViewMode = 'chat' | 'analysis' | 'dashboard' | 'medicine' | 'prescription' | 'nearby' | 'schemes';

const App: React.FC = () => {
  const { user, userRole } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('chat');
  const [medicalHistory, setMedicalHistory] = useState<MedicalHistory | null>(null);
  const t = useTranslation(language);

  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('heal-ai-settings');
      return saved ? JSON.parse(saved) : {
        responseStyle: 'concise',
        medicalTerms: 'layman',
        fontSize: 'base',
        theme: 'slate',
      };
    } catch {
      return { responseStyle: 'concise', medicalTerms: 'layman', fontSize: 'base', theme: 'slate' };
    }
  });

  useEffect(() => {
    localStorage.setItem('heal-ai-settings', JSON.stringify(settings));
  }, [settings]);

  const initializedRef = useRef(false);
  const languageRef = useRef(language);
  languageRef.current = language;

  const handleNewChat = useCallback(() => {
    if (!user) return;
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Diagnosis',
      messages: [],
      createdAt: new Date(),
      language: languageRef.current,
    };
    setSessions(prev => [newSession, ...prev]);
    setCurrentSessionId(newSession.id);
    setViewMode('chat');
    saveSession(user.uid, newSession);
    return newSession;
  }, [user, userRole]);

  useEffect(() => {
    if (!user) return;
    const loadHistory = async () => {
      setIsLoading(true);
      try {
        const loadedSessions = await fetchUserSessions(user.uid);
        if (loadedSessions.length > 0) {
          setSessions(loadedSessions);
          setCurrentSessionId(loadedSessions[0].id);
          initializedRef.current = true;
        } else {
          if (!initializedRef.current) {
            initializedRef.current = true;
            handleNewChat();
          }
        }
      } catch (err) {
        console.error("Failed to load sessions:", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadHistory();
  }, [user, handleNewChat]);

  useEffect(() => {
    if (!user) return;
    fetchMedicalHistory(user.uid).then(h => { if (h) setMedicalHistory(h); });
  }, [user]);

  const handleClearHistory = useCallback(() => {
    if (!user) return;
    setSessions(prev => {
      const updated = prev.map(s => ({ ...s, hiddenFromSidebar: true }));
      updated.forEach(s => saveSession(user.uid, s));
      return updated;
    });
    setCurrentSessionId(null);
    setIsSettingsOpen(false);
    handleNewChat();
  }, [user, handleNewChat]);

  const handleSelectSession = useCallback((id: string) => {
    setSessions(prev => {
      const session = prev.find(s => s.id === id);
      if (session) setLanguage(session.language);
      return prev;
    });
    setCurrentSessionId(id);
    if (window.innerWidth < 768) setSidebarOpen(false);
  }, []);

  const handleSendMessage = useCallback(async (
    text: string,
    attachments: Attachment[] = [],
    sessionId?: string
  ) => {
    const targetSessionId = sessionId || currentSessionId;
    if (!targetSessionId || !user) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: Date.now(),
      attachments,
    };

    let history: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

    setSessions(prev => {
      const session = prev.find(s => s.id === targetSessionId);
      history = (session?.messages ?? []).map(m => ({
        role: m.role as 'user' | 'model',
        parts: [{ text: m.text }],
      }));
      return prev.map(s => {
        if (s.id !== targetSessionId) return s;
        const isFirst = s.messages.length === 0;
        const updated = {
          ...s,
          title: isFirst
            ? (text.slice(0, 30) || attachments[0]?.name.slice(0, 30) || 'Diagnosis')
            : s.title,
          messages: [...s.messages, userMessage],
        };
        if (user) saveSession(user.uid, updated);
        return updated;
      });
    });

    const modelMessageId = (Date.now() + 1).toString();
    const modelMessage: Message = {
      id: modelMessageId,
      role: 'model',
      text: '',
      timestamp: Date.now(),
    };

    setSessions(prev => prev.map(s =>
      s.id === targetSessionId ? { ...s, messages: [...s.messages, modelMessage] } : s
    ));

    setIsLoading(true);

    try {
      const stream = streamMessage(
        text, history, language, settings, targetSessionId, attachments, medicalHistory, userRole ?? undefined
      );

      for await (const chunk of stream) {
        if (chunk) {
          setSessions(prev => prev.map(s => {
            if (s.id !== targetSessionId) return s;
            return {
              ...s,
              messages: s.messages.map(m =>
                m.id === modelMessageId ? { ...m, text: m.text + chunk } : m
              ),
            };
          }));
        }
      }

      setSessions(prev => {
        const updatedSessions = prev.map(s => {
          if (s.id !== targetSessionId) return s;
          return {
            ...s,
            messages: s.messages.map(m => {
              if (m.id !== modelMessageId) return m;
              const finalAiText = m.text;
              const optionsRegex = /OPTIONS:\s*(\[[^\]]*\])/s;
              const match = finalAiText.match(optionsRegex);
              let cleanText = finalAiText;
              let parsedOpts: string[] | undefined = undefined;
              if (match && match[1]) {
                try {
                  parsedOpts = JSON.parse(match[1]);
                  cleanText = finalAiText.replace(optionsRegex, '').trim();
                } catch (e) {
                  console.error("Failed to parse options", e);
                }
              }
              return { ...m, text: cleanText, options: parsedOpts };
            })
          };
        });
        const finalSession = updatedSessions.find(s => s.id === targetSessionId);
        if (finalSession && user) saveSession(user.uid, finalSession);
        return updatedSessions;
      });
    } catch (err) {
      console.error('Stream error:', err);
      setSessions(prev => {
        const updated = prev.map(s => {
          if (s.id !== targetSessionId) return s;
          return {
            ...s,
            messages: s.messages.map(m =>
              m.id === modelMessageId
                ? { ...m, text: t('backendError') }
                : m
            ),
          };
        });
        const finalSession = updated.find(s => s.id === targetSessionId);
        if (finalSession) saveSession(user.uid, finalSession);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  }, [currentSessionId, language, settings, user, medicalHistory]);

  const handleStartAnalysis = useCallback((data: PatientData) => {
    // 1. Format professional clinical summary
    const summary = `
[CLINICAL INTAKE SUMMARY]
Patient: ${data.name || 'Anonymous'}
Age: ${data.age || 'N/A'}
Gender: ${data.gender || 'N/A'}
Location: ${data.location || 'N/A'}
Severity: ${data.severity.toUpperCase()}

SYMPTOMS:
${data.symptoms.length > 0 ? data.symptoms.join(', ') : 'None selected'}

ADDITIONAL DESCRIPTION:
${data.description || 'No additional description provided.'}

Please analyze this patient data and provide a preliminary diagnostic assessment and recommended next steps.
    `.trim();

    // 2. Start a new chat session if needed, then send
    const newSession = handleNewChat();
    
    // 3. Switch to chat view
    setViewMode('chat');

    // 4. Send the message immediately using the returned session ID
    if (newSession) {
      handleSendMessage(summary, [], newSession.id);
    }
  }, [handleNewChat, handleSendMessage]);

  const currentSession = sessions.find(s => s.id === currentSessionId);

  if (!user) {
    return <Login language={language} />;
  }

  const renderView = () => {
    switch (viewMode) {
      case 'dashboard':
        return (
          <Dashboard
            sessions={sessions}
            language={language}
            onSelectSession={(id) => {
              setCurrentSessionId(id);
              setViewMode('chat');
              if (window.innerWidth < 768) setSidebarOpen(false);
            }}
          />
        );
      case 'medicine':
        return <MedicineInfo language={language} />;
      case 'prescription':
        return <PrescriptionReader language={language} />;
      case 'nearby':
        return <NearbyDoctors language={language} />;
      case 'schemes':
        return <SchemeChecker language={language} />;
      case 'analysis':
        return <HealthcareHome language={language} onStartAnalysis={handleStartAnalysis} />;
      default:
        return (
          <ChatBox
            messages={currentSession?.messages ?? []}
            isLoading={isLoading}
            onSendMessage={handleSendMessage}
            language={language}
            settings={settings}
            isHealthWorker={isHealthWorker}
          />
        );
    }
  };

  const isHealthWorker = userRole === 'health_worker';

  return (
    <div className={`flex h-screen w-full ${isHealthWorker ? 'bg-emerald-50/30' : 'bg-slate-50'} overflow-hidden selection:bg-blue-100`}>
      <Sidebar
        sessions={sessions.filter(s => !s.hiddenFromSidebar)}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
        isOpen={sidebarOpen}
        setIsOpen={setSidebarOpen}
        language={language}
        onLanguageChange={setLanguage}
        onOpenSettings={() => setIsSettingsOpen(true)}
        viewMode={viewMode}
        onSetViewMode={setViewMode}
      />

      <main className={`flex-1 flex flex-col transition-all duration-300 ${sidebarOpen ? 'md:ml-64' : 'md:ml-20'}`}>
        {/* Top Header for Health Worker */}
        {isHealthWorker && (
          <header className={`hidden md:flex items-center justify-between px-10 py-5 bg-emerald-950 text-white shadow-xl border-b border-emerald-800/20`}>
            <div className="flex items-center gap-3">
            </div>
            <div className="flex items-center gap-3 text-emerald-400/80 text-sm font-medium">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              {t('systemOnline')}
            </div>
          </header>
        )}

        <div className={`md:hidden flex items-center justify-between p-4 ${isHealthWorker ? 'bg-emerald-950' : 'bg-slate-950'} text-white shadow-xl`}>
          <div className="flex items-center gap-2">
            <Heart size={20} className={`${isHealthWorker ? 'text-emerald-500 fill-emerald-500' : 'text-blue-500 fill-blue-500'}`} />
            <span className="font-bold tracking-tight">Heal AI</span>
          </div>
          <button onClick={handleNewChat} className={`p-2 rounded-xl ${isHealthWorker ? 'bg-emerald-600' : 'bg-blue-600'}`} aria-label="New Chat" title="New Chat">
            <Plus size={20} />
          </button>
        </div>

        <div className={`flex-1 p-4 md:p-8 lg:p-12 max-w-7xl mx-auto w-full flex flex-col min-h-0`}>
          {renderView()}
        </div>
      </main>

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          language={language}
          onUpdateSettings={setSettings}
          onClose={() => setIsSettingsOpen(false)}
          onClearHistory={handleClearHistory}
        />
      )}
    </div>
  );
};

export default App;
