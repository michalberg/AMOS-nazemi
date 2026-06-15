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
    // PDF prezenční listina čte fonty a logo z public/ za běhu přes
    // fs.readFileSync(process.cwd()/...). Next standalone build (App Hosting)
    // takto čtené soubory netrasuje, takže je sám nezkopíruje – musíme to
    // vynutit, jinak route padá na ENOENT (HTTP 500).
    outputFileTracingIncludes: {
      "/admin/akce/[id]/prezencni-listina": [
        "./public/fonts/**",
        "./public/logo-fakta.png",
      ],
    },
  },
};

export default nextConfig;
