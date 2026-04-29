import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // You can define custom enterprise brand colors here in the future
        brand: {
          light: '#3b82f6',
          DEFAULT: '#2563eb',
          dark: '#1d4ed8',
        }
      },
    },
  },
  plugins: [
    // Typography plugin is strictly required for styling ReactMarkdown outputs (prose)
    require('@tailwindcss/typography'),
  ],
};

export default config;