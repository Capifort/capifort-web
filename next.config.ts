import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // In development the event stream passes through this server, and compression would hold it back
  compress: process.env.NODE_ENV === 'production',
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  async rewrites() {
    const apiTarget = process.env.DEV_API_PROXY || 'https://prod-api.capifort.com'
    return [
      {
        source: '/api/:path*',
        destination: `${apiTarget}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
