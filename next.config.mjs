/** @type {import('next').NextConfig} */
const nextConfig = {
  // imagen autónoma: el Dockerfile copia .next/standalone y corre server.js
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["playwright-core"],
  outputFileTracingIncludes: {
    "/api/carnet/**": ["./node_modules/playwright-core/**/*"],
  },
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  // evita que Turbopack infiera la raíz desde un lockfile del directorio padre
  turbopack: { root: process.cwd() },
  allowedDevOrigins: process.env.LAN_IP ? [process.env.LAN_IP] : undefined,
};

export default nextConfig;
