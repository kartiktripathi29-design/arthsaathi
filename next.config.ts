import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: [
    '@prisma/client',
    '@napi-rs/canvas',
    'pdfjs-dist',
  ],
  // Expose Vercel's deploy type ('production' | 'preview' | 'development') to client code, so
  // src/lib/phase.ts can turn staging-only features on for preview deploys. Inlined at build time;
  // unset locally, which phase.ts treats as "not staging".
  env: {
    NEXT_PUBLIC_DEPLOY_ENV: process.env.VERCEL_ENV ?? '',
  },
};

export default nextConfig;
