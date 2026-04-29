import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

// Optimize Inter font loading for crisp enterprise typography
const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'FIFA Agent AI | Exam Simulator',
  description: 'Enterprise Corrective RAG system for FIFA rules document analysis.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Clean HTML structure tailored for our app
    <html lang="en" className="antialiased">
      <body className={`${inter.className} h-screen w-full overflow-hidden bg-white text-gray-900`}>
        {children}
      </body>
    </html>
  );
}