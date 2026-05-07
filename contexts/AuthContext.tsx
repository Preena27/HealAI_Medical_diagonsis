import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

import { UserRole } from '../types';

interface AuthContextType {
    user: User | null;
    userRole: UserRole | null;
    loading: boolean;
    signInWithGoogle: () => Promise<void>;
    logout: () => Promise<void>;
    setUserRole: (role: UserRole | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [userRole, setUserRole] = useState<UserRole | null>(() => {
        return localStorage.getItem('heal-ai-user-role') as UserRole | null;
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (userRole) {
            localStorage.setItem('heal-ai-user-role', userRole);
        } else {
            localStorage.removeItem('heal-ai-user-role');
        }
    }, [userRole]);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            setUser(user);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const signInWithGoogle = async () => {
        try {
            await signInWithPopup(auth, googleProvider);
        } catch (error) {
            console.error("Error signing in with Google:", error);
        }
    };

    const logout = () => signOut(auth);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <div className="text-blue-500 font-bold text-xl tracking-tight">Heal AI</div>
                    <div className="text-slate-500 text-sm">Authenticating...</div>
                </div>
            </div>
        );
    }

    return (
        <AuthContext.Provider value={{ user, userRole, loading, signInWithGoogle, logout, setUserRole }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
