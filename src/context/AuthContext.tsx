import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  getFirebaseAuth,
  getMissingFirebaseEnvKeys,
  googleProvider,
} from '../lib/firebase';
import {
  getParticipantProfile,
  saveParticipantProfile,
  type SaveParticipantProfileInput,
} from '../services/participants';
import type { ParticipantProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: ParticipantProfile | null;
  loading: boolean;
  profileComplete: boolean;
  signInGoogle: () => Promise<{ user: User; profile: ParticipantProfile | null }>;
  saveProfile: (
    data: Omit<SaveParticipantProfileInput, 'uid' | 'email' | 'photoURL'>
  ) => Promise<ParticipantProfile>;
  refreshProfile: () => Promise<ParticipantProfile | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ParticipantProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfileForUser = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      return null;
    }
    try {
      const loaded = await getParticipantProfile(u.uid);
      setProfile(loaded);
      return loaded;
    } catch (err) {
      console.warn('Unable to load participant profile:', err);
      setProfile(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (getMissingFirebaseEnvKeys().length > 0) {
      setLoading(false);
      return;
    }

    let unsubscribe = () => {};
    try {
      const auth = getFirebaseAuth();
      unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
        setUser(nextUser);
        if (nextUser) {
          await loadProfileForUser(nextUser);
        } else {
          setProfile(null);
        }
        setLoading(false);
      });
    } catch (err) {
      console.warn('Firebase Auth unavailable:', err);
      setLoading(false);
    }

    return () => unsubscribe();
  }, [loadProfileForUser]);

  const signInGoogle = useCallback(async () => {
    const auth = getFirebaseAuth();
    const credential = await signInWithPopup(auth, googleProvider);
    setUser(credential.user);
    const loaded = await loadProfileForUser(credential.user);
    return { user: credential.user, profile: loaded };
  }, [loadProfileForUser]);

  const saveProfile = useCallback(
    async (data: Omit<SaveParticipantProfileInput, 'uid' | 'email' | 'photoURL'>) => {
      if (!user) {
        throw new Error('Please sign in with Google first.');
      }
      const saved = await saveParticipantProfile({
        uid: user.uid,
        email: user.email ?? '',
        photoURL: user.photoURL ?? null,
        ...data,
      });
      setProfile(saved);
      return saved;
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    return loadProfileForUser(user);
  }, [loadProfileForUser, user]);

  const logout = useCallback(async () => {
    const auth = getFirebaseAuth();
    await signOut(auth);
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      profileComplete: Boolean(profile?.profileComplete),
      signInGoogle,
      saveProfile,
      refreshProfile,
      logout,
    }),
    [user, profile, loading, signInGoogle, saveProfile, refreshProfile, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
