import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Shell } from "@/components/Shell";
import { AuthProvider } from "@/lib/auth";
import { StoreProvider } from "@/lib/store";
import "./globals.css";

// every page renders behind the client-side login gate, so there is no server shell to validate
export const instant = false;

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Jevallene Gym",
  description: "Latihan, lari, makan, dan berat badan dalam satu rencana yang menyesuaikan diri.",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Jevallene", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#08080a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`dark ${inter.variable} ${jakarta.variable} antialiased`} suppressHydrationWarning>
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
