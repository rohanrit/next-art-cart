# Next Art Cart

A Next.js App Router application set up for deployment from Git to Vercel.

## Run locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Routes and layouts live in
`app/`, and static assets live in `public/`.

## Verify a production build

```bash
npm run lint
npm run build
npm run start
```

## Deploy to Vercel from Git

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the detected Next.js framework settings and add any required environment
   variables in the Vercel project settings.
4. Deploy. Vercel will build the project and create deployments for later pushes.

Local `.env` files are ignored by Git. Add required variables to Vercel separately;
never commit secrets.
