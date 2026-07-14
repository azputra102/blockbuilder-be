// app/login/page.tsx
import { ProtectedRoute } from "@/components/auth/ProtectedRoute"
import { LoginForm } from "@/components/auth/LoginForm"

export default function LoginPage() {
  return (
    <ProtectedRoute requireAuth={false}>
      <LoginForm />
    </ProtectedRoute>
  )
}