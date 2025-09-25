import React, { useState, useMemo } from 'react';
import type { GitHubRepository } from '../types/github';
import { TopicManager } from './TopicManager';

interface RepositoryTableProps {
  repositories: GitHubRepository[];
  isLoading: boolean;
  error: string | null;
  onTopicFilter: (topic: string | 'no-topics' | undefined) => void;
  currentTopicFilter: string | 'no-topics' | undefined;
  onRepositoryUpdate?: (updatedRepo: GitHubRepository) => void;
  pagination: {
    currentPage: number;
    perPage: number;
  };
  onPageChange: (page: number) => void;
  onPageSizeChange: (perPage: number) => void;
}

type SortField = 'name' | 'stargazers_count' | 'forks_count' | 'pushed_at' | 'language';
type SortDirection = 'asc' | 'desc';

export const RepositoryTable: React.FC<RepositoryTableProps> = ({
  repositories,
  isLoading,
  error,
  onTopicFilter,
  currentTopicFilter,
  onRepositoryUpdate,
  pagination,
  onPageChange,
  onPageSizeChange,
}) => {
  const [sortField, setSortField] = useState<SortField>('pushed_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localRepositories, setLocalRepositories] = useState<GitHubRepository[]>(repositories);

  // Update local repositories when prop changes
  React.useEffect(() => {
    setLocalRepositories(repositories);
  }, [repositories]);

  const handleTopicsUpdated = (repoId: number, newTopics: string[]) => {
    const updatedRepositories = localRepositories.map(repo => 
      repo.id === repoId ? { ...repo, topics: newTopics } : repo
    );
    setLocalRepositories(updatedRepositories);
    
    // Notify parent component if callback is provided
    if (onRepositoryUpdate) {
      const updatedRepo = updatedRepositories.find(repo => repo.id === repoId);
      if (updatedRepo) {
        onRepositoryUpdate(updatedRepo);
      }
    }
  };

  const handleTopicError = (error: string) => {
    setErrorMessage(error);
    // Clear error after 5 seconds
    setTimeout(() => setErrorMessage(null), 5000);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // For server-side pagination, we display repositories as-is (already sorted by GitHub API)
  // Client-side sorting is disabled when using server-side pagination
  const displayedRepositories = useMemo(() => {
    // If we have filtered results (topic filters), apply client-side sorting
    if (currentTopicFilter) {
      return [...localRepositories].sort((a, b) => {
        let aValue: string | number | null = a[sortField];
        let bValue: string | number | null = b[sortField];

        if (sortField === 'pushed_at') {
          aValue = new Date(aValue as string).getTime();
          bValue = new Date(bValue as string).getTime();
        } else if (typeof aValue === 'string') {
          aValue = aValue.toLowerCase();
          bValue = (bValue as string)?.toLowerCase() || '';
        } else {
          // Handle null values
          aValue = aValue || '';
          bValue = bValue || '';
        }

        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
        return 0;
      });
    }
    
    // For normal pagination, repositories are already sorted by the API
    return localRepositories;
  }, [localRepositories, sortField, sortDirection, currentTopicFilter]);

  const handlePageSizeChange = (newPageSize: number) => {
    onPageSizeChange(newPageSize);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return '1 day ago';
    if (diffDays < 30) return `${diffDays} days ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  const SortButton: React.FC<{ field: SortField; children: React.ReactNode }> = ({ field, children }) => (
    <button
      onClick={() => handleSort(field)}
      className={`sort-button ${sortField === field ? 'active' : ''}`}
      aria-label={`Sort by ${field}`}
    >
      {children}
      <span className="sort-indicator">
        {sortField === field && (
          <span className={`arrow ${sortDirection}`}>
            {sortDirection === 'asc' ? '↑' : '↓'}
          </span>
        )}
      </span>
    </button>
  );

  if (error) {
    return (
      <div className="table-container">
        <div className="error-state">
          <div className="error-icon">⚠️</div>
          <h3>Error Loading Repositories</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="table-container">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading repositories...</p>
        </div>
      </div>
    );
  }

  if (repositories.length === 0) {
    return (
      <div className="table-container">
        <div className="empty-state">
          <div className="empty-icon">📁</div>
          <h3>No Repositories Found</h3>
          <p>Try searching for a different user or organization.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="table-container">
      <div className="table-header">
        <div className="header-content">
          <h2>Repositories</h2>
          <div className="page-size-selector">
            <label htmlFor="page-size">Show:</label>
            <select
              id="page-size"
              value={pagination.perPage}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="page-size-select"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>per page</span>
          </div>
        </div>
        <div className="filter-controls">
          <div className="topic-filters">
            <button
              onClick={() => onTopicFilter('no-topics')}
              className={`filter-button ${currentTopicFilter === 'no-topics' ? 'active' : ''}`}
              title="Show repositories without topics"
            >
              Only show repositories without topics
            </button>
            {currentTopicFilter && (
              <button 
                onClick={() => onTopicFilter(undefined)}
                className="clear-filter-button"
                aria-label="Clear topic filter"
              >
                ✕ Clear filter
              </button>
            )}
          </div>
          {currentTopicFilter && (
            <div className="filter-status">
              <span className="filter-label">
                {currentTopicFilter === 'no-topics' 
                  ? 'Showing repositories without topics' 
                  : `Filtered by topic: "${currentTopicFilter}"`}
              </span>
            </div>
          )}
        </div>
      </div>
      
      {errorMessage && (
        <div className="error-banner">
          <div className="error-content">
            <span className="error-text">⚠️ {errorMessage}</span>
            <button 
              onClick={() => setErrorMessage(null)}
              className="error-dismiss"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      
      <div className="table-wrapper">
        <table className="repository-table">
          <thead>
            <tr>
              <th>
                <SortButton field="name">Repository</SortButton>
              </th>
              <th>Description</th>
              <th>
                <SortButton field="language">Language</SortButton>
              </th>
              <th>
                <SortButton field="stargazers_count">Stars</SortButton>
              </th>
              <th>
                <SortButton field="forks_count">Forks</SortButton>
              </th>
              <th>Topics</th>
              <th>
                <SortButton field="pushed_at">Last Updated</SortButton>
              </th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayedRepositories.map((repo) => (
              <tr key={repo.id}>
                <td className="repo-name-cell">
                  <div className="repo-name-content">
                    <span className={`visibility-badge ${repo.private ? 'private' : 'public'}`}>
                      {repo.private ? '🔒' : '🌐'}
                    </span>
                    <a
                      href={repo.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="repo-link"
                    >
                      {repo.name}
                    </a>
                    {repo.archived && (
                      <span className="archived-badge">📦 Archived</span>
                    )}
                    {repo.fork && (
                      <span className="fork-badge">🍴 Fork</span>
                    )}
                  </div>
                </td>
                <td className="description-cell">
                  <span className="description-text">
                    {repo.description || 'No description'}
                  </span>
                </td>
                <td className="language-cell">
                  {repo.language ? (
                    <span className="language-badge">{repo.language}</span>
                  ) : (
                    <span className="no-language">—</span>
                  )}
                </td>
                <td className="stats-cell">
                  <span className="stat-value">
                    ⭐ {formatNumber(repo.stargazers_count)}
                  </span>
                </td>
                <td className="stats-cell">
                  <span className="stat-value">
                    🍴 {formatNumber(repo.forks_count)}
                  </span>
                </td>
                <td className="topics-cell">
                  <TopicManager
                    repositoryName={repo.name}
                    repositoryOwner={repo.owner.login}
                    currentTopics={repo.topics}
                    onTopicsUpdated={(newTopics) => handleTopicsUpdated(repo.id, newTopics)}
                    onError={handleTopicError}
                    setTopicFilter={onTopicFilter}
                  />
                </td>
                <td className="date-cell">
                  <span className="date-text">
                    {formatDate(repo.pushed_at)}
                  </span>
                </td>
                <td className="actions-cell">
                  <a
                    href={repo.html_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="action-button"
                    aria-label={`Open ${repo.name} in new tab`}
                  >
                    🔗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <button
          onClick={() => onPageChange(Math.max(1, pagination.currentPage - 1))}
          disabled={pagination.currentPage === 1}
          className="pagination-button"
          aria-label="Previous page"
        >
          ← Previous
        </button>
        
        <div className="pagination-info">
          <span>
            Page {pagination.currentPage}
          </span>
        </div>
        
        <button
          onClick={() => onPageChange(pagination.currentPage + 1)}
          disabled={false}
          className="pagination-button"
          aria-label="Next page"
        >
          Next →
        </button>
      </div>

      <style>{`
        .table-container {
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
          overflow: hidden;
          margin: 1rem 0;
        }

        .table-header {
          padding: 1.5rem 2rem;
          border-bottom: 1px solid #e5e7eb;
          background: #f9fafb;
        }

        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 1rem;
        }

        .table-header h2 {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #111827;
        }

        .page-size-selector {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.875rem;
          color: #374151;
        }

        .page-size-select {
          padding: 0.375rem 0.75rem;
          border: 1px solid #d1d5db;
          border-radius: 0.375rem;
          background: white;
          color: #374151;
          font-size: 0.875rem;
          cursor: pointer;
          transition: border-color 0.2s;
        }

        .page-size-select:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .page-size-select:hover {
          border-color: #9ca3af;
        }

        .filter-bar {
          padding: 1rem 0 0 0;
          border-top: 1px solid #e5e7eb;
          margin-top: 1rem;
        }

        .filter-info {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .filter-label {
          color: #374151;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .clear-filter-button {
          background: #ef4444;
          color: white;
          border: none;
          padding: 0.25rem 0.75rem;
          border-radius: 0.375rem;
          font-size: 0.75rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }

        .clear-filter-button:hover {
          background: #dc2626;
        }

        .filter-controls {
          padding: 1rem 0 0 0;
          border-top: 1px solid #e5e7eb;
          margin-top: 1rem;
        }

        .topic-filters {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 0.5rem;
        }

        .filter-button {
          background: lightgray;
          color: darkgray;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 0.375rem;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .filter-button:hover {
          background: #2563eb;
          transform: translateY(-1px);
        }

        .filter-button.active {
          background: #1d4ed8;
          color: white;
          box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3);
        }

        .filter-status {
          margin-top: 0.5rem;
        }

        .error-banner {
          background: #fef2f2;
          border-left: 4px solid #ef4444;
          padding: 1rem 2rem;
          border-bottom: 1px solid #e5e7eb;
        }

        .error-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 1rem;
        }

        .error-text {
          color: #dc2626;
          font-size: 0.875rem;
          font-weight: 500;
        }

        .error-dismiss {
          background: none;
          border: none;
          color: #dc2626;
          cursor: pointer;
          padding: 0.25rem;
          border-radius: 0.25rem;
          font-size: 1rem;
          line-height: 1;
          transition: background 0.2s;
        }

        .error-dismiss:hover {
          background: #fee2e2;
        }

        .table-wrapper {
          overflow-x: auto;
        }

        .repository-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.875rem;
        }

        .repository-table th {
          background: #f9fafb;
          padding: 0.75rem 1rem;
          text-align: left;
          font-weight: 600;
          color: #374151;
          border-bottom: 1px solid #e5e7eb;
          white-space: nowrap;
        }

        .repository-table td {
          padding: 1rem;
          border-bottom: 1px solid #f3f4f6;
          vertical-align: top;
        }

        .repository-table tr:hover {
          background: #f9fafb;
        }

        .sort-button {
          background: none;
          border: none;
          padding: 0;
          font: inherit;
          color: inherit;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-weight: 600;
          transition: color 0.2s;
        }

        .sort-button:hover {
          color: #3b82f6;
        }

        .sort-button.active {
          color: #3b82f6;
        }

        .sort-indicator {
          display: inline-flex;
          align-items: center;
          min-width: 1rem;
        }

        .arrow {
          font-size: 0.75rem;
          font-weight: bold;
        }

        .repo-name-cell {
          min-width: 200px;
        }

        .repo-name-content {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-wrap: wrap;
        }

        .visibility-badge {
          font-size: 0.75rem;
        }

        .repo-link {
          color: #3b82f6;
          text-decoration: none;
          font-weight: 500;
          transition: color 0.2s;
        }

        .repo-link:hover {
          color: #1d4ed8;
          text-decoration: underline;
        }

        .archived-badge {
          background: #fef3c7;
          color: #92400e;
          padding: 0.125rem 0.375rem;
          border-radius: 0.375rem;
          font-size: 0.75rem;
          font-weight: 500;
        }
        .fork-badge {
          background: #e0f2fe;
          color: #0369a1;
          padding: 0.125rem 0.375rem;
          border-radius: 0.375rem;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .description-cell {
          max-width: 300px;
        }

        .description-text {
          color: #6b7280;
          line-height: 1.4;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .language-cell {
          min-width: 100px;
        }

        .language-badge {
          background: #dbeafe;
          color: #1e40af;
          padding: 0.25rem 0.5rem;
          border-radius: 0.375rem;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .no-language {
          color: #9ca3af;
        }

        .stats-cell {
          min-width: 80px;
          text-align: center;
        }

        .stat-value {
          color: #374151;
          font-weight: 500;
        }

        .topics-cell {
          max-width: 200px;
        }

        .topics-container {
          display: flex;
          flex-wrap: wrap;
          gap: 0.25rem;
        }

        .topic-tag {
          background: #f3f4f6;
          color: #374151;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 500;
          border: none;
          cursor: default;
        }

        .topic-tag.clickable {
          cursor: pointer;
          transition: all 0.2s;
        }

        .topic-tag.clickable:hover {
          background: #e5e7eb;
          transform: translateY(-1px);
        }

        .topic-tag.clickable.active {
          background: #3b82f6;
          color: white;
        }

        .topic-more {
          background: #e5e7eb;
          color: #6b7280;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 500;
        }

        .no-topics {
          color: #9ca3af;
          font-size: 0.75rem;
          background: none;
          border: none;
          cursor: default;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
        }

        .no-topics.clickable {
          cursor: pointer;
          transition: all 0.2s;
          background: #f9fafb;
        }

        .no-topics.clickable:hover {
          background: #f3f4f6;
          color: #6b7280;
          transform: translateY(-1px);
        }

        .no-topics.clickable.active {
          background: #3b82f6;
          color: white;
        }

        .date-cell {
          min-width: 120px;
        }

        .date-text {
          color: #6b7280;
        }

        .actions-cell {
          width: 60px;
          text-align: center;
        }

        .action-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 2rem;
          height: 2rem;
          border-radius: 0.375rem;
          background: #f3f4f6;
          color: #374151;
          text-decoration: none;
          transition: all 0.2s;
        }

        .action-button:hover {
          background: #e5e7eb;
          transform: translateY(-1px);
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 1rem 2rem;
          border-top: 1px solid #e5e7eb;
          background: #f9fafb;
        }

        .pagination-button {
          background: #3b82f6;
          color: white;
          border: none;
          padding: 0.5rem 1rem;
          border-radius: 0.375rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }

        .pagination-button:hover:not(:disabled) {
          background: #2563eb;
        }

        .pagination-button:disabled {
          background: #d1d5db;
          color: #9ca3af;
          cursor: not-allowed;
        }

        .pagination-info {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
        }

        .pagination-details {
          font-size: 0.75rem;
          color: #6b7280;
        }

        .loading-state,
        .error-state,
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 3rem 2rem;
          text-align: center;
        }

        .spinner {
          width: 2rem;
          height: 2rem;
          border: 3px solid #e5e7eb;
          border-top: 3px solid #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 1rem;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .error-icon,
        .empty-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }

        .loading-state p,
        .error-state p,
        .empty-state p {
          color: #6b7280;
          margin: 0.5rem 0 0 0;
        }

        .error-state h3,
        .empty-state h3 {
          color: #374151;
          margin: 0 0 0.5rem 0;
          font-size: 1.125rem;
          font-weight: 600;
        }

        @media (max-width: 768px) {
          .table-header {
            padding: 1rem;
          }

          .header-content {
            flex-direction: column;
            align-items: flex-start;
          }

          .page-size-selector {
            align-self: flex-end;
          }

          .repository-table th,
          .repository-table td {
            padding: 0.5rem;
          }

          .pagination {
            padding: 1rem;
            flex-direction: column;
            gap: 1rem;
          }

          .pagination-info {
            order: -1;
          }

          .description-cell {
            max-width: 200px;
          }

          .topics-cell {
            max-width: 150px;
          }
        }
      `}</style>
    </div>
  );
};
