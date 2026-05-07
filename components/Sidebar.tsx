import React from 'react';
import { Plus, MessageSquare, Heart, Settings, LogOut, ChevronLeft, ChevronRight, LayoutDashboard, Pill, FileText, ShieldCheck } from 'lucide-react';
import { ChatSession, Language } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../lib/translations';

interface SidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewChat: () => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onOpenSettings: () => void;
  viewMode: 'chat' | 'analysis' | 'dashboard' | 'medicine' | 'prescription' | 'nearby' | 'schemes';
  onSetViewMode: (mode: 'chat' | 'analysis' | 'dashboard' | 'medicine' | 'prescription' | 'nearby' | 'schemes') => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  currentSessionId,
  onSelectSession,
  onNewChat,
  isOpen,
  setIsOpen,
  language,
  onLanguageChange,
  onOpenSettings,
  viewMode,
  onSetViewMode
}) => {
  const { logout, userRole } = useAuth();
  const t = useTranslation(language);

  const navItems = userRole === 'health_worker' ? [
    { section: t('diagnosis'), items: [
      { mode: 'analysis' as const, icon: Plus, label: t('newAnalysis'), color: 'emerald' },
      { mode: 'schemes' as const, icon: ShieldCheck, label: t('schemeChecker'), color: 'emerald' },
      { mode: 'chat' as const, icon: MessageSquare, label: t('aiConsultation'), color: 'emerald' },
    ]},
  ] : [
    { mode: 'dashboard' as const, icon: LayoutDashboard, label: t('dashboard'), color: 'blue' },
    { mode: 'medicine' as const, icon: Pill, label: t('medicineInfo'), color: 'blue' },
    { mode: 'prescription' as const, icon: FileText, label: t('readPrescription'), color: 'emerald' },
  ];

  const isHealthWorker = userRole === 'health_worker';

  return (
    <aside className={`fixed inset-y-0 left-0 z-50 transition-all duration-300 transform ${isOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full md:w-20 md:translate-x-0'} ${isHealthWorker ? 'bg-emerald-950/95 shadow-emerald-900/20' : 'bg-slate-950'} text-white flex flex-col shadow-2xl backdrop-blur-xl`}>
      <div className={`p-4 flex items-center justify-between border-b ${isHealthWorker ? 'border-emerald-800/30' : 'border-slate-800/50'}`}>
        <div className={`flex items-center gap-2 overflow-hidden transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 md:hidden'}`}>
          <div className={`p-1.5 rounded-lg shadow-lg ${isHealthWorker ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-blue-600 shadow-blue-500/20'}`}>
            <Heart size={20} className="text-white fill-white" />
          </div>
          <span className="font-bold text-xl tracking-tight">Heal AI</span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`p-2 rounded-lg transition-colors ${isHealthWorker ? 'hover:bg-emerald-800/50 text-emerald-400/60 hover:text-emerald-400' : 'hover:bg-slate-800/50 text-slate-400 hover:text-white'}`}
        >
          {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} className="hidden md:block" />}
        </button>
      </div>

      <div className="p-4 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
        {!isHealthWorker && (
          <button
            onClick={onNewChat}
            className={`flex items-center justify-center gap-2 w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 rounded-xl transition-all font-semibold shadow-lg shadow-blue-600/20 active:scale-95 ${!isOpen && 'md:px-2 md:py-3'}`}
          >
            <Plus size={20} className="text-white" />
            {isOpen && <span>{t('newDiagnosis')}</span>}
          </button>
        )}

        <div className="space-y-6">
          {isHealthWorker ? (
            // Healthcare Worker Sectioned Navigation
            (navItems as any[]).map((section, idx) => (
              <div key={idx} className="space-y-2">
                {isOpen && <p className="text-[10px] font-bold text-emerald-500/50 uppercase tracking-[0.2em] mb-3 px-2">{section.section}</p>}
                <div className="space-y-1">
                  {section.items.map((item: any) => (
                    <button
                      key={item.label}
                      onClick={() => onSetViewMode(item.mode)}
                      className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all group border border-transparent ${viewMode === item.mode
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-lg shadow-emerald-900/40'
                        : 'text-emerald-100/40 hover:bg-emerald-900/40 hover:text-emerald-100'
                      }`}
                    >
                      <item.icon size={18} className={viewMode === item.mode ? 'text-emerald-400' : 'text-emerald-500/40 group-hover:text-emerald-300'} />
                      {isOpen && <span className="text-sm font-medium">{item.label}</span>}
                    </button>
                  ))}
                </div>
              </div>
            ))
          ) : (
            // Standard Patient Navigation
            <div className="space-y-1">
              {(navItems as any[]).map(({ mode, icon: Icon, label, color }) => (
                <button
                  key={mode}
                  onClick={() => onSetViewMode(mode)}
                  className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all group ${viewMode === mode
                    ? color === 'emerald' 
                      ? 'bg-emerald-600/10 text-emerald-400 border border-emerald-500/20' 
                      : 'bg-blue-600/10 text-blue-400 border border-blue-500/20'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon size={18} className={viewMode === mode 
                    ? color === 'emerald' ? 'text-emerald-400' : 'text-blue-400' 
                    : 'text-slate-500 group-hover:text-slate-300'} />
                  {isOpen && <span className="text-sm font-medium">{label}</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {isOpen && (
          <div className={`p-1 rounded-xl flex gap-1 border ${isHealthWorker ? 'bg-emerald-950 border-emerald-800/30' : 'bg-slate-900 border-slate-800'}`}>
            <button
              onClick={() => onLanguageChange('en')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${language === 'en' 
                ? isHealthWorker ? 'bg-emerald-800 text-white shadow' : 'bg-slate-700 text-white shadow' 
                : 'text-slate-500 hover:text-slate-300'}`}
            >
              English
            </button>
            <button
              onClick={() => onLanguageChange('ta')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${language === 'ta' 
                ? isHealthWorker ? 'bg-emerald-800 text-white shadow' : 'bg-slate-700 text-white shadow' 
                : 'text-slate-500 hover:text-slate-300'}`}
            >
              தமிழ்
            </button>
          </div>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-4 custom-scrollbar">
        <div>
          {isOpen && (
            <p className={`text-[10px] font-bold uppercase tracking-widest mb-3 px-2 ${
              isHealthWorker ? 'text-emerald-500/50' : 'text-slate-500'
            }`}>
              {isHealthWorker ? t('patientHistory') : t('history')}
            </p>
          )}
          <div className="space-y-1">
            {sessions.filter(s => !s.hiddenFromSidebar).map((session) => (
              <button
                key={session.id}
                onClick={() => {
                  onSelectSession(session.id);
                  onSetViewMode('chat');
                }}
                className={`flex items-center gap-3 w-full p-3 rounded-xl transition-all group border ${
                  currentSessionId === session.id && viewMode === 'chat'
                    ? isHealthWorker
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-blue-600/10 text-blue-400 border-blue-500/20'
                    : isHealthWorker
                      ? 'text-emerald-100/40 hover:bg-emerald-900/40 hover:text-emerald-100 border-transparent'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-white border-transparent'
                }`}
              >
                <MessageSquare size={18} className={`${
                  currentSessionId === session.id && viewMode === 'chat'
                    ? isHealthWorker ? 'text-emerald-400' : 'text-blue-400'
                    : isHealthWorker ? 'text-emerald-500/40 group-hover:text-emerald-300' : 'text-slate-500 group-hover:text-slate-300'
                }`} />
                {isOpen && (
                  <span className="truncate text-sm font-medium text-left flex-1">
                    {session.title || t('untitledSession')}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="p-4 border-t border-slate-800/50 space-y-4">
        {userRole === 'health_worker' && (
          <div className={`p-3 bg-emerald-600/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 overflow-hidden whitespace-nowrap transition-all duration-300 ${isOpen ? 'w-full' : 'w-0 opacity-0 md:w-full md:opacity-100 justify-center'}`}>
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
            {isOpen && (
              <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em]">
                {t('healthcareWorker')}
              </span>
            )}
          </div>
        )}
        <div className="space-y-1">
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-3 w-full p-3 text-slate-400 hover:bg-slate-900 hover:text-white rounded-xl transition-colors group"
          >
            <Settings size={18} className="text-slate-500 group-hover:text-slate-300" />
            {isOpen && <span className="text-sm font-medium">{t('settings')}</span>}
          </button>
        <button
          onClick={logout}
          className="flex items-center gap-3 w-full p-3 text-red-400/80 hover:bg-red-950/20 hover:text-red-400 rounded-xl transition-colors group"
        >
          <LogOut size={18} />
          {isOpen && <span className="text-sm font-medium">{t('logOut')}</span>}
        </button>
      </div>
      </div>
    </aside>
  );
};

export default Sidebar;
