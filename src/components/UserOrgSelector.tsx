import React, { useState, useEffect } from 'react';
import {
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
  Typography,
  CircularProgress,
} from '@mui/material';
import { Search as SearchIcon } from '@mui/icons-material';

interface UserOrgSelectorProps {
  onCurrentOwnerTypeChange: (owner: string, type: 'user' | 'org') => void;
  isLoading: boolean;
  currentOwner: string | null;
  currentType: 'user' | 'org' | null;
  error: string | null;
}

export const UserOrgSelector: React.FC<UserOrgSelectorProps> = ({
  onCurrentOwnerTypeChange,
  isLoading,
  currentOwner,
  currentType,
  error,
}) => {
  const [owner, setOwner] = useState(currentOwner || '');
  const [type, setType] = useState<'user' | 'org'>(currentType || 'user');

  // Update local state when props change
  useEffect(() => {
    setOwner(currentOwner || '');
    setType(currentType || 'user');
  }, [currentOwner, currentType]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onCurrentOwnerTypeChange(owner.trim(), type);
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      handleSubmit(event);
    }
  };

  return (
    <Paper elevation={1} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Repository Search
      </Typography>
      
      <Box component="form" onSubmit={handleSubmit}>
        <Box display="flex" gap={2} alignItems="flex-start" flexWrap="wrap">
          <TextField
            label="Username or Organization"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
            error={!!error}
            helperText={error || 'Enter a GitHub username or organization name'}
            sx={{ minWidth: 250, flex: 1 }}
            placeholder="e.g., octocat, microsoft, facebook"
          />
          
          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Type</InputLabel>
            <Select
              value={type}
              label="Type"
              onChange={(e) => setType(e.target.value as 'user' | 'org')}
              disabled={isLoading}
            >
              <MenuItem value="user">User</MenuItem>
              <MenuItem value="org">Organization</MenuItem>
            </Select>
          </FormControl>
          
          <Button
            type="submit"
            variant="contained"
            disabled={isLoading || !owner.trim()}
            startIcon={isLoading ? <CircularProgress size={20} /> : <SearchIcon />}
            sx={{ minHeight: 56 }}
          >
            {isLoading ? 'Searching...' : 'Search'}
          </Button>
        </Box>
        
        {currentOwner && currentType && (
          <Box mt={2}>
            <Typography variant="body2" color="text.secondary">
              Showing repositories for{' '}
              <strong>{currentType === 'org' ? 'organization' : 'user'}</strong>:{' '}
              <strong>{currentOwner}</strong>
            </Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};
