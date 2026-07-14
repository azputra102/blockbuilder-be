// components/block/DeleteTaskPopup.tsx
import { Button } from "@/components/ui/button";

interface DeleteTaskPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteTaskPopup({
  isOpen,
  onClose,
  onConfirm,
}: DeleteTaskPopupProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div 
        className={`
          bg-zinc-700 text-white rounded-xl shadow-2xl border border-zinc-600
          w-full mx-4
          max-w-sm 2k:max-w-md 3k:max-w-lg 4k:max-w-2xl
          p-4 2k:p-5 3k:p-6 4k:p-8
        `}
      >
        <div 
          className={`
            flex justify-between items-start
            mb-3 2k:mb-4 3k:mb-5 4k:mb-6
          `}
        >
          <h3 
            className={`
              font-semibold
              text-base 2k:text-lg 3k:text-xl 4k:text-4xl
            `}
          >
            Delete Task
          </h3>
          <button
            onClick={onClose}
            className={`
              text-zinc-400 hover:text-white transition-colors
              text-lg 2k:text-xl 3k:text-2xl 4k:text-4xl
              leading-none
            `}
          >
            ×
          </button>
        </div>
        
        <p 
          className={`
            text-zinc-300
            mb-4 2k:mb-5 3k:mb-6 4k:mb-8
            text-sm 2k:text-base 3k:text-xl 4k:text-4xl
            leading-relaxed
          `}
        >
          The action cannot be undone, you sure want to delete this task?
        </p>
        
        <div 
          className={`
            flex justify-end
            space-x-2 2k:space-x-3 3k:space-x-4 4k:space-x-5
          `}
        >
          <Button
            variant="ghost"
            onClick={onClose}
            className={`
              text-zinc-300 hover:text-white hover:bg-zinc-600
              transition-colors duration-200
              text-sm 2k:text-base 3k:text-xl 4k:text-3xl
              px-3 py-2 2k:px-4 2k:py-2 3k:px-5 3k:py-3 4k:px-6 4k:py-4
              h-auto
            `}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            className={`
              bg-red-600 hover:bg-red-700 text-white
              transition-colors duration-200
              text-sm 2k:text-base 3k:text-xl 4k:text-3xl
              px-3 py-2 2k:px-4 2k:py-2 3k:px-5 3k:py-3 4k:px-6 4k:py-4
              h-auto
            `}
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}