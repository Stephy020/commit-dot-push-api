# commit.push Backend API

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your:
- MongoDB connection string
- GitHub OAuth credentials (create at https://github.com/settings/applications/new)
- JWT secret

3. Generate Prisma client:
```bash
npx prisma generate
```

4. Start the development server:
```bash
npm run start:dev
```

API will run on http://localhost:3001

## Environment Variables

See `.env.example` for required variables.

### GitHub OAuth Setup

1. Go to https://github.com/settings/applications/new
2. Set:
   - Application name: `commit.push (local)`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3001/auth/github/callback`
3. Copy Client ID and Client Secret to `.env`
