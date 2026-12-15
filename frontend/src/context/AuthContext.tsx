
import React, { createContext, useContext, useState, useEffect } from 'react';
import { startAuthentication } from '@simplewebauthn/browser';
import { authApi } from '../services/api.js';
import type { User } from '../types/index.js';

interface MfaChallenge {
  email: string;
  tempToken: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  mfaChallenge: MfaChallenge | null;
  login: (credentials: { email: string; password: string }) => Promise<{ mfaRequired?: boolean }>;
  loginWithSecurityKey: (email: string) => Promise<{ mfaRequired: boolean }>;
  verifyEmail: (payload: { email: string; token: string }) => Promise<{ mfaRequired: boolean }>;
  completeMfa: (code: string, isRecoveryCode?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (permissionCode: string) => boolean;
  hasRole: (...roles: string[]) => boolean;
  refreshUser: () => Promise<void>;
  clearMfaChallenge: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mfaChallenge, setMfaChallenge] = useState<MfaChallenge | null>(null);

  const refreshUser = async () => {
    try {
      const data = await authApi.getMe();

      if (data?.user) {
        setUser(data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  const login = async (credentials: { email: string; password: string }) => {
    setMfaChallenge(null);

    const res = await authApi.login(credentials);

    if (res?.mfaRequired) {
      if (!res.email || !res.tempToken) {
        throw new Error('Invalid MFA challenge response.');
      }

      setUser(null);
      setMfaChallenge({
        email: res.email,
        tempToken: res.tempToken
      });

      return { mfaRequired: true };
    }

    if (!res?.user) {
      throw new Error('Login did not return a valid user session.');
    }

    setUser(res.user);
    return { mfaRequired: false };
  };

  const loginWithSecurityKey = async (email: string) => {
    setMfaChallenge(null);
    setUser(null);

    const normalizedEmail = email.trim().toLowerCase();

    // Request a fresh authentication challenge from the backend.
    const options = await authApi.getWebAuthnAuthenticationOptions(
      normalizedEmail
    );

    // Ask the browser to authenticate using an enrolled passkey/security key.
    const assertion = await startAuthentication({
  optionsJSON: options
});

    // Verify the browser assertion on the backend.
    const res = await authApi.verifyWebAuthnAuthentication({
  email: normalizedEmail,
  response: assertion
});

    if (res?.mfaRequired) {
      if (!res.email || !res.tempToken) {
        throw new Error('Invalid MFA challenge response.');
      }

      setMfaChallenge({
        email: res.email,
        tempToken: res.tempToken
      });

      return { mfaRequired: true };
    }

    if (!res?.user) {
      throw new Error('Security key authentication did not return a valid user session.');
    }

    setUser(res.user);
    return { mfaRequired: false };
  };

  const verifyEmail = async (payload: { email: string; token: string }) => {
    setUser(null);
    setMfaChallenge(null);

    const res = await authApi.verifyEmail(payload);

    if (res?.mfaRequired) {
      if (!res.email || !res.tempToken) {
        throw new Error('Invalid MFA challenge response.');
      }

      setMfaChallenge({
        email: res.email,
        tempToken: res.tempToken
      });

      return { mfaRequired: true };
    }

    if (!res?.user) {
      throw new Error('Email verification did not return a valid user session.');
    }

    setUser(res.user);

    return { mfaRequired: false };
  };

  const completeMfa = async (code: string, isRecoveryCode = false) => {
    if (!mfaChallenge) {
      throw new Error('No active MFA challenge.');
    }

    const res = await authApi.verifyMfa({
      email: mfaChallenge.email,
      tempToken: mfaChallenge.tempToken,
      code,
      isRecoveryCode
    });

    if (!res?.user) {
      throw new Error('MFA verification did not return a valid user session.');
    }

    setUser(res.user);
    setMfaChallenge(null);
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      setUser(null);
      setMfaChallenge(null);
    }
  };

  const hasPermission = (permissionCode: string): boolean => {
    if (!user?.permissions) return false;
    return user.permissions.includes(permissionCode);
  };

  const hasRole = (...roles: string[]): boolean => {
    if (!user?.roles) return false;
    return user.roles.some(role => roles.includes(role));
  };

  const clearMfaChallenge = () => {
    setMfaChallenge(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        mfaChallenge,
        login,
        loginWithSecurityKey,
        verifyEmail,
        completeMfa,
        logout,
        hasPermission,
        hasRole,
        refreshUser,
        clearMfaChallenge
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
