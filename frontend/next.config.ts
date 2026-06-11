/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
      {
        source: "/reports/:path*",
        destination: "http://localhost:8000/reports/:path*",
      },
    ];
  },
};

export default nextConfig;
