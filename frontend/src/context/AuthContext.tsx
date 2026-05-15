import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import type { UserProfile } from '../types';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  verifyEmailOtp: (email: string, token: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'bio'>>) => Promise<{ error: string | null }>;
  uploadAvatar: (file: File) => Promise<{ url: string | null; error: string | null }>;
  refreshProfile: () => Promise<void>;
  deleteAccount: () => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapProfile(row: any): UserProfile {
  return {
    id: row.id,
    displayName: row.display_name,
    phone: row.phone,
    avatarUrl: row.avatar_url,
    bio: row.bio,
    updatedAt: row.updated_at,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const lastFetchedUserId = useRef<string | null>(null);

  const loadProfile = useCallback(async (userId: string, force = false) => {
    if (!force && lastFetchedUserId.current === userId) return;
    lastFetchedUserId.current = userId;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id,display_name,phone,avatar_url,bio,updated_at')
        .eq('id', userId)
        .single();

      if (!error && data) {
        setProfile(mapProfile(data));
      } else {
        setProfile(null);
      }
    } catch {
      console.warn('[Auth] Failed to load profile');
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) await loadProfile(user.id, true);
  }, [user, loadProfile]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfile(session.user.id);
      } else {
        setProfile(null);
        lastFetchedUserId.current = null;
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  const signInWithGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: import.meta.env.VITE_APP_URL || window.location.origin },
    });
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUpWithEmail = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: import.meta.env.VITE_APP_URL || window.location.origin },
    });

    if (error) return { error: error.message };

    if (data?.user && data.user.identities && data.user.identities.length === 0) {
      return { error: 'An account with this email already exists. Please sign in instead.' };
    }

    return { error: null };
  };

  const verifyEmailOtp = async (email: string, token: string) => {
    const { error } = await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const updateProfile = async (data: Partial<Pick<UserProfile, 'displayName' | 'phone' | 'bio'>>) => {
    if (!user) return { error: 'Not authenticated' };

    const updateData: Record<string, unknown> = {};
    if (data.displayName !== undefined) updateData.display_name = data.displayName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.bio !== undefined) updateData.bio = data.bio;
    updateData.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, ...updateData })
      .select()
      .single();

    if (error) return { error: error.message };

    if (data.displayName !== undefined) {
      await supabase.auth.updateUser({
        data: { full_name: data.displayName },
      });
    }

    await loadProfile(user.id);
    return { error: null };
  };

  const uploadAvatar = async (file: File) => {
    if (!user) return { url: null, error: 'Not authenticated' };

    const fileExt = file.name.split('.').pop();
    const filePath = `${user.id}/avatar.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true });

    if (uploadError) return { url: null, error: uploadError.message };

    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;

    await supabase
      .from('profiles')
      .upsert({ id: user.id, avatar_url: avatarUrl, updated_at: new Date().toISOString() });

    await supabase.auth.updateUser({
      data: { avatar_url: avatarUrl },
    });

    await loadProfile(user.id);
    return { url: avatarUrl, error: null };
  };

  const deleteAccount = async () => {
    if (!user) return { error: 'Not authenticated' };
    
    const { error } = await supabase.rpc('delete_user_account');
    if (error) return { error: error.message };
    
    await signOut();
    return { error: null };
  };

  return (
    <AuthContext.Provider value={{
      user, session, profile, loading,
      signInWithGoogle, signInWithEmail, signUpWithEmail, verifyEmailOtp, signOut,
      updateProfile, uploadAvatar, refreshProfile, deleteAccount,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
