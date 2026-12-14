import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FitCoach | Beast Mode Training Platform',
  description: 'Elite trainer-client fitness platform. Train smarter. Not harder.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body style={{ background: '#080808', margin: 0, padding: 0 }}>
        <div className="min-h-screen" style={{ background: '#080808' }}>
          {children}
        </div>
      </body>
    </html>
  );
}
