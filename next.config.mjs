/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // firebase-admin musí zůstat externí (nativní/Node závislosti).
  experimental: {
    serverComponentsExternalPackages: ["firebase-admin"],
    // Vzory příloh ZoR (xlsx) čte server z disku – musí být součástí buildu.
    outputFileTracingIncludes: {
      "/admin/zor/**": ["./src/templates/zor/**"],
    },
  },
};

export default nextConfig;
