// components/auth/ProtectedRoute.tsx
"use client"

import { useEffect, ReactNode, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { Loader2 } from "lucide-react"

interface ProtectedRouteProps {
  children: ReactNode
  requireAuth?: boolean
  redirectTo?: string
  fallback?: ReactNode
}

export function ProtectedRoute({ 
  children, 
  requireAuth = true, 
  redirectTo = "/login",
  fallback
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return

    if (requireAuth && !user) {
      router.push(redirectTo)
    } else if (!requireAuth && user) {
      router.push("/dashboard")
    }
  }, [user, isLoading, requireAuth, redirectTo, router])

  // Loading component
  const LoadingComponent = () => (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 flex items-center justify-center p-4">
      <div className="bg-zinc-900/50 backdrop-blur-sm rounded-2xl p-8 max-w-md w-full">
        <div className="flex flex-col items-center space-y-6">
          <div className="relative">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 text-white animate-spin" />
            </div>
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full blur opacity-30 animate-pulse"></div>
          </div>
          <div className="flex items-center space-x-3">
            <p className="text-white text-lg font-medium">Loading...</p>
          </div>
        </div>
      </div>
    </div>
  )

  if (isLoading) {
    return fallback || <LoadingComponent />
  }

  if (requireAuth && !user) {
    return null // Will redirect
  }

  if (!requireAuth && user) {
    return null // Will redirect
  }

  return <>{children}</>
}