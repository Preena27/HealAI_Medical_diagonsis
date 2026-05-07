import React, { useMemo, useState } from 'react';
import { ChatSession, Language } from '../types';
import { Clock, MessageSquare, Activity, Users, Search, Calendar, ChevronRight, User as UserIcon, Mail, Camera, Trash2, Loader2, Pencil, Check, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from 'firebase/auth';
import { useTranslation } from '../lib/translations';


interface DashboardProps {
    sessions: ChatSession[];
    language: Language;
    onSelectSession: (id: string) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ sessions, language, onSelectSession }) => {
    const { user, userRole } = useAuth();
    const t = useTranslation(language);
    const isHealthWorker = userRole === 'health_worker';
    console.log("Dashboard rendering sessions:", sessions.length, sessions);
    const [searchTerm, setSearchTerm] = useState('');
    const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
    const [localPhoto, setLocalPhoto] = useState(user?.photoURL || null);
    const [isEditingName, setIsEditingName] = useState(false);
    const [nameInput, setNameInput] = useState(user?.displayName || '');
    const [isSavingName, setIsSavingName] = useState(false);
    const [localName, setLocalName] = useState(user?.displayName || '');
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        setLocalPhoto(user?.photoURL || null);
        setLocalName(user?.displayName || '');
        setNameInput(user?.displayName || '');
    }, [user?.photoURL, user?.displayName]);

    const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsUpdatingPhoto(true);
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = async () => {
                const canvas = document.createElement('canvas');
                const ctx = canvas.getContext('2d');
                const MAX = 120;
                let w = img.width, h = img.height;
                if (w > h) { if (w > MAX) { h *= MAX / w; w = MAX; } } 
                else { if (h > MAX) { w *= MAX / h; h = MAX; } }
                
                canvas.width = w; canvas.height = h;
                ctx?.drawImage(img, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
                
                try {
                    await updateProfile(user, { photoURL: dataUrl });
                    setLocalPhoto(dataUrl);
                } catch (err: any) {
                    console.error('Failed to update:', err);
                    alert(err.code === 'auth/invalid-photo-url' ? 'Image too large. Cannot save to profile.' : 'Failed to save.');
                } finally {
                    setIsUpdatingPhoto(false);
                }
            };
            img.src = e.target?.result as string;
        };
        reader.readAsDataURL(file);
    };

    const handleRemovePhoto = async () => {
        if (!user) return;
        setIsUpdatingPhoto(true);
        try {
            await updateProfile(user, { photoURL: "" });
            setLocalPhoto(null);
        } catch (err) {
            console.error('Failed to clear photo', err);
        } finally {
            setIsUpdatingPhoto(false);
        }
    };

    const handleSaveName = async () => {
        if (!user || !nameInput.trim()) return;
        setIsSavingName(true);
        try {
            await updateProfile(user, { displayName: nameInput.trim() });
            setLocalName(nameInput.trim());
            setIsEditingName(false);
        } catch (err) {
            console.error('Failed to update name', err);
        } finally {
            setIsSavingName(false);
        }
    };

    const handleCancelName = () => {
        setNameInput(localName);
        setIsEditingName(false);
    };

    const stats = useMemo(() => {
        const totalPatients = sessions.length;
        const recentActivity = sessions.filter(
            (s) => new Date().getTime() - new Date(s.createdAt).getTime() < 7 * 24 * 60 * 60 * 1000
        ).length;

        const languages = sessions.reduce((acc, s) => {
            acc[s.language] = (acc[s.language] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);
        const primaryLanguage = Object.keys(languages).reduce((a, b) => (languages[a] > languages[b] ? a : b), 'en');

        return { totalPatients, recentActivity, primaryLanguage: primaryLanguage === 'ta' ? 'தமிழ்' : 'English' };
    }, [sessions]);

    const filteredSessions = useMemo(() => {
        // Show anything that has at least 1 message OR a non-empty title
        const filtered = sessions.filter(s => {
            const hasMessages = Array.isArray(s.messages) && s.messages.length > 0;
            const hasTitle = s.title && s.title.trim() !== '';
            return hasMessages || hasTitle;
        });

        console.log("Filtered sessions for table:", filtered.length, filtered);

        return filtered.filter(s => {
            const search = (searchTerm || '').toLowerCase();
            return (s.title || '').toLowerCase().includes(search);
        });
    }, [sessions, searchTerm]);

    return (
        <div className="flex flex-col h-full overflow-y-auto custom-scrollbar p-6 lg:p-10 max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
                    {isHealthWorker ? t('clinicalDashboard') : t('patientDashboard')}
                </h1>
                <p className="text-slate-500">
                    {isHealthWorker ? t('clinicalDashboardDesc') : t('dashboardOverview')}
                </p>
            </div>

            {/* Profile Section */}
            {user && (
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 mb-10 flex flex-col md:flex-row items-center md:items-start gap-6">
                    <div className="flex flex-col items-center gap-3">
                        <input type="file" accept="image/*" ref={fileInputRef} hidden onChange={handlePhotoChange} />
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUpdatingPhoto}
                            className={`relative group w-24 h-24 rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 border-4 border-white shadow-lg cursor-pointer transition-transform hover:scale-105 ${isHealthWorker ? 'bg-emerald-100' : 'bg-blue-100'}`}
                        >
                            {isUpdatingPhoto ? (
                                <Loader2 size={32} className={`animate-spin ${isHealthWorker ? 'text-emerald-500' : 'text-blue-500'}`} />
                            ) : localPhoto ? (
                                <img src={localPhoto} alt={user.displayName || (isHealthWorker ? t('physician') : t('anonymousPatient'))} className="w-full h-full object-cover" />
                            ) : (
                                <UserIcon size={40} className={isHealthWorker ? 'text-emerald-500' : 'text-blue-500'} />
                            )}
                            <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center text-white transition-all opacity-0 group-hover:opacity-100">
                                <Camera size={24} />
                            </div>
                        </button>
                        
                        {localPhoto && (
                            <button 
                                onClick={handleRemovePhoto} 
                                disabled={isUpdatingPhoto}
                                className="flex items-center gap-1.5 text-xs font-bold text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-full transition-colors"
                            >
                                <Trash2 size={14} /> {t('remove')}
                            </button>
                        )}
                    </div>
                    
                    <div className="flex-1 text-center md:text-left flex flex-col justify-center">
                        {/* Editable name */}
                        {isEditingName ? (
                            <div className="flex items-center gap-2 justify-center md:justify-start">
                                <input
                                    autoFocus
                                    value={nameInput}
                                    onChange={(e) => setNameInput(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleSaveName(); if (e.key === 'Escape') handleCancelName(); }}
                                    className="text-xl font-bold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full max-w-xs"
                                    placeholder="Enter your name"
                                />
                                <button
                                    onClick={handleSaveName}
                                    disabled={isSavingName || !nameInput.trim()}
                                    className={`p-2 text-white rounded-xl disabled:opacity-50 transition-colors ${isHealthWorker ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                                    title="Save"
                                >
                                    {isSavingName ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                                </button>
                                <button
                                    onClick={handleCancelName}
                                    className="p-2 bg-slate-100 text-slate-500 rounded-xl hover:bg-slate-200 transition-colors"
                                    title={t('cancel')}
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2 justify-center md:justify-start group/name">
                                <h2 className="text-2xl font-bold text-slate-900">{localName || 'Anonymous Patient'}</h2>
                                <button
                                    onClick={() => { setNameInput(localName); setIsEditingName(true); }}
                                    className={`p-1.5 text-slate-400 rounded-lg opacity-0 group-hover/name:opacity-100 transition-all ${isHealthWorker ? 'hover:text-emerald-600 hover:bg-emerald-50' : 'hover:text-blue-600 hover:bg-blue-50'}`}
                                    title={t('editName')}
                                >
                                    <Pencil size={15} />
                                </button>
                            </div>
                        )}
                        <div className="flex flex-col md:flex-row gap-2 md:gap-4 mt-3 text-slate-500 justify-center md:justify-start">
                            <div className="flex items-center justify-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                                <Mail size={16} className="text-slate-400" />
                                <span className="text-sm font-medium">{user.email || 'No email provided'}</span>
                            </div>
                            {user.metadata.creationTime && (
                                <div className="flex items-center justify-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                                    <Calendar size={16} className="text-slate-400" />
                                    <span className="text-sm font-medium">{t('joined')} {new Date(user.metadata.creationTime).toLocaleDateString()}</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-4">{t('consultationOverview')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                    <div className={`p-4 rounded-xl ${isHealthWorker ? 'bg-emerald-100/50 text-emerald-600' : 'bg-blue-100/50 text-blue-600'}`}>
                        <Users size={24} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500">{t('totalConsultations')}</p>
                        <h3 className="text-2xl font-bold text-slate-900">{stats.totalPatients}</h3>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                    <div className="p-4 bg-emerald-100/50 text-emerald-600 rounded-xl">
                        <Activity size={24} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500">{t('last7Days')}</p>
                        <h3 className="text-2xl font-bold text-slate-900">{stats.recentActivity}</h3>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
                    <div className={`p-4 rounded-xl ${isHealthWorker ? 'bg-teal-100/50 text-teal-600' : 'purple-100/50 text-purple-600'}`}>
                        <MessageSquare size={24} />
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500">{t('primaryLanguage')}</p>
                        <h3 className="text-2xl font-bold text-slate-900">{stats.primaryLanguage}</h3>
                    </div>
                </div>
            </div>

            {/* Search and Table Content */}
            <div className="bg-white border text-slate-900 shadow-sm rounded-2xl flex-1 flex flex-col overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-bold">{t('pastConsultations')}</h2>
                        </div>
                    </div>

                    <div className="relative w-full sm:w-72">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <Search size={18} className="text-slate-400" />
                        </div>
                        <input
                            type="text"
                            placeholder={t('searchPlaceholder')}
                            className={`w-full bg-slate-50 border border-slate-200 text-slate-900 text-sm rounded-xl block pl-10 p-2.5 transition-colors focus:outline-none focus:ring-2 ${isHealthWorker ? 'focus:ring-emerald-500 focus:border-emerald-500' : 'focus:ring-blue-500 focus:border-blue-500'}`}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-auto">
                    {filteredSessions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                            <div className="bg-slate-50 p-6 rounded-full text-slate-400 mb-4">
                                <Search size={48} />
                            </div>
                            <h3 className="text-lg font-bold text-slate-700 mb-2">{t('noConsultations')}</h3>
                            <p className="text-slate-500 max-w-sm">
                                {searchTerm ? t('searchHint1') : t('searchHint2')}
                            </p>
                        </div>
                    ) : (
                        <table className="w-full text-sm text-left text-slate-600">
                            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200 sticky top-0">
                                <tr>
                                    <th scope="col" className="px-6 py-4 font-semibold">{t('diagnosisTopic')}</th>
                                    <th scope="col" className="px-6 py-4 font-semibold hidden md:table-cell">{t('status')}</th>
                                    <th scope="col" className="px-6 py-4 font-semibold hidden md:table-cell">{t('dateTime')}</th>
                                    <th scope="col" className="px-6 py-4 font-semibold hidden md:table-cell">{t('messages')}</th>
                                    <th scope="col" className="px-6 py-4 font-semibold text-right">{t('action')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredSessions.map((session) => (
                                    <tr key={session.id} className="bg-white hover:bg-slate-50 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className={`font-semibold text-slate-900 transition-colors ${isHealthWorker ? 'group-hover:text-emerald-600' : 'group-hover:text-blue-600'}`}>
                                                {session.title || t('untitledSession')}
                                            </div>
                                            <div className="text-xs text-slate-400 mt-1 md:hidden">
                                                {session.createdAt ? new Date(session.createdAt).toLocaleDateString() : 'N/A'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 hidden md:table-cell">
                                            {session.hiddenFromSidebar ? (
                                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">
                                                    {t('archived')}
                                                </span>
                                            ) : (
                                                <span className={`inline-flex items-center gap-1 text-xs font-semibold border px-2.5 py-1 rounded-full ${isHealthWorker ? 'text-emerald-600 bg-emerald-50 border-emerald-200' : 'text-blue-600 bg-blue-50 border-blue-200'}`}>
                                                    ● {t('active')}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 hidden md:table-cell">
                                            <div className="flex items-center gap-2 text-slate-500">
                                                <Calendar size={14} />
                                                {session.createdAt ? new Date(session.createdAt).toLocaleDateString() : 'N/A'}
                                                <span className="text-slate-300 mx-1">•</span>
                                                <Clock size={14} />
                                                {session.createdAt ? new Date(session.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 hidden md:table-cell">
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-600">
                                                {(session.messages || []).length} {t('msgs')}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => onSelectSession(session.id)}
                                                className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors group ${isHealthWorker ? 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100' : 'text-blue-600 bg-blue-50 hover:bg-blue-100'}`}
                                            >
                                                {t('viewDetails')}
                                                <ChevronRight size={16} className={`transition-colors group-hover:translate-x-0.5 ${isHealthWorker ? 'text-emerald-400 group-hover:text-emerald-600' : 'text-blue-400 group-hover:text-blue-600'}`} />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
