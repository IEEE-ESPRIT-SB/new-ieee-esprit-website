This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load fonts.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Brand

The design follows the IEEE Brand Identity Guidelines (Q1 2025) in the branch's
own dark style. Brand tokens (IEEE Blue primary, IEEE Red secondary, fonts) are
defined once in `src/app/design-system.css`.

The site uses **Formata** everywhere except paragraphs, which use **Montserrat**
(self-hosted from `src/assets/fonts/`). Formata is a licensed font and is not
committed. Place the licensed web files at
`public/fonts/formata/Formata-Regular.woff2`, `Formata-Medium.woff2` and
`Formata-Bold.woff2`. Until then Formata text falls back to Montserrat.

## Deployment

This project is configured for static export (`output: 'export'`) and deployed via FTP through GitHub Actions (`.github/workflows/ftp-deploy.yml`).
