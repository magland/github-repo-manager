import { useCallback, useEffect, useReducer } from 'react';
import type { GitHubRepository } from '../types/github';
import { githubClient } from '../utils/github';

interface RepositoriesState {
  repositories: GitHubRepository[];
  isLoading: boolean;
  error: string | null;
  currentOwner: string | null;
  currentType: 'user' | 'org' | null;
  pagination: {
    currentPage: number;
    perPage: number;
  };
  topicFilter?: string | 'no-topics';
}

const initialPagination = {
  currentPage: 1,
  totalPages: 0,
  totalCount: 0,
  hasNextPage: false,
  hasPreviousPage: false,
  perPage: 10,
};

const STORAGE_KEY = {
  OWNER: 'github_repo_manager_owner',
  TYPE: 'github_repo_manager_type',
};

const getStoredOwner = (): string | null => {
  return localStorage.getItem(STORAGE_KEY.OWNER);
};

const getStoredType = (): 'user' | 'org' | null => {
  const type = localStorage.getItem(STORAGE_KEY.TYPE) as 'user' | 'org' | null;
  return type && (type === 'user' || type === 'org') ? type : null;
};

const storeOwnerAndType = (owner: string | null, type: 'user' | 'org' | null) => {
  if (owner && type) {
    localStorage.setItem(STORAGE_KEY.OWNER, owner);
    localStorage.setItem(STORAGE_KEY.TYPE, type);
  } else {
    localStorage.removeItem(STORAGE_KEY.OWNER);
    localStorage.removeItem(STORAGE_KEY.TYPE);
  }
};

const initialRepositoriesState: RepositoriesState = {
  repositories: [],
  isLoading: false,
  error: null,
  currentOwner: getStoredOwner(),
  currentType: getStoredType(),
  pagination: initialPagination,
};

type RepositoriesAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_REPOSITORIES'; payload: GitHubRepository[] }
  | { type: 'SET_OWNER_TYPE'; payload: { owner: string; type: 'user' | 'org' } }
  | { type: 'SET_PAGINATION'; payload: Partial<RepositoriesState['pagination']> }
  | { type: 'SET_TOPIC_FILTER'; payload?: string | 'no-topics' }
  | { type: 'CLEAR' };

const repositoriesReducer = (state: RepositoriesState, action: RepositoriesAction): RepositoriesState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    case 'SET_REPOSITORIES':
      return { ...state, repositories: action.payload };
    case 'SET_OWNER_TYPE':
      return { ...state, currentOwner: action.payload.owner, currentType: action.payload.type };
    case 'SET_PAGINATION':
      return { ...state, pagination: { ...state.pagination, ...action.payload } };
    case 'SET_TOPIC_FILTER':
      return { ...state, topicFilter: action.payload };
    case 'CLEAR':
      return initialRepositoriesState;
    default:
      return state;
  }
};

export const useRepositories = () => {
  const [state, dispatch] = useReducer(repositoriesReducer, initialRepositoriesState);

  const fetchRepositories = useCallback(async () => {
    const owner = state.currentOwner;
    if (!owner) {
      dispatch({ type: 'SET_ERROR', payload: 'Please enter a username or organization name' });
      return;
    }
    const type = state.currentType || undefined;
    if (!type) {
      dispatch({ type: 'SET_ERROR', payload: 'Please select user or organization' });
      return;
    }

    dispatch({ type: 'SET_LOADING', payload: true });
    dispatch({ type: 'SET_ERROR', payload: null });

    try {
      if (state.topicFilter) {
        const repos = await githubClient.searchRepositoriesByTopic(owner.trim(), state.topicFilter, type);
        dispatch({ type: 'SET_REPOSITORIES', payload: repos });
        dispatch({ type: 'SET_LOADING', payload: false });
        dispatch({ type: 'SET_ERROR', payload: null });
      } else {
        const repos = await githubClient.getRepositories(owner.trim(), type, state.pagination.currentPage, state.pagination.perPage);
        dispatch({ type: 'SET_REPOSITORIES', payload: repos });
        dispatch({ type: 'SET_LOADING', payload: false });
        dispatch({ type: 'SET_ERROR', payload: null });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch repositories';
      dispatch({ type: 'SET_ERROR', payload: errorMessage });
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  }, [state.currentOwner, state.currentType, state.pagination.currentPage, state.pagination.perPage, state.topicFilter]);

  useEffect(() => {
    fetchRepositories();
  }, [fetchRepositories]);

  const goToPage = useCallback(async (page: number) => {
    dispatch({ type: 'SET_PAGINATION', payload: { currentPage: page } });
  }, []);

  const changePageSize = useCallback(async (perPage: number) => {
    dispatch({ type: 'SET_PAGINATION', payload: { perPage, currentPage: 1 } });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: 'SET_ERROR', payload: null });
  }, []);

  const logout = useCallback(() => {
    dispatch({ type: 'CLEAR' });
    storeOwnerAndType(null, null);
  }, []);

  const setTopicFilter = useCallback((topic?: string | 'no-topics') => {
    dispatch({ type: 'SET_TOPIC_FILTER', payload: topic });
  }, []);

  const setCurrentOwnerType = useCallback((owner: string, type: 'user' | 'org') => {
    dispatch({ type: 'SET_OWNER_TYPE', payload: { owner, type } });
    dispatch({ type: 'SET_PAGINATION', payload: { currentPage: 1 } });
    storeOwnerAndType(owner, type);
  }, []);

  return {
    ...state,
    goToPage,
    changePageSize,
    clearError,
    logout,
    setTopicFilter,
    setCurrentOwnerType
  };
};
