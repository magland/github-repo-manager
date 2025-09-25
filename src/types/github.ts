export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  updated_at: string;
  pushed_at: string;
  created_at: string;
  owner: {
    login: string;
    avatar_url: string;
    type: 'User' | 'Organization';
  };
}

export interface GitHubUser {
  login: string;
  id: number;
  avatar_url: string;
  name: string | null;
  type: 'User' | 'Organization';
  public_repos: number;
}

export interface AuthState {
  token: string | null;
  user: GitHubUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface RepositoryFilters {
  search: string;
  language: string;
  type: 'all' | 'public' | 'private';
  sort: 'updated' | 'created' | 'pushed' | 'full_name';
  direction: 'asc' | 'desc';
}
