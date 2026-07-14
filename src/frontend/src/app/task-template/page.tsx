import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { TaskTemplateComponent } from "@/components/task-template/TaskTemplatePage";

export default function TaskTemplatePage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <TaskTemplateComponent />
    </ProtectedRoute>
  )
}