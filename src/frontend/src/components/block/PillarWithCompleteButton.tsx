// PillarWithCompleteButton.tsx
import React, { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { BlockPillars } from "./Pillars";
import { Pillar } from "@/types/pillar";
import { useBlocks } from "@/hooks/useBlock";
import { useAlertContext } from "@/components/providers/AlertProvider";
import { useQueryClient } from "@tanstack/react-query";

// Screen resolution types
type ScreenResolution = "2k" | "3k" | "4k";

const getScreenResolution = (): ScreenResolution => {
  if (typeof window === "undefined") return "2k";
  const width = window.innerWidth;
  if (width >= 3840) return "4k";
  if (width >= 2560) return "3k";
  return "2k";
};

// Get responsive skew angle with config per resolution 
const getResponsiveSkewAngle = (baseAngle: number, screenRes: ScreenResolution): number => {
  if (baseAngle === 0) return 0;
  const skewConfigs = {
    '2k': 0.7,
    '3k': 0.6,
    '4k': 0.5
  };
  return baseAngle * skewConfigs[screenRes];
};

interface PillarWithCompleteButtonProps {
  dataList: Pillar[];
  sectionHeight: number;
  gapClick: (x: number, y: number, target: HTMLElement) => void;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  meterScale: number;
  gateroad: "Maingate" | "Tailgate";
  onComplete: () => void;
  onAddPillar: () => void;
  onPillarClick?: (pillar: Pillar, event: React.MouseEvent) => void;
  panelLength: number;
  onValidationError?: (message: string) => void;
  blockId: string;
  blockStatus?: string;
}

export function PillarWithCompleteButton({
  dataList,
  sectionHeight,
  gapClick,
  wrapperRef,
  meterScale,
  gateroad,
  onComplete,
  onAddPillar,
  onPillarClick,
  panelLength,
  onValidationError,
  blockId,
  blockStatus = "Draft"
}: PillarWithCompleteButtonProps) {
  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());
  const { updateBlock } = useBlocks();
  const { showSuccess, showError } = useAlertContext();
  const queryClient = useQueryClient();

  const normalizeStatus = (status?: string) => {
    const lower = status?.toLowerCase();
    if (lower === "inprogress" || lower === "in_progress" || lower === "on progress") return "InProgress";
    if (lower === "complete" || lower === "completed") return "Complete";
    return "Draft";
  };

  const canonicalStatus = normalizeStatus(blockStatus);
  const isDraft = canonicalStatus === "Draft";
  const isInProgress = canonicalStatus === "InProgress";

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
      "2k": { button: "text-sm", addLabel: "text-base" },
      "3k": { button: "text-base", addLabel: "text-xl" },
      "4k": { button: "text-lg", addLabel: "text-2xl" }
    };
    return textSizeConfigs[screenRes];
  };

  const textSizes = getResponsiveTextSizes();

  // Calculate total width used by pillars
  const totalPillarWidth = dataList.reduce((total, pillar) => {
    return total + (pillar.length * meterScale);
  }, 0);

  const totalContainerWidth = panelLength * meterScale;
  const addPillarWidth = 50 * meterScale; // Fixed 50m width for add pillar area
  const completeButtonWidth = totalContainerWidth - addPillarWidth - totalPillarWidth;

  // Check if pillars fill the entire panel length
  const isPanelFull = totalPillarWidth >= panelLength * meterScale;
  
  // Check if adding a new pillar (50m) would exceed panel length
  const wouldExceedPanel = (totalPillarWidth + (50 * meterScale)) > (panelLength * meterScale);

  // Get the last pillar's angle to match the preview
  const lastPillar = dataList[dataList.length - 1];
  const previewInbyeAngle = lastPillar ? lastPillar.inbye_angle : 90;
  const previewOutbyeAngle = previewInbyeAngle; // Same angle for both sides

  // Generate pillar shape style that matches BlockPillars exactly
  const getPillarShapeStyle = (inbyeAngle: number, outbyeAngle: number) => {
    if (inbyeAngle === outbyeAngle) {
      // Use same logic as BlockPillars for CSS skew
      let baseSkewValue = 0;
      if (inbyeAngle === 70) baseSkewValue = -20;   
      if (inbyeAngle === 110) baseSkewValue = 20;   
      if (inbyeAngle === 90) baseSkewValue = 0;

      // Apply responsive skew using same function as BlockPillars
      const responsiveSkewValue = getResponsiveSkewAngle(baseSkewValue, screenRes);
      
      // Responsive border radius like BlockPillars
      const radiusConfigs = {
        '2k': '20px',
        '3k': '24px',
        '4k': '28px'
      };

      return {
        transform: `skewX(${responsiveSkewValue}deg)`,
        borderRadius: radiusConfigs[screenRes],
        transformOrigin: "left center"
      };
    }
    
    // For different angles, return basic style (could implement SVG logic here if needed)
    return {
      transform: "none",
      borderRadius: "12px",
      transformOrigin: "left center"
    };
  };

  const pillarShapeStyle = getPillarShapeStyle(previewInbyeAngle, previewOutbyeAngle);

  // Handle add pillar click with validation
  const handleAddPillar = () => {
    // Prevent adding pillars when gates are locked
    if (isInProgress) {
      if (onValidationError) {
        onValidationError(`Cannot add new pillars. The ${gateroad} gate is currently locked. Please unlock the gate first.`);
      }
      return;
    }
    
    if (isPanelFull) {
      if (onValidationError) {
        onValidationError(`Cannot create more pillars. The ${gateroad} pillars already fill the entire panel length (${panelLength}m).`);
      }
      return;
    }
    
    if (wouldExceedPanel) {
      if (onValidationError) {
        onValidationError(`Cannot create a new pillar. Adding a 50m pillar would exceed the panel length (${panelLength}m). Current total: ${Math.round(totalPillarWidth / meterScale)}m, would become: ${Math.round((totalPillarWidth + (50 * meterScale)) / meterScale)}m.`);
      }
      return;
    }
    
    onAddPillar();
  };

  // Handle gate status toggle
  const handleGateStatusToggle = async () => {
    try {
      const newStatus = isDraft ? "InProgress" : "Draft";
      
      const updatedBlock = await updateBlock(blockId, {
        status: newStatus
      });

      if (updatedBlock) {
        // Invalidate and refetch block detail to update UI immediately
        await queryClient.invalidateQueries({ queryKey: ["block-detail", blockId] });
        
        // Show the action that was just performed (based on current status, not new status)
        const action = isDraft ? "locked" : "unlocked";
        showSuccess(
          `${gateroad} ${action}!`,
          `The ${gateroad.toLowerCase()} has been ${action}. Block status updated to ${newStatus}.`
        );
        
        // Call the original onComplete to update UI state
        onComplete();
      } else {
        showError(
          "Failed to update status",
          "Unable to update block status. Please try again."
        );
      }
    } catch (error) {
      console.error("Failed to update block status:", error);
      showError(
        "Update failed",
        "An error occurred while updating the block status."
      );
    }
  };

  // Determine button text and appearance based on status
  const getButtonConfig = () => {
    if (isInProgress) {
      return {
        text: `Lock ${gateroad === 'Maingate' ? 'Main' : 'Tail'} Gate`,
        icon: "🔒",
        className: "bg-zinc-800 border border-zinc-600 text-white hover:bg-zinc-700",
        disabled: false
      };
    } else {
      return {
        text: `Unlock ${gateroad === 'Maingate' ? 'Main' : 'Tail'} Gate`,
        icon: "🔓",
        className: "bg-zinc-800 border border-zinc-600 text-white hover:bg-zinc-700",
        disabled: false
      };
    }
  };

  const buttonConfig = getButtonConfig();

  return (
    <div className="relative w-full flex justify-end overflow-visible" style={{ height: sectionHeight }}>
      {/* Complete Button Area - Leftmost */}
      {dataList.length > 0 && (
        <div 
          className="flex items-center justify-end bg-zinc-950"
          style={{ 
            width: Math.max(completeButtonWidth, 200), // Minimum width 200px
            minWidth: "200px"
          }}
        >
          <button
            onClick={handleGateStatusToggle}
            disabled={buttonConfig.disabled}
            className={`
              flex items-center space-x-2 font-medium rounded-full transition-colors px-4 py-2 mr-5
              ${buttonConfig.className}
              ${textSizes.button}
            `}
          >
            <>
              <span>{buttonConfig.icon}</span>
              <span>{buttonConfig.text}</span>
            </>
          </button>
        </div>
      )}

      {/* Add Pillar Area - Only show if gates are not locked and panel conditions are met */}
      {blockStatus === "Draft" && !isPanelFull && !wouldExceedPanel && (
        <div 
          className="relative cursor-pointer group"
          style={{ 
            width: addPillarWidth,
            height: "100%" 
          }}
          onClick={handleAddPillar}
        >
          {/* Pillar Shape Preview dengan struktur sama persis seperti BlockPillars */}
          <div
            className="absolute inset-0 transition-all duration-300 ease-out pr-2.5"
            style={{
              width: "100%",
              height: "100%",
              ...pillarShapeStyle
            }}
          >
            <div
              className="relative p-[2.5px] w-full h-full"
              style={{
                background: "#33333B", // Lighter gradient for preview
                borderRadius: pillarShapeStyle.borderRadius,
              }}
            >
              <div
                className="relative w-full h-full"
                style={{
                  background: "#33333B", // Lighter inner gradient
                  borderRadius: "17.5px",
                  border: "2px dashed #9ca3af", // Dashed border untuk preview
                }}
              >
                {/* Plus icon overlay */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-12 h-12 rounded-full bg-zinc-600/80 border-2 border-zinc-400 flex items-center justify-center group-hover:bg-zinc-500/80 group-hover:border-zinc-300 transition-colors">
                    <Plus className="w-6 h-6 text-white" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing Pillars - Rightmost */}
      <div style={{ width: totalPillarWidth }}>
        <BlockPillars
          dataList={dataList}
          sectionHeight={sectionHeight}
          gapClick={gapClick}
          wrapperRef={wrapperRef}
          meterScale={meterScale}
          onPillarClick={onPillarClick}
        />
      </div>

      {/* Status Overlay */}
      {blockStatus === "On Progress" && (
        <div className="absolute inset-0 rounded-lg pointer-events-none">
          <div className="absolute top-2 right-2">
            <div className={`${textSizes.button} px-3 py-1 rounded backdrop-blur-sm font-medium`}>
              🔓 {gateroad} Unlocked
            </div>
          </div>
        </div>
      )}

      {/* Completed Overlay - Show when block is completed */}
      {blockStatus === "Completed" && (
        <div className="absolute inset-0 rounded-lg pointer-events-none">
          <div className="absolute top-2 right-2">
            <div className={`${textSizes.button} px-3 py-1 rounded backdrop-blur-sm font-medium`}>
              ✓ {gateroad} Completed
            </div>
          </div>
        </div>
      )}
    </div>
  );
}