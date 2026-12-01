import type { Metadata } from 'next';
import { IBM_Plex_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/auth-context';
import { AppFooter } from '@/components/app-footer';
import { Toaster } from '@/components/ui/toaster';

const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-body',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SkillMap — Interactive Knowledge Graphs & Study Studio',
  description:
    'Turn any topic or uploaded study document into an interactive 2D/3D knowledge graph, prerequisite roadmap, and AI-evaluated quiz.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plexSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body suppressHydrationWarning>
        <AuthProvider>
          {children}
          <AppFooter />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
