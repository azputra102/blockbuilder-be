// app/block/[id]/page.tsx
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Block } from "@/components/block/Block";

export default function BlockPage() {
  return (
    <ProtectedRoute requireAuth={true}>
      <Block />
    </ProtectedRoute>
  );
}
