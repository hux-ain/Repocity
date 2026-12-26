import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RepoCity',
  description: 'Explore any GitHub repository as a 3D city with AI file summaries.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}