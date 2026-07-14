// app/dashboard/page.tsx
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { Dashboard } from "@/components/dashboard/Dashboard"

export default function DashboardPage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <Dashboard />
    </ProtectedRoute>
  )
}