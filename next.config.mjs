/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "faktaoklimatu.cz" },
    ],
  },
  // firebase-admin a CELÝ strom @react-pdf běží jen na serveru a musí být externí.
  // @react-pdf/font je dual-package (CJS index.cjs + ESM index.js); když část stromu
  // Next zabundluje a část se requiruje z node_modules, vzniknou DVĚ instance
  // FontStore – registrovaný font pak render nevidí ("Could not resolve font").
  // Externalizace celého stromu vynutí jedinou kopii.
  experimental: {
    serverComponentsExternalPackages: [
      "firebase-admin",
      "fontkit",
      "@react-pdf/renderer",
      "@react-pdf/font",
      "@react-pdf/layout",
      "@react-pdf/render",
      "@react-pdf/pdfkit",
      "@react-pdf/primitives",
      "@react-pdf/fns",
      "@react-pdf/textkit",
      "@react-pdf/stylesheet",
      "@react-pdf/image",
      "@react-pdf/png-js",
      "@react-pdf/types",
    ],
  },
};

export default nextConfig;
