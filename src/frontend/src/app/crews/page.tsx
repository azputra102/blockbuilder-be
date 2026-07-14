import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { CrewsComponent } from "@/components/crew/CrewPage";

export default function CrewsPage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <CrewsComponent />
    </ProtectedRoute>
  )
}