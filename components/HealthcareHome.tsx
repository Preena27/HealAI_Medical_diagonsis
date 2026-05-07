import React, { useState } from 'react';
import { User, Activity, ChevronDown, Check } from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { useAuth } from '../contexts/AuthContext';
import { Language, UserRole } from '../types';

interface PatientData {
    name: string;
    age: string;
    gender: string;
    location: string;
    symptoms: string[];
    description: string;
    severity: 'mild' | 'moderate' | 'severe';
}

interface HealthcareHomeProps {
    language: Language;
    onStartAnalysis: (data: PatientData) => void;
}

const HealthcareHome: React.FC<HealthcareHomeProps> = ({ language, onStartAnalysis }) => {
    const t = useTranslation(language);
    const { userRole } = useAuth();
    const isHealthWorker = userRole === UserRole.HEALTH_WORKER;
    
    // Form State
    const [name, setName] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState('');
    const [location, setLocation] = useState('');
    const [description, setDescription] = useState('');
    const [otherSymptom, setOtherSymptom] = useState('');
    const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
    const [severity, setSeverity] = useState<'mild' | 'moderate' | 'severe'>('mild');

    const commonSymptoms = [
        'Fever', 'Cough', 'Breathlessness', 'Chest pain', 'Headache', 
        'Fatigue', 'Nausea', 'Vomiting', 'Diarrhea', 'Abdominal pain', 
        'Skin rash', 'Joint pain', 'Swelling', 'Weight loss', 
        'Night sweats', 'Dizziness', t('otherSymptom')
    ];

    const toggleSymptom = (symptom: string) => {
        setSelectedSymptoms(prev => 
            prev.includes(symptom) 
                ? prev.filter(s => s !== symptom) 
                : [...prev, symptom]
        );
    };

    const handleStart = () => {
        const finalSymptoms = [...selectedSymptoms];
        if (selectedSymptoms.includes(t('otherSymptom')) && otherSymptom) {
            finalSymptoms.push(otherSymptom);
        }
        
        onStartAnalysis({
            name,
            age,
            gender,
            location,
            symptoms: finalSymptoms.filter(s => s !== t('otherSymptom')),
            description,
            severity
        });
    };

    return (
        <div className="flex-1 flex flex-col gap-8 overflow-y-auto custom-scrollbar pb-16 px-1">
            {/* Header Area */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight leading-none">
                    {isHealthWorker ? t('newPatientAnalysis') : t('symptomAssessment')}
                </h1>
                <p className="text-slate-500 text-sm font-medium">
                    {isHealthWorker ? t('newPatientAnalysisDesc') : t('symptomAssessmentDesc')}
                </p>
            </div>

            <div className="grid grid-cols-1 gap-8">
                {/* Patient Information Card */}
                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200/60 overflow-hidden transform-gpu transition-all hover:shadow-md">
                    <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/30 flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 rounded-lg">
                            <User size={18} className="text-emerald-600" />
                        </div>
                        <h2 className="font-bold text-slate-800 tracking-tight">{t('patientInformation')}</h2>
                    </div>
                    <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('patientName')}</label>
                            <input 
                                type="text" 
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('patientNamePlaceholder')}
                                className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400 font-medium"
                            />
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('age')}</label>
                            <input 
                                type="number" 
                                value={age}
                                onChange={(e) => setAge(e.target.value)}
                                placeholder={t('agePlaceholder')}
                                className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400 font-medium"
                            />
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('gender')}</label>
                            <div className="relative group">
                                <select 
                                    title={t('gender')}
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                    className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl appearance-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
                                >
                                    <option value="">{t('select')}</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                                <ChevronDown size={20} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:rotate-180 transition-transform" />
                            </div>
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('villageDistrict')}</label>
                            <input 
                                type="text" 
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                placeholder={t('locationPlaceholder')}
                                className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400 font-medium"
                            />
                        </div>
                    </div>
                </div>

                {/* Symptoms Card */}
                <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200/60 overflow-hidden transform-gpu transition-all hover:shadow-md">
                    <div className="px-8 py-5 border-b border-slate-100 bg-slate-50/30 flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 rounded-lg">
                            <Activity size={18} className="text-emerald-600" />
                        </div>
                        <h2 className="font-bold text-slate-800 tracking-tight">{t('symptoms')}</h2>
                    </div>
                    <div className="p-8 space-y-10">
                        <div className="space-y-5">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('commonSymptoms')}</label>
                            <div className="flex flex-wrap gap-3">
                                {commonSymptoms.map(symptom => (
                                    <button
                                        key={symptom}
                                        onClick={() => toggleSymptom(symptom)}
                                        className={`px-5 py-2.5 rounded-[1.25rem] text-sm font-bold tracking-tight transition-all duration-300 border-2 ${
                                            selectedSymptoms.includes(symptom)
                                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/20 scale-105'
                                            : 'bg-white text-emerald-600 border-emerald-50 hover:bg-emerald-50/50 hover:border-emerald-100'
                                        }`}
                                    >
                                        {symptom}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {selectedSymptoms.includes(t('otherSymptom')) && (
                            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                                <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('otherSymptom')}</label>
                                <input 
                                    type="text"
                                    value={otherSymptom}
                                    onChange={(e) => setOtherSymptom(e.target.value)}
                                    placeholder={t('otherSymptomPlaceholder')}
                                    className="w-full px-5 py-4 bg-slate-50/50 border border-emerald-100 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
                                />
                            </div>
                        )}

                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('additionalSymptoms')}</label>
                            <textarea 
                                rows={4}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t('symptomsDescriptionPlaceholder')}
                                className="w-full px-5 py-5 bg-slate-50/50 border border-slate-200 rounded-[1.5rem] focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all resize-none font-medium placeholder:text-slate-400"
                            />
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('severity')}</label>
                            <div className="flex p-1.5 bg-slate-100/50 rounded-2xl max-w-xl backdrop-blur-sm">
                                <button
                                    onClick={() => setSeverity('mild')}
                                    className={`flex-1 py-4 px-6 rounded-[1.125rem] font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                                        severity === 'mild' ? 'bg-emerald-600 text-white shadow-xl scale-[1.02]' : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    {severity === 'mild' && <Check size={14} className="stroke-[3]" />}
                                    {t('mild')}
                                </button>
                                <button
                                    onClick={() => setSeverity('moderate')}
                                    className={`flex-1 py-4 px-6 rounded-[1.125rem] font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                                        severity === 'moderate' ? 'bg-amber-500 text-white shadow-xl scale-[1.02]' : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    {severity === 'moderate' && <Check size={14} className="stroke-[3]" />}
                                    {t('moderate')}
                                </button>
                                <button
                                    onClick={() => setSeverity('severe')}
                                    className={`flex-1 py-4 px-6 rounded-[1.125rem] font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                                        severity === 'severe' ? 'bg-rose-500 text-white shadow-xl scale-[1.02]' : 'text-slate-400 hover:text-slate-600'
                                    }`}
                                >
                                    {severity === 'severe' && <Check size={14} className="stroke-[3]" />}
                                    {t('severe')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            </div>

            {/* Bottom Actions */}
            <div className="flex justify-end pt-4 pb-10">
                <button 
                    onClick={handleStart}
                    className="px-12 py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm uppercase tracking-widest rounded-3xl shadow-2xl shadow-emerald-600/40 transform-gpu transition-all hover:-translate-y-1 hover:shadow-emerald-600/50 active:scale-95 active:translate-y-0"
                >
                    {t('startAnalysis') || 'Start Analysis'}
                </button>
            </div>
        </div>
    );
};

export default HealthcareHome;
export type { PatientData };
