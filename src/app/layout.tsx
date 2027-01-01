import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WellnessProvider } from "@/features/wellness/wellness-provider";
import { AuthSessionProvider } from "@/components/providers/auth-session-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/components/shared/toast-provider";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FITOS — AI Health Operating System",
  description:
    "A minimalist, precision personal health and wellness operating system for nutrition, hydration, activity, sleep, habits, and predictive coaching.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="fitos-backdrop min-h-full bg-[#FFFFFF] text-[#000000]">
        <AuthSessionProvider>
          <WellnessProvider>
            <TooltipProvider delayDuration={180}>
              <ToastProvider>{children}</ToastProvider>
            </TooltipProvider>
          </WellnessProvider>
        </AuthSessionProvider>
      </body>
    </html>
  );
}
