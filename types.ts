
export type Language = 'en' | 'ta';
export type LanguageCode = Language; // alias for clarity, matches component naming

// user roles used in login & chat room components
export enum UserRole {
  HEALTH_WORKER = 'health_worker',
  GENERAL_PUBLIC = 'general_public'
}

export interface Attachment {
  name: string;
  type: string;
  data: string; // base64
  preview?: string;
}

// the message type is shared across ChatBox and ChatRoom; text is the body
// we also support an optional image url and arbitrary attachments
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number; // store as epoch milliseconds to keep things simple
  image?: string;
  attachments?: Attachment[];
  options?: string[];
}

export interface AppSettings {
  responseStyle: 'concise' | 'detailed';
  medicalTerms: 'layman' | 'professional';
  fontSize: 'sm' | 'base' | 'lg';
  theme: 'light' | 'dark' | 'slate';
}

export interface MedicalHistory {
  bloodGroup: string;
  age: string;
  knownConditions: string;  // free-text: "Diabetes, Hypertension"
  allergies: string;        // free-text: "Penicillin"
  currentMedications: string; // free-text: "Metformin 500mg"
  notes: string;            // any other relevant background
}

export interface LocalizationStrings {
  title: string;
  subtitle: string;
  languageLabel: string;
  roleTitle: string;
  loginAsWorker: string;
  workerDesc: string;
  loginAsPublic: string;
  publicDesc: string;
  disclaimer: string;
  medicalWarning: string;
  placeholder: string;
  uploadImage: string;
  stopVoice: string;
  startVoice: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  language: Language;
  hiddenFromSidebar?: boolean;
}

export interface DiagnosticState {
  currentChatId: string | null;
  sessions: ChatSession[];
  isLoading: boolean;
  error: string | null;
}
