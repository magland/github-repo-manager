import { useState, useEffect, useCallback } from 'react';
import type { AuthState, GitHubUser } from '../types/github';
import { githubClient, saveToken, getStoredToken, removeStoredToken } from '../utils/github';

export const useGitHubAuth = () => {
  const [authState, setAuthState] = useState<AuthState>({
    token: null,
    user: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  const setLoading = (isLoading: boolean) => {
    setAuthState(prev => ({ ...prev, isLoading }));
  };

  const setError = (error: string | null) => {
    setAuthState(prev => ({ ...prev, error }));
  };

  const setAuthenticated = (token: string, user: GitHubUser) => {
    setAuthState({
      token,
      user,
      isAuthenticated: true,
      isLoading: false,
      error: null,
    });
  };

  const clearAuth = () => {
    setAuthState({
      token: null,
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  };

  const validateAndSetToken = useCallback(async (token: string) => {
    setLoading(true);
    setError(null);

    try {
      githubClient.setToken(token);
      const user = await githubClient.validateToken();
      
      saveToken(token);
      setAuthenticated(token, user);
      
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
      setError(errorMessage);
      githubClient.clearToken();
      removeStoredToken();
      clearAuth();
      return false;
    }
  }, []);

  const login = useCallback(async (token: string) => {
    return await validateAndSetToken(token);
  }, [validateAndSetToken]);

  const logout = useCallback(() => {
    githubClient.clearToken();
    removeStoredToken();
    clearAuth();
  }, []);

  // Check for stored token on mount
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = getStoredToken();
      
      if (storedToken) {
        await validateAndSetToken(storedToken);
      } else {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [validateAndSetToken]);

  return {
    ...authState,
    login,
    logout,
    clearError: () => setError(null),
  };
};
