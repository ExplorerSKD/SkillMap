import "./globals.css";
import { AuthProvider } from "@/context/auth-context";
import AppFooter from "@/components/AppFooter"; // create if missing
import { Toaster } from "@/components/ui/toaster";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
          <AppFooter />
          <Toaster />
        </AuthProvider>
      </body>
    </html>
  );
}
