import type { Metadata } from 'next';
import { config } from '@fortawesome/fontawesome-svg-core';
import '@fortawesome/fontawesome-svg-core/styles.css';
import { themeInitScript } from '@/lib/theme';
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
        {children}
      </body>
    </html>
  );
}
