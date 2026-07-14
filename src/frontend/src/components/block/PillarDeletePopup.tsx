// PillarDeletePopup.tsx
import React, { useState, useEffect } from "react";
import { X, Trash2 } from "lucide-react";
import { usePillars } from "@/hooks/usePillar";
import { Pillar } from "@/types/pillar";

// Screen resolution types
type ScreenResolution = "2k" | "3k" | "4k";

const getScreenResolution = (): ScreenResolution => {
  if (typeof window === "undefined") return "2k";
  const width = window.innerWidth;
  if (width >= 3840) return "4k";
  if (width >= 2560) return "3k";
  return "2k";
};

interface PillarDeletePopupProps {
  isOpen: boolean;
  pillar: Pillar;
  blockId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function PillarDeletePopup({
  isOpen,
  pillar,
  blockId,
  onClose,
  onSuccess
}: PillarDeletePopupProps) {
  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());
  const [isDeleting, setIsDeleting] = useState(false);
  
  const { deletePillar } = usePillars(blockId);

  useEffect(() => {
    const handleResize = () => {
      setScreenRes(getScreenResolution());
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Get responsive text sizes
  const getResponsiveTextSizes = () => {
    const textSizeConfigs = {
      "2k": { title: "text-lg", text: "text-sm", button: "text-sm" },
      "3k": { title: "text-xl", text: "text-base", button: "text-base" },
      "4k": { title: "text-2xl", text: "text-lg", button: "text-lg" }
    };
    return textSizeConfigs[screenRes];
  };

  const textSizes = getResponsiveTextSizes();

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      const success = await deletePillar(pillar.pillar_id);
      
      if (success) {
        // Call success callback
        if (onSuccess) {
          onSuccess();
        }
        
        // Close popup
        onClose();
      }
    } catch (error) {
      console.error("Failed to delete pillar:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancel = () => {
    if (!isDeleting) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-[100]"
        onClick={handleCancel}
      />
      
      {/* Popup - Centered */}
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="bg-zinc-700 rounded-xl shadow-2xl border border-zinc-600 w-[500px] 3k:w-[600px] 4k:w-[700px] max-w-[90vw]">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-zinc-600">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-red-600/20 flex items-center justify-center">
                <Trash2 className="w-4 h-4 text-red-400" />
              </div>
              <h3 className={`${textSizes.title} font-semibold text-white`}>
                Delete Pillar
              </h3>
            </div>
            <button
              onClick={handleCancel}
              disabled={isDeleting}
              className="p-1 text-zinc-400 hover:text-white transition-colors disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4">
            <div className="mb-6">
              <p className={`${textSizes.text} text-zinc-300 mb-3`}>
                Are you sure you want to delete this pillar? This action cannot be undone.
              </p>
              
              {/* Pillar Details */}
              <div className="bg-zinc-800 rounded-lg p-3 border border-zinc-600">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-zinc-500">Gateroad:</span>
                    <span className="text-white ml-2">{pillar.gateroad}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Cut Through:</span>
                    <span className="text-white ml-2">{pillar.cut_through}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Length:</span>
                    <span className="text-white ml-2">{pillar.length}m</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Angles:</span>
                    <span className="text-white ml-2">{pillar.inbye_angle}° / {pillar.outbye_angle}°</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3">
              {/* Cancel Button */}
              <button
                onClick={handleCancel}
                disabled={isDeleting}
                className={`
                  flex-1 bg-zinc-600 hover:bg-zinc-500 text-zinc-300 font-medium py-3 rounded-lg 
                  transition-colors ${textSizes.button} border border-zinc-500 hover:border-zinc-400
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                Cancel
              </button>

              {/* Delete Button */}
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className={`
                  flex-1 bg-red-600 hover:bg-red-500 text-white font-medium py-3 rounded-lg 
                  transition-colors ${textSizes.button} flex items-center justify-center space-x-2
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {isDeleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Pillar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}