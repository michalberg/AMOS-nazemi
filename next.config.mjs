/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "faktaoklimatu.cz" },
    ],
  },
  // @react-pdf/renderer a firebase-admin běží jen na serveru
  experimental: {
    serverComponentsExternalPackages: ["@react-pdf/renderer", "firebase-admin"],
  },
};

export default nextConfig;
