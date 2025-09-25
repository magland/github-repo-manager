import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Container,
  Box,
  Button,
  Avatar,
  Chip,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  GitHub as GitHubIcon,
  Logout as LogoutIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import type { GitHubUser } from '../types/github';

interface LayoutProps {
  children: React.ReactNode;
  user: GitHubUser | null;
  onLogout: () => void;
  onOpenSettings: () => void;
}

export const Layout: React.FC<LayoutProps> = ({
  children,
  user,
  onLogout,
  onOpenSettings,
}) => {
  return (
    <Box sx={{ flexGrow: 1, minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={1}>
        <Toolbar>
          <GitHubIcon sx={{ mr: 2 }} />
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            GitHub Repository Manager
          </Typography>
          
          {user && (
            <Box display="flex" alignItems="center" gap={2}>
              <Box display="flex" alignItems="center" gap={1}>
                <Avatar
                  src={user.avatar_url}
                  alt={user.login}
                  sx={{ width: 32, height: 32 }}
                />
                <Box>
                  <Typography variant="body2" color="inherit">
                    {user.name || user.login}
                  </Typography>
                  <Chip
                    label={user.type}
                    size="small"
                    variant="outlined"
                    sx={{ 
                      color: 'inherit', 
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                      fontSize: '0.7rem',
                      height: 20,
                    }}
                  />
                </Box>
              </Box>
              
              <Tooltip title="Settings">
                <IconButton
                  color="inherit"
                  onClick={onOpenSettings}
                  size="small"
                >
                  <SettingsIcon />
                </IconButton>
              </Tooltip>
              
              <Tooltip title="Logout">
                <IconButton
                  color="inherit"
                  onClick={onLogout}
                  size="small"
                >
                  <LogoutIcon />
                </IconButton>
              </Tooltip>
            </Box>
          )}
          
          {!user && (
            <Button
              color="inherit"
              onClick={onOpenSettings}
              startIcon={<SettingsIcon />}
            >
              Login
            </Button>
          )}
        </Toolbar>
      </AppBar>
      
      <Container maxWidth="xl" sx={{ py: 4 }}>
        {children}
      </Container>
    </Box>
  );
};
