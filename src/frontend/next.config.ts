import type { NextConfig } from "next";

const nextConfig: NextConfig = {
 // Enable static export for client-only deployment

  output: (process.env.NEXT_OUTPUT_MODE as "export" | "standalone") || "export",
  
  // Disable image optimization for static export
  images: {
    unoptimized: true,
  },
  
  // TypeScript configuration
  typescript: {
    // Dangerously allow production builds to successfully complete even if your project has type errors
    // We handle type checking in CI separately for better control
    ignoreBuildErrors: false,
  },
  
  // ESLint configuration  
  eslint: {
    // Only run ESLint on specific directories during builds
    dirs: ['pages', 'components', 'lib', 'src'],
  },
  
  // Environment variables available to the client
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
    NEXT_PUBLIC_ENVIRONMENT: process.env.NEXT_PUBLIC_ENVIRONMENT,
    NEXT_PUBLIC_BUILD_ID: process.env.NEXT_PUBLIC_BUILD_ID,
    NEXT_PUBLIC_BUILD_NUMBER: process.env.NEXT_PUBLIC_BUILD_NUMBER,
  },

    // Optional: Configure base path if deploying to subdirectory
    // basePath: '',
    
    // Optional: Configure asset prefix for CDN
    // assetPrefix: '',
};

module.exports = nextConfig;