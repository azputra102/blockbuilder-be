// PillarCreateLine.tsx - Simplified without create popup
import React, { useState, useEffect } from "react";
import { Plus } from "lucide-react";

// Screen resolution types
type ScreenResolution = "2k" | "3k" | "4k";

const getScreenResolution = (): ScreenResolution => {
  if (typeof window === "undefined") return "2k";
  const width = window.innerWidth;
  if (width >= 3840) return "4k";
  if (width >= 2560) return "3k";
  return "2k";
};

interface PillarCreateLineProps {
  sectionHeight: number;
  panelLength: number;
  meterScale: number;
  gateroad: "Maingate" | "Tailgate";
  onClick: (e: React.MouseEvent) => void; // Fixed: Added event parameter
}

export function PillarCreateLine({
  sectionHeight,
  panelLength,
  meterScale,
  gateroad,
  onClick
}: PillarCreateLineProps) {
  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());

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
      "2k": { label: "text-base" },
      "3k": { label: "text-xl" },
      "4k": { label: "text-2xl" }
    };
    return textSizeConfigs[screenRes];
  };

  const textSizes = getResponsiveTextSizes();

  return (
    <div
      className="relative w-full cursor-pointer group"
      style={{ 
        height: sectionHeight,
        // width: panelLength * meterScale,
        minWidth: panelLength * meterScale
      }}
      onClick={onClick}
    >
      {/* Dashed border */}
      <div 
        className="absolute inset-2 border-2 border-dashed border-zinc-600 rounded-lg transition-colors group-hover:border-zinc-500"
      />
      
      {/* Center content */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex items-center space-x-3 text-zinc-400 group-hover:text-zinc-300 transition-colors">
          <Plus className={`${screenRes === '4k' ? 'w-8 h-8' : screenRes === '3k' ? 'w-6 h-6' : 'w-5 h-5'}`} />
          <span className={`${textSizes.label} font-medium`}>
            Tap to create {gateroad === 'Maingate' ? 'Main Gate' : 'Tail Gate'} Pillars
          </span>
        </div>
      </div>
    </div>
  );
}