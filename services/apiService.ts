import { AppSettings, Attachment, Language, MedicalHistory } from '../types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

interface HistoryMessage {
  role: 'user' | 'model';
  parts: Array<{ text: string }>;
}

interface ChatResponse {
  reply: string;
  sessionId: string;
  status: string;
}

export async function sendMessage(
  message: string,
  history: HistoryMessage[],
  language: Language,
  settings: AppSettings,
  sessionId: string,
  attachments: Attachment[] = [],
  medicalHistory?: MedicalHistory | null,
  userRole?: string
): Promise<string> {
  const response = await fetch(`${API_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, language, history, settings, sessionId, attachments, medicalHistory, userRole: userRole ?? 'general_public' }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }));
    throw new Error(error.detail || 'Backend error');
  }

  const data: ChatResponse = await response.json();
  return data.reply;
}

export async function* streamMessage(
  message: string,
  history: HistoryMessage[],
  language: Language,
  settings: AppSettings,
  sessionId: string,
  attachments: Attachment[] = [],
  medicalHistory?: MedicalHistory | null,
  userRole?: string
): AsyncGenerator<string> {
  const reply = await sendMessage(message, history, language, settings, sessionId, attachments, medicalHistory, userRole);

  // Simulate streaming word-by-word for smooth UX
  const words = reply.split(' ');
  for (let i = 0; i < words.length; i++) {
    yield i === 0 ? words[i] : ' ' + words[i];
    await new Promise<void>(r => setTimeout(r, 15));
  }
}

export interface SchemeCheckData {
  age: string;
  gender: string;
  location: string;
  economic_status: string;
  known_conditions: string;
  language?: string;
}

export async function checkGovernmentSchemes(data: SchemeCheckData & { language: Language }): Promise<any> {
    const response = await fetch(`${API_URL}/schemes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: `HTTP ${response.status}` }));
        throw new Error(error.detail || 'Backend error');
    }

    const resData = await response.json();
    try {
        let cleanText = resData.reply;
        if (cleanText.includes('```')) {
            cleanText = cleanText.replace(/```json/gi, '').replace(/```/g, '').trim();
        }
        const parsed = JSON.parse(cleanText);
        return parsed.schemes || [];
    } catch (e) {
        console.error("Failed to parse scheme JSON", e);
        return [];
    }
}
