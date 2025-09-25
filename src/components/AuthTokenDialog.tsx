import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Link,
  CircularProgress,
} from '@mui/material';
import { GitHub as GitHubIcon } from '@mui/icons-material';

interface AuthTokenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (token: string) => Promise<boolean>;
  isLoading: boolean;
  error: string | null;
}

export const AuthTokenDialog: React.FC<AuthTokenDialogProps> = ({
  open,
  onClose,
  onSubmit,
  isLoading,
  error,
}) => {
  const [token, setToken] = useState('');
  const [tokenError, setTokenError] = useState('');

  const validateToken = (value: string): boolean => {
    if (!value.trim()) {
      setTokenError('Token is required');
      return false;
    }
    
    // GitHub personal access tokens start with 'ghp_' (classic) or 'github_pat_' (fine-grained)
    if (!value.startsWith('ghp_') && !value.startsWith('github_pat_')) {
      setTokenError('Invalid token format. GitHub tokens should start with "ghp_" or "github_pat_"');
      return false;
    }
    
    setTokenError('');
    return true;
  };

  const handleSubmit = async () => {
    if (!validateToken(token)) {
      return;
    }

    const success = await onSubmit(token);
    if (success) {
      setToken('');
      setTokenError('');
    }
  };

  const handleTokenChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setToken(value);
    if (tokenError && value.trim()) {
      validateToken(value);
    }
  };

  const handleKeyPress = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && !isLoading) {
      handleSubmit();
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disableEscapeKeyDown={isLoading}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <GitHubIcon />
          GitHub Authentication
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Typography variant="body2" color="text.secondary" paragraph>
          To access GitHub repositories, you need to provide a Personal Access Token.
        </Typography>
        
        <Box mb={2}>
          <Typography variant="body2" color="text.secondary">
            Create a token at:{' '}
            <Link 
              href="https://github.com/settings/tokens/new?scopes=repo,read:org" 
              target="_blank" 
              rel="noopener noreferrer"
            >
              GitHub Settings → Personal Access Tokens
            </Link>
          </Typography>
        </Box>

        <Typography variant="body2" color="text.secondary" paragraph>
          Required scopes:
        </Typography>
        <Box component="ul" sx={{ mt: 0, mb: 2, pl: 2 }}>
          <Typography component="li" variant="body2" color="text.secondary">
            <strong>repo</strong> - for private repositories
          </Typography>
          <Typography component="li" variant="body2" color="text.secondary">
            <strong>read:org</strong> - for organization repositories
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <TextField
          autoFocus
          fullWidth
          label="Personal Access Token"
          type="password"
          value={token}
          onChange={handleTokenChange}
          onKeyPress={handleKeyPress}
          error={!!tokenError}
          helperText={tokenError || 'Your token will be stored securely in your browser'}
          disabled={isLoading}
          placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
        />
      </DialogContent>
      
      <DialogActions>
        <Button 
          onClick={onClose} 
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button 
          onClick={handleSubmit}
          variant="contained"
          disabled={isLoading || !token.trim()}
          startIcon={isLoading ? <CircularProgress size={20} /> : null}
        >
          {isLoading ? 'Validating...' : 'Authenticate'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
