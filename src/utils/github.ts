import { Octokit } from 'octokit';
import type { GitHubRepository, GitHubUser } from '../types/github';

export interface PaginatedRepositories {
  repositories: GitHubRepository[];
  totalCount: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  currentPage: number;
  totalPages: number;
}

export class GitHubClient {
  private octokit: Octokit | null = null;

  constructor(token?: string) {
    if (token) {
      this.setToken(token);
    }
  }

  setToken(token: string) {
    this.octokit = new Octokit({
      auth: token,
      userAgent: 'github-repo-manager/1.0.0',
    });
  }

  clearToken() {
    this.octokit = null;
  }

  async validateToken(): Promise<GitHubUser> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      const { data } = await this.octokit.rest.users.getAuthenticated();
      return {
        login: data.login,
        id: data.id,
        avatar_url: data.avatar_url,
        name: data.name,
        type: data.type as 'User' | 'Organization',
        public_repos: data.public_repos,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err.status === 401) {
        throw new Error('Invalid or expired token');
      }
      throw new Error(`Failed to validate token: ${err.message || 'Unknown error'}`);
    }
  }

  async getRepositories(
    owner: string,
    type: 'user' | 'org' = 'user',
    page: number = 1,
    perPage: number = 100
  ): Promise<GitHubRepository[]> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      let response;
      
      if (type === 'org') {
        response = await this.octokit.rest.repos.listForOrg({
          org: owner,
          per_page: perPage,
          page,
          sort: 'pushed',
          direction: 'desc',
        });
      } else {
        response = await this.octokit.rest.repos.listForUser({
          username: owner,
          per_page: perPage,
          page,
          sort: 'pushed',
          direction: 'desc',
        });
      }

      return response.data.map((repo: Record<string, unknown>) => {
        const owner = repo.owner as Record<string, unknown>;
        return {
          id: repo.id as number,
          name: repo.name as string,
          full_name: repo.full_name as string,
          description: repo.description as string | null,
          html_url: repo.html_url as string,
          private: repo.private as boolean,
          archived: repo.archived as boolean,
          language: repo.language as string | null,
          stargazers_count: repo.stargazers_count as number,
          forks_count: repo.forks_count as number,
          topics: (repo.topics as string[]) || [],
          updated_at: repo.updated_at as string,
          pushed_at: repo.pushed_at as string,
          created_at: repo.created_at as string,
          owner: {
            login: owner.login as string,
            avatar_url: owner.avatar_url as string,
            type: owner.type as 'User' | 'Organization',
          },
        };
      });
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err.status === 404) {
        throw new Error(`User or organization '${owner}' not found`);
      }
      if (err.status === 403) {
        throw new Error('Rate limit exceeded or insufficient permissions');
      }
      throw new Error(`Failed to fetch repositories: ${err.message || 'Unknown error'}`);
    }
  }

  async getRepositoriesPaginated(
    owner: string,
    type: 'user' | 'org' = 'user',
    page: number = 1,
    perPage: number = 30
  ): Promise<PaginatedRepositories> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      // First, get the user/org info to get total repository count
      let totalCount = 0;
      if (type === 'org') {
        const orgResponse = await this.octokit.rest.orgs.get({ org: owner });
        totalCount = orgResponse.data.public_repos;
      } else {
        const userResponse = await this.octokit.rest.users.getByUsername({ username: owner });
        totalCount = userResponse.data.public_repos;
      }

      // Get repositories for the specific page
      const repositories = await this.getRepositories(owner, type, page, perPage);
      
      const totalPages = Math.ceil(totalCount / perPage);
      
      return {
        repositories,
        totalCount,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        currentPage: page,
        totalPages,
      };
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err.status === 404) {
        throw new Error(`User or organization '${owner}' not found`);
      }
      if (err.status === 403) {
        throw new Error('Rate limit exceeded or insufficient permissions');
      }
      throw new Error(`Failed to fetch repositories: ${err.message || 'Unknown error'}`);
    }
  }

  async getAllRepositories(
    owner: string,
    type: 'user' | 'org' = 'user'
  ): Promise<GitHubRepository[]> {
    const allRepos: GitHubRepository[] = [];
    let page = 1;
    const perPage = 100;

    while (true) {
      const repos = await this.getRepositories(owner, type, page, perPage);
      allRepos.push(...repos);
      
      if (repos.length < perPage) {
        break; // Last page
      }
      
      page++;
    }

    return allRepos;
  }

  async searchRepositoriesByTopic(
    owner: string,
    topic: string,
    type: 'user' | 'org' = 'user'
  ): Promise<GitHubRepository[]> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      const query = `${type}:${owner} topic:${topic}`;
      const allRepos: GitHubRepository[] = [];
      let page = 1;
      const perPage = 100;

      while (true) {
        const response = await this.octokit.rest.search.repos({
          q: query,
          per_page: perPage,
          page,
          sort: 'updated',
          order: 'desc',
        });

        const repos = response.data.items.map((repo: Record<string, unknown>) => {
          const owner = repo.owner as Record<string, unknown>;
          return {
            id: repo.id as number,
            name: repo.name as string,
            full_name: repo.full_name as string,
            description: repo.description as string | null,
            html_url: repo.html_url as string,
            private: repo.private as boolean,
            archived: repo.archived as boolean,
            language: repo.language as string | null,
            stargazers_count: repo.stargazers_count as number,
            forks_count: repo.forks_count as number,
            topics: (repo.topics as string[]) || [],
            updated_at: repo.updated_at as string,
            pushed_at: repo.pushed_at as string,
            created_at: repo.created_at as string,
            owner: {
              login: owner.login as string,
              avatar_url: owner.avatar_url as string,
              type: owner.type as 'User' | 'Organization',
            },
          };
        });

        allRepos.push(...repos);
        
        if (repos.length < perPage) {
          break; // Last page
        }
        
        page++;
      }

      return allRepos;
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err.status === 404) {
        throw new Error(`No repositories found for ${owner} with topic '${topic}'`);
      }
      if (err.status === 403) {
        throw new Error('Rate limit exceeded or insufficient permissions');
      }
      throw new Error(`Failed to search repositories: ${err.message || 'Unknown error'}`);
    }
  }

  async getRepositoriesWithoutTopics(
    owner: string,
    type: 'user' | 'org' = 'user'
  ): Promise<GitHubRepository[]> {
    // Get all repositories and filter for those without topics
    const allRepos = await this.getAllRepositories(owner, type);
    return allRepos.filter(repo => repo.topics.length === 0);
  }

  async updateRepositoryTopics(
    owner: string,
    repo: string,
    topics: string[]
  ): Promise<string[]> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      const response = await this.octokit.rest.repos.replaceAllTopics({
        owner,
        repo,
        names: topics,
      });

      return response.data.names;
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      if (err.status === 404) {
        throw new Error(`Repository '${owner}/${repo}' not found`);
      }
      if (err.status === 403) {
        throw new Error('Insufficient permissions to update repository topics');
      }
      if (err.status === 422) {
        throw new Error('Invalid topic names provided');
      }
      throw new Error(`Failed to update repository topics: ${err.message || 'Unknown error'}`);
    }
  }

  async addRepositoryTopic(
    owner: string,
    repo: string,
    topic: string
  ): Promise<string[]> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      // First get current topics
      const currentRepo = await this.octokit.rest.repos.get({
        owner,
        repo,
      });

      const currentTopics = currentRepo.data.topics || [];
      
      // Add the new topic if it doesn't already exist
      if (!currentTopics.includes(topic)) {
        const updatedTopics = [...currentTopics, topic];
        return await this.updateRepositoryTopics(owner, repo, updatedTopics);
      }

      return currentTopics;
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new Error(`Failed to add topic: ${err.message || 'Unknown error'}`);
    }
  }

  async removeRepositoryTopic(
    owner: string,
    repo: string,
    topic: string
  ): Promise<string[]> {
    if (!this.octokit) {
      throw new Error('No authentication token provided');
    }

    try {
      // First get current topics
      const currentRepo = await this.octokit.rest.repos.get({
        owner,
        repo,
      });

      const currentTopics = currentRepo.data.topics || [];
      
      // Remove the topic if it exists
      const updatedTopics = currentTopics.filter(t => t !== topic);
      return await this.updateRepositoryTopics(owner, repo, updatedTopics);
    } catch (error: unknown) {
      const err = error as { status?: number; message?: string };
      throw new Error(`Failed to remove topic: ${err.message || 'Unknown error'}`);
    }
  }
}

// Token storage utilities
export const TOKEN_STORAGE_KEY = 'github_access_token';

export const saveToken = (token: string): void => {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
};

export const getStoredToken = (): string | null => {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
};

export const removeStoredToken = (): void => {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
};

// Create a singleton instance
export const githubClient = new GitHubClient();
