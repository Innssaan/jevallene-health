import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import { Shell } from "@/components/Shell";
import { AuthProvider } from "@/lib/auth";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// every page renders behind the client-side login gate, so there is no server shell to validate
export const instant = false;

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Jevallene Health",
  description: "Latihan, makan, skincare, gaya, dan progres glow up dalam satu rencana yang menyesuaikan diri.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Jevallene", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0a0f19" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`dark ${manrope.variable} antialiased`} suppressHydrationWarning>
      <body className="min-h-dvh">
        <AuthProvider>
          <StoreProvider>
            <Shell>{children}</Shell>
          </StoreProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
