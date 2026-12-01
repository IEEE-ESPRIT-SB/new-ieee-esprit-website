import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    output: 'export',
    // `next build` and `next dev` must not share a directory, otherwise the
    // production build deletes the dev server's manifest and the dev server
    // wipes the export. Dev writes to a throwaway folder instead.
    distDir: process.env.NODE_ENV === 'development' ? '.next-dev' : 'dist',
    images: {
        unoptimized: true,
    },
    assetPrefix: '/',
    // Lets `npm run dev` be opened from other devices on the local Wi-Fi
    // (phones, other laptops). Dev-only; ignored by the static export.
    allowedDevOrigins: ['192.168.0.119'],
    trailingSlash: true,
};

export default nextConfig;
