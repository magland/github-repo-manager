import React, { useState } from 'react';
import { githubClient } from '../utils/github';

interface TopicManagerProps {
  repositoryName: string;
  repositoryOwner: string;
  currentTopics: string[];
  onTopicsUpdated: (newTopics: string[]) => void;
  onError: (error: string) => void;
  setTopicFilter: (topic: string | 'no-topics' | undefined) => void;
}

export const TopicManager: React.FC<TopicManagerProps> = ({
  repositoryName,
  repositoryOwner,
  currentTopics,
  onTopicsUpdated,
  onError,
  setTopicFilter,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAddTopic = async () => {
    if (!newTopic.trim()) return;

    const topicToAdd = newTopic.trim().toLowerCase();
    
    // Validate topic format (GitHub topic rules)
    if (!/^[a-z0-9-]+$/.test(topicToAdd)) {
      onError('Topics can only contain lowercase letters, numbers, and hyphens');
      return;
    }

    if (topicToAdd.length > 50) {
      onError('Topics must be 50 characters or less');
      return;
    }

    if (currentTopics.includes(topicToAdd)) {
      onError('This topic already exists');
      return;
    }

    setIsLoading(true);
    try {
      const updatedTopics = await githubClient.setRepositoryTopics(
        repositoryOwner,
        repositoryName,
        [...currentTopics, topicToAdd]
      );
      onTopicsUpdated(updatedTopics);
      setNewTopic('');
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Failed to add topic');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveTopic = async (topicToRemove: string) => {
    setIsLoading(true);
    try {
      const updatedTopics = await githubClient.setRepositoryTopics(
        repositoryOwner,
        repositoryName,
        currentTopics.filter((topic) => topic !== topicToRemove)
      );
      onTopicsUpdated(updatedTopics);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Failed to remove topic');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAddTopic();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setNewTopic('');
    }
  };

  if (!isEditing) {
    return (
      <div className="topic-manager">
        <div className="topics-display">
          {currentTopics.length > 0 ? (
            currentTopics.map((topic) => (
              <span onClick={() => setTopicFilter(topic)} key={topic} className="topic-tag readonly">
                {topic}
              </span>
            ))
          ) : (
            <span className="no-topics">No topics</span>
          )}
          <button
            onClick={() => setIsEditing(true)}
            className="edit-topics-btn"
            disabled={isLoading}
            title="Edit topics"
            aria-label="Edit topics"
          >
            ✏️
          </button>
        </div>

        <style>{`
          .topic-manager {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
          }

          .topics-display {
            display: flex;
            flex-wrap: wrap;
            gap: 0.25rem;
            align-items: center;
          }

          .topic-tag.readonly {
            background: #f3f4f6;
            color: #374151;
            padding: 0.125rem 0.375rem;
            border-radius: 0.25rem;
            font-size: 0.75rem;
            font-weight: 500;
            border: 1px solid #e5e7eb;
          }

          .edit-topics-btn {
            background: #f3f4f6;
            color: #6b7280;
            border: 1px solid #e5e7eb;
            padding: 0.25rem;
            border-radius: 0.25rem;
            font-size: 0.75rem;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 1.5rem;
            height: 1.5rem;
          }

          .edit-topics-btn:hover:not(:disabled) {
            background: #e5e7eb;
            border-color: #d1d5db;
            transform: translateY(-1px);
          }

          .edit-topics-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .no-topics {
            color: #9ca3af;
            font-size: 0.75rem;
            padding: 0.125rem 0.375rem;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="topic-manager editing">
      <div className="topics-display">
        {currentTopics.map((topic) => (
          <span key={topic} className="topic-tag editable">
            {topic}
            <button
              onClick={() => handleRemoveTopic(topic)}
              className="remove-topic-btn"
              disabled={isLoading}
              title={`Remove topic: ${topic}`}
              aria-label={`Remove topic ${topic}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      
      <div className="add-topic-form">
        <input
          type="text"
          value={newTopic}
          onChange={(e) => setNewTopic(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Enter topic name..."
          className="topic-input"
          disabled={isLoading}
          autoFocus
        />
        <div className="form-actions">
          <button
            onClick={handleAddTopic}
            disabled={!newTopic.trim() || isLoading}
            className="save-btn"
          >
            {isLoading ? '...' : 'Add'}
          </button>
          <button
            onClick={() => {
              setIsEditing(false);
              setNewTopic('');
            }}
            disabled={isLoading}
            className="cancel-btn"
          >
            Close
          </button>
        </div>
      </div>

      <style>{`
        .topic-manager {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .topic-manager.editing {
          background: #f9fafb;
          padding: 0.75rem;
          border-radius: 0.375rem;
          border: 1px solid #e5e7eb;
        }

        .topics-display {
          display: flex;
          flex-wrap: wrap;
          gap: 0.25rem;
          align-items: center;
          margin-bottom: 0.5rem;
        }

        .topic-tag.editable {
          background: #f3f4f6;
          color: #374151;
          padding: 0.125rem 0.375rem;
          border-radius: 0.25rem;
          font-size: 0.75rem;
          font-weight: 500;
          display: flex;
          align-items: center;
          gap: 0.25rem;
          border: 1px solid #e5e7eb;
          transition: all 0.2s;
        }

        .topic-tag.editable:hover {
          background: #e5e7eb;
          border-color: #d1d5db;
        }

        .remove-topic-btn {
          background: none;
          border: none;
          color: #6b7280;
          cursor: pointer;
          padding: 0;
          width: 1rem;
          height: 1rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          font-size: 0.875rem;
          line-height: 1;
          transition: all 0.2s;
        }

        .remove-topic-btn:hover {
          background: #ef4444;
          color: white;
        }

        .remove-topic-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .add-topic-form {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .topic-input {
          padding: 0.5rem;
          border: 1px solid #d1d5db;
          border-radius: 0.375rem;
          font-size: 0.875rem;
          background: white;
          transition: border-color 0.2s;
        }

        .topic-input:focus {
          outline: none;
          border-color: #3b82f6;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }

        .topic-input:disabled {
          background: #f3f4f6;
          cursor: not-allowed;
        }

        .form-actions {
          display: flex;
          gap: 0.5rem;
        }

        .save-btn {
          background: #10b981;
          color: white;
          border: none;
          padding: 0.375rem 0.75rem;
          border-radius: 0.375rem;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
          min-width: 3rem;
        }

        .save-btn:hover:not(:disabled) {
          background: #059669;
        }

        .save-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .cancel-btn {
          background: #6b7280;
          color: white;
          border: none;
          padding: 0.375rem 0.75rem;
          border-radius: 0.375rem;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s;
        }

        .cancel-btn:hover:not(:disabled) {
          background: #4b5563;
        }

        .cancel-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .no-topics {
          color: #9ca3af;
          font-size: 0.75rem;
          padding: 0.125rem 0.375rem;
        }
      `}</style>
    </div>
  );
};
