import React, { useCallback, useMemo, useState } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box, Typography, Alert } from '@mui/material';
import { Layout } from './components/Layout';
import { AuthTokenDialog } from './components/AuthTokenDialog';
import { UserOrgSelector } from './components/UserOrgSelector';
import { RepositoryTable } from './components/RepositoryTable';
import { useGitHubAuth } from './hooks/useGitHubAuth';
import { useRepositories } from './hooks/useRepositories';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
  },
});

function App() {
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const auth = useGitHubAuth();
  const repositories = useRepositories();

  const handleOpenAuthDialog = useCallback(() => {
    setAuthDialogOpen(true);
  }, []);

  const handleCloseAuthDialog = useCallback(() => {
    if (auth.isAuthenticated) {
      setAuthDialogOpen(false);
    }
  }, [auth.isAuthenticated]);

  const handleLogin = useMemo(() => (async (token: string) => {
    const success = await auth.login(token);
    if (success) {
      setAuthDialogOpen(false);
    }
    return success;
  }), [auth]);

  const handleLogout = useCallback(() => {
    auth.logout();
    repositories.logout();
  }, [auth, repositories]);

  const handleTopicFilter = useCallback((topic: string | 'no-topics' | undefined) => {
    repositories.setTopicFilter(topic);
  }, [repositories]);

  // Show auth dialog if not authenticated and not loading
  React.useEffect(() => {
    if (!auth.isAuthenticated && !auth.isLoading) {
      setAuthDialogOpen(true);
    }
  }, [auth.isAuthenticated, auth.isLoading]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Layout
        user={auth.user}
        onLogout={handleLogout}
        onOpenSettings={handleOpenAuthDialog}
      >
        {auth.isLoading ? (
          <Box textAlign="center" py={8}>
            <Typography variant="h6" color="text.secondary">
              Loading...
            </Typography>
          </Box>
        ) : auth.isAuthenticated ? (
          <>
            <UserOrgSelector
              onCurrentOwnerTypeChange={repositories.setCurrentOwnerType}
              isLoading={repositories.isLoading}
              currentOwner={repositories.currentOwner}
              currentType={repositories.currentType}
              error={repositories.error}
            />
            
            <RepositoryTable
              repositories={repositories.repositories}
              isLoading={repositories.isLoading}
              error={repositories.error}
              onTopicFilter={handleTopicFilter}
              currentTopicFilter={repositories.topicFilter}
              pagination={repositories.pagination}
              onPageChange={repositories.goToPage}
              onPageSizeChange={repositories.changePageSize}
            />
          </>
        ) : (
          <Box textAlign="center" py={8}>
            <Typography variant="h4" gutterBottom>
              Welcome to GitHub Repository Manager
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Please authenticate with your GitHub Personal Access Token to get started.
            </Typography>
            {auth.error && (
              <Alert severity="error" sx={{ mt: 2, maxWidth: 600, mx: 'auto' }}>
                {auth.error}
              </Alert>
            )}
          </Box>
        )}
      </Layout>

      <AuthTokenDialog
        open={authDialogOpen}
        onClose={handleCloseAuthDialog}
        onSubmit={handleLogin}
        isLoading={auth.isLoading}
        error={auth.error}
      />
    </ThemeProvider>
  );
}

export default App;
