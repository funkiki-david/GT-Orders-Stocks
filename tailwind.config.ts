import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        page: '#F3F4F6',
        card: '#FFFFFF',
        header: '#F4F6F8',
        border: '#D7DCE2',
        primaryText: '#1F2937',
        secondaryText: '#4B5563',
        helperText: '#6B7280',
        primaryButton: '#1F4E79',
        secondaryButton: '#E8EEF5',
        successBg: '#E6F4EA',
        successText: '#137333',
        warningBg: '#FFF4E5',
        warningText: '#8A5A00',
        accentBg: '#EAF3FB',
        accentText: '#1F4E79',
      },
      fontFamily: {
        title: ['"IBM Plex Sans"', '"Segoe UI"', 'sans-serif'],
        body: ['"IBM Plex Sans"', '"Segoe UI"', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 30px rgba(15, 23, 42, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
