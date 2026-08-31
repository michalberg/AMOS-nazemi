import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Vizuální styl Fakta o klimatu
        ink: "#343A40", // hlavní text (tmavěšedá)
        muted: "#6C757D", // sekundární text (šedá)
        accent: "#0077B6", // akcentová – nadpisy, zvýraznění
        dark: "#003049", // tmavé pozadí, karty
        surface: "#E8F4F5", // světlé pozadí stránek
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      maxWidth: {
        content: "720px",
      },
    },
  },
  plugins: [],
};

export default config;
