import React, { useState } from 'react';
import { ShieldCheck, Search, FileText, CheckCircle, Info, ChevronDown } from 'lucide-react';
import { useTranslation } from '../lib/translations';
import { Language } from '../types';
import { checkGovernmentSchemes, SchemeCheckData } from '../services/apiService';

interface Scheme {
  scheme_name: string;
  eligibility_summary: string;
  benefits: string;
  how_to_apply: string;
  documents_needed: string;
}

interface SchemeCheckerProps {
  language: Language;
}

const SchemeChecker: React.FC<SchemeCheckerProps> = ({ language }) => {
  const t = useTranslation(language);
  
  // Form State
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [location, setLocation] = useState('');
  const [economicStatus, setEconomicStatus] = useState('');
  const [conditions, setConditions] = useState('');
  
  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!age || !gender || !location) {
      setError(t('fillRequiredFields') || "Please fill in Age, Gender, and Location.");
      return;
    }

    setIsLoading(true);
    setError(null);
    setHasSearched(true);
    
    try {
      const data = {
        age,
        gender,
        location,
        economic_status: economicStatus || 'Not Specified',
        known_conditions: conditions || 'None',
        language
      } as SchemeCheckData & { language: Language };
      
      const results = await checkGovernmentSchemes(data);
      setSchemes(results);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to fetch schemes');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-8 overflow-y-auto custom-scrollbar pb-16 px-1">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight leading-none flex items-center gap-3">
          <ShieldCheck className="text-emerald-500" size={32} />
          {t('schemeChecker') || 'Government Scheme Checker'}
        </h1>
        <p className="text-slate-500 text-sm font-medium">
          {t('schemeCheckerDesc') || 'Find applicable health schemes and financial assistance programs.'}
        </p>
      </div>

      {/* Input Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-[2rem] shadow-sm border border-slate-200/60 overflow-hidden flex-shrink-0">
        <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('age')} *</label>
            <input 
              type="number" 
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder={t('agePlaceholder')}
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
            />
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('gender')} *</label>
            <div className="relative group">
              <select 
                title="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl appearance-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
              >
                <option value="">{t('select')}</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
              <ChevronDown size={20} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:rotate-180 transition-transform" />
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('villageDistrict')} *</label>
            <input 
              type="text" 
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Tamil Nadu, Coimbatore"
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
            />
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('economicStatus') || 'Economic Status'}</label>
            <div className="relative group">
              <select 
                title="Economic Status"
                value={economicStatus}
                onChange={(e) => setEconomicStatus(e.target.value)}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl appearance-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
              >
                <option value="">Not Specified</option>
                <option value="BPL">Below Poverty Line (BPL)</option>
                <option value="APL">Above Poverty Line (APL)</option>
                <option value="EWS">Economically Weaker Section (EWS)</option>
              </select>
              <ChevronDown size={20} className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none group-focus-within:rotate-180 transition-transform" />
            </div>
          </div>

          <div className="space-y-3 md:col-span-2">
            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">{t('medicalHistory') || 'Medical Condition / Reason for Check'}</label>
            <input 
              type="text" 
              value={conditions}
              onChange={(e) => setConditions(e.target.value)}
              placeholder="e.g. Pregnancy, Cataract, Heart surgery needed..."
              className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all font-medium"
            />
          </div>
        </div>
        
        <div className="bg-slate-50 p-6 border-t border-slate-100 flex justify-end items-center">
            {error && <span className="text-rose-500 font-bold text-sm mr-4">{error}</span>}
            <button 
                type="submit"
                disabled={isLoading}
                className="flex items-center gap-2 px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {isLoading ? (
                    <div className="flex gap-1 items-center">
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-.3s]"></div>
                        <div className="w-2 h-2 bg-white rounded-full animate-bounce [animation-delay:-.5s]"></div>
                    </div>
                ) : (
                    <>
                        <Search size={20} />
                        {t('searchSchemes') || 'Find Schemes'}
                    </>
                )}
            </button>
        </div>
      </form>

      {/* Results Section */}
      {hasSearched && !isLoading && (
        <div className="space-y-6 animate-in slide-in-from-bottom-5 fade-in duration-500">
            {schemes.length > 0 ? (
                <>
                <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <CheckCircle className="text-emerald-500" size={24} />
                    {t('eligibleSchemesFound') || 'Eligible Schemes Found'} ({schemes.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {schemes.map((scheme, idx) => (
                        <div key={idx} className="bg-white rounded-3xl border border-emerald-100/50 shadow-xl shadow-slate-200/40 p-6 space-y-5 hover:-translate-y-1 hover:shadow-2xl transition-all duration-300">
                            <h4 className="text-lg font-black text-emerald-900 border-b border-slate-100 pb-3">
                                {scheme.scheme_name}
                            </h4>
                            
                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5"><Info size={12}/> Eligibility</p>
                                <p className="text-sm text-slate-600 font-medium leading-relaxed">{scheme.eligibility_summary}</p>
                            </div>

                            <div className="space-y-2">
                                <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-1.5"><CheckCircle size={12}/> Benefits</p>
                                <p className="text-sm text-slate-600 font-medium leading-relaxed">{scheme.benefits}</p>
                            </div>

                            <div className="p-4 bg-emerald-50/50 rounded-2xl space-y-4 shadow-inner border border-emerald-100/30">
                                <div>
                                    <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-1.5">How To Apply</p>
                                    <p className="text-sm text-slate-700 font-medium">{scheme.how_to_apply}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><FileText size={12}/> Documents Needed</p>
                                    <p className="text-sm text-slate-700 font-medium">{scheme.documents_needed}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                </>
            ) : (
                <div className="text-center bg-white p-12 rounded-[2rem] shadow-sm border border-slate-200">
                    <ShieldCheck size={48} className="mx-auto text-slate-300 mb-4" />
                    <h3 className="text-lg font-bold text-slate-700">No matching schemes found</h3>
                    <p className="text-slate-500 max-w-sm mx-auto mt-2 text-sm">We couldn't find any specific schemes for the provided details. Try adjusting the economic status or checking for general state-wide coverage.</p>
                </div>
            )}
        </div>
      )}
    </div>
  );
};

export default SchemeChecker;
