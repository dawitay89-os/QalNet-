/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {
    root: require('path').join(__dirname, '..', '..'),
  },
  reactStrictMode: true,
  images: { remotePatterns: [{ hostname: '**' }] },
  productionBrowserSourceMaps: false,
  experimental: {
    optimizePackageImports: ['framer-motion', 'react', 'react-dom'],
  },
  compress: true,

  async rewrites() {
    const backendUrl =
      process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};
module.exports = nextConfig;
