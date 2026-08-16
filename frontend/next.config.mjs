/** @type {import('next').NextConfig} */

// 后端 API 地址（本地开发默认 5000 端口，可在 .env.local 中通过 BACKEND_API_URL 覆盖）
const backendUrl = process.env.BACKEND_API_URL ?? 'http://localhost:5000';

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        // 将 /api/v1/* 代理到后端，避免浏览器跨域（CORS）问题
        source: '/api/v1/:path*',
        destination: `${backendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
