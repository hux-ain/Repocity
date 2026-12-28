import type { Metadata } from 'next';
import { Suspense } from 'react';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import { themeInitScript } from '@/lib/theme';
import { AuthProvider } from '@/lib/auth';
import { LoginNotice } from '@/components/auth/LoginNotice';
import './globals.css';

// Font Awesome ki CSS upar import ho chuki hai, dobara mat jodo
config.autoAddCss = false;

export const metadata: Metadata = {
  title: 'RepoCity',
  description: 'Explore any GitHub repository as a 3D city with AI file summaries.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* Page dikhne se pehle sahi theme lagao */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <AuthProvider>
          {children}
          <Suspense fallback={null}>
            <LoginNotice />
          </Suspense>
        </AuthProvider>
      </body>
    </html>
  );
}
