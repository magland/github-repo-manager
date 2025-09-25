# GitHub Repository Manager

A simple React application for browsing GitHub repositories with a modern interface.

## Features

- Browse repositories by username or organization
- View repository details including:
  - Description, language, and topics
  - Star and fork counts
  - Active/Archived status
  - Last updated date
- Sort and filter repositories
- Direct links to GitHub repos
- Responsive design for desktop and mobile

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open `http://localhost:5173` in your browser

## Authentication

1. Get a GitHub Personal Access Token from [GitHub Settings](https://github.com/settings/tokens/new?scopes=repo,read:org)
2. Required scopes:
   - `repo` (for private repositories)
   - `read:org` (for organization repositories)
3. Enter the token in the app's login screen

## Tech Stack

- React + TypeScript
- Material-UI
- Octokit.js for GitHub API
- Vite

## License

MIT License
