// app/layout.tsx
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import { AuthProvider } from "@/hooks/useAuth"
import { AlertProvider } from "@/components/providers/AlertProvider"
import { QueryProvider } from "@/components/providers/QueryProvider"
import { CSQScript } from "@/components/providers/CSQScript"
import "./globals.css"
import EnvironmentBanner from "@/components/EnvironmentBanner"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "BlockBuilder",
  description: "Construction management system",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className} suppressHydrationWarning>
        <CSQScript />
        <EnvironmentBanner />
        <QueryProvider>
          <AuthProvider>
            <AlertProvider>
              {children}
            </AlertProvider>
          </AuthProvider>
        </QueryProvider>
      </body>
    </html>
  )
}