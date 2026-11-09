/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "faktaoklimatu.cz" },
    ],
  },
  // firebase-admin musí zůstat externí (nativní/Node závislosti).
  // @react-pdf NEexternalizujeme: je to dual-package (CJS+ESM) a při externalizaci
  // se ve standalone buildu načítal dvakrát → dvě instance FontStore → render
  // neviděl registrovaný font ("Could not resolve font"). Když ho Next zabundluje,
  // je v server chunku jedna kopie = jedna instance pro registraci i render.
  experimental: {
    serverComponentsExternalPackages: ["firebase-admin"],
    // Vzory příloh ZoR (xlsx) čte server z disku – musí být součástí buildu.
    outputFileTracingIncludes: {
      "/admin/zor/**": ["./src/templates/zor/**"],
    },
  },
};

export default nextConfig;
