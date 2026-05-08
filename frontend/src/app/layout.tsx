import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "react-hot-toast";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "LoopPrep AI - AI-Powered Interview Preparation Platform",
  description:
    "Prepare for interviews at Google, Amazon, Meta, Microsoft and more with AI-powered mock interviews, real-time feedback, and company-specific pipelines.",
  keywords: ["interview preparation", "AI interviewer", "mock interview", "DSA", "system design", "FAANG"],
  openGraph: {
    title: "LoopPrep AI",
    description: "AI-powered interview preparation platform",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans antialiased bg-[#050508] text-white`}>
        <Providers>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "#0f0f1a",
                color: "#fff",
                border: "1px solid rgba(139, 92, 246, 0.3)",
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
