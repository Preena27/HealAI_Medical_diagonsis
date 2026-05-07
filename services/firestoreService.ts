import { collection, doc, getDocs, setDoc, query, orderBy, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { ChatSession, MedicalHistory } from '../types';

export const saveSession = async (userId: string, session: ChatSession) => {
    if (!userId) return;
    const sessionDocRef = doc(db, 'users', userId, 'sessions', session.id);

    // We save the session as is. Since we used createdAt: number or Date, we make sure it's serialized properly
    const sessionData = {
        ...session,
        createdAt: session.createdAt instanceof Date ? session.createdAt.getTime() : session.createdAt
    };

    await setDoc(sessionDocRef, sessionData);
};

export const fetchUserSessions = async (userId: string): Promise<ChatSession[]> => {
    if (!userId) return [];

    const sessionsRef = collection(db, 'users', userId, 'sessions');
    const q = query(sessionsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);

    return snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        return {
            ...data,
            id: docSnap.id,
            createdAt: new Date(data.createdAt)
        } as ChatSession;
    });
};

export const deleteSession = async (userId: string, sessionId: string) => {
    if (!userId) return;
    const sessionDocRef = doc(db, 'users', userId, 'sessions', sessionId);
    await deleteDoc(sessionDocRef);
};

export const saveMedicalHistory = async (userId: string, history: MedicalHistory) => {
    if (!userId) return;
    const ref = doc(db, 'users', userId, 'profile', 'medicalHistory');
    await setDoc(ref, history);
};

export const fetchMedicalHistory = async (userId: string): Promise<MedicalHistory | null> => {
    if (!userId) return null;
    const ref = doc(db, 'users', userId, 'profile', 'medicalHistory');
    const snap = await getDoc(ref);
    return snap.exists() ? (snap.data() as MedicalHistory) : null;
};
