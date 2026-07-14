// PillarEditPopup.tsx
import React, { useState, useEffect } from "react";
import { X, Trash2, Copy } from "lucide-react";
import Image from "next/image";
import { usePillars } from "@/hooks/usePillar";
import { UpdatePillarPayload, CreatePillarPayload, Pillar } from "@/types/pillar";
import degree70 from "@/assets/degree-70.svg";
import degree90 from "@/assets/degree-90.svg";
import degree110 from "@/assets/degree-110.svg";

// Screen resolution types
type ScreenResolution = "2k" | "3k" | "4k";

const getScreenResolution = (): ScreenResolution => {
  if (typeof window === "undefined") return "2k";
  const width = window.innerWidth;
  if (width >= 3840) return "4k";
  if (width >= 2560) return "3k";
  return "2k";
};

interface PillarEditPopupProps {
  isOpen: boolean;
  position: { x: number; y: number };
  pillar: Pillar;
  blockId: string;
  onClose: () => void;
  onSuccess?: () => void;
  onDelete?: () => void;
  isLastPillar?: boolean;
  allPillars?: Pillar[];
}

export function PillarEditPopup({
  isOpen,
  position,
  pillar,
  blockId,
  onClose,
  onSuccess,
  onDelete,
  isLastPillar = false,
  allPillars = []
}: PillarEditPopupProps) {
  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());
  const [pillarData, setPillarData] = useState({
    length: pillar.length,
    inbyeAngle: pillar.inbye_angle,
    outbyeAngle: pillar.outbye_angle
  });
  
  const { updatePillar, addPillar } = usePillars(blockId);

  // Get the previous pillar (if exists) to check for angle connection
  const getPreviousPillar = () => {
    if (!allPillars.length) return null;
    
    const sameLevelPillars = allPillars
      .filter(p => p.gateroad === pillar.gateroad)
      .sort((a, b) => a.cut_through - b.cut_through);
    
    const currentIndex = sameLevelPillars.findIndex(p => p.pillar_id === pillar.pillar_id);
    return currentIndex > 0 ? sameLevelPillars[currentIndex - 1] : null;
  };

  const previousPillar = getPreviousPillar();

  useEffect(() => {
    const handleResize = () => {
      setScreenRes(getScreenResolution());
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Update pillarData when pillar prop changes
  useEffect(() => {
    setPillarData({
      length: pillar.length,
      inbyeAngle: pillar.inbye_angle,
      outbyeAngle: pillar.outbye_angle
    });
  }, [pillar]);

  // Get responsive text sizes
  const getResponsiveTextSizes = () => {
    const textSizeConfigs = {
      "2k": { label: "text-base", button: "text-sm" },
      "3k": { label: "text-xl", button: "text-base" },
      "4k": { label: "text-2xl", button: "text-lg" }
    };
    return textSizeConfigs[screenRes];
  };

  const textSizes = getResponsiveTextSizes();

  const handleAngleSelect = (type: 'inbye' | 'outbye', angle: number) => {
    setPillarData(prev => ({
      ...prev,
      [type === 'inbye' ? 'inbyeAngle' : 'outbyeAngle']: angle
    }));
  };

  const handleLengthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPillarData(prev => ({
      ...prev,
      length: parseInt(e.target.value) || 50
    }));
  };

  const handleSavePillar = async () => {
    try {
      const payload: UpdatePillarPayload = {
        gateroad: pillar.gateroad,
        length: pillarData.length,
        cut_through: pillar.cut_through,
        inbye_angle: pillarData.inbyeAngle,
        outbye_angle: pillarData.outbyeAngle
      };

      // Check if we need to update the previous pillar's inbye angle
      if (previousPillar && previousPillar.inbye_angle !== pillarData.outbyeAngle) {
        // Update previous pillar's inbye angle to match current pillar's outbye angle
        const previousPayload: UpdatePillarPayload = {
          gateroad: previousPillar.gateroad,
          length: previousPillar.length,
          cut_through: previousPillar.cut_through,
          inbye_angle: pillarData.outbyeAngle, // Update to match connection
          outbye_angle: previousPillar.outbye_angle
        };
        
        await updatePillar(previousPillar.pillar_id, previousPayload);
      }

      await updatePillar(pillar.pillar_id, payload);
      
      // Call success callback
      if (onSuccess) {
        onSuccess();
      }
      
      // Close popup
      onClose();
    } catch (error) {
      console.error("Failed to update pillar:", error);
    }
  };

  const handleDuplicatePillar = async () => {
    try {
      const payload: CreatePillarPayload = {
        gateroad: pillar.gateroad,
        length: pillarData.length,
        inbye_angle: pillarData.inbyeAngle,
        outbye_angle: pillarData.outbyeAngle
      };

      // Update current pillar's inbye angle to match the new pillar's outbye angle for proper connection
      if (pillarData.inbyeAngle !== pillarData.outbyeAngle) {
        const currentPillarPayload: UpdatePillarPayload = {
          gateroad: pillar.gateroad,
          length: pillar.length,
          cut_through: pillar.cut_through,
          inbye_angle: pillarData.outbyeAngle, // Update to match new pillar's outbye
          outbye_angle: pillar.outbye_angle
        };
        
        await updatePillar(pillar.pillar_id, currentPillarPayload);
      }

      await addPillar(payload);
      
      // Call success callback
      if (onSuccess) {
        onSuccess();
      }
      
      // Close popup
      onClose();
    } catch (error) {
      console.error("Failed to duplicate pillar:", error);
    }
  };

  const handleRemovePillar = () => {
    if (onDelete) {
      onDelete();
    }
  };

  const closePopup = () => {
    // Reset to original values
    setPillarData({
      length: pillar.length,
      inbyeAngle: pillar.inbye_angle,
      outbyeAngle: pillar.outbye_angle
    });
    onClose();
  };

  const AngleButton = ({ 
    angle, 
    isSelected, 
    onClick 
  }: { 
    angle: number; 
    isSelected: boolean; 
    onClick: () => void;
  }) => {
    const getSvgIcon = () => {
      switch (angle) {
        case 70:
          return degree70;
        case 90:
          return degree90;
        case 110:
          return degree110;
        default:
          return degree90;
      }
    };

    return (
      <button
        onClick={onClick}
        className={`
          flex items-center justify-center h-12 rounded-lg border transition-all p-1 flex-1
          ${isSelected 
            ? 'border-zinc-400 bg-[#FAFAFA33] text-white' 
            : 'border-zinc-500 bg-zinc-600 text-zinc-300 hover:border-zinc-400'
          }
        `}
      >
        <div className="flex flex-col items-center">
          <Image src={getSvgIcon()} alt={`${angle}°`} className="w-9 3k:w-14 4k:w-20 h-auto" />
        </div>
      </button>
    );
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 z-[100]"
        onClick={closePopup}
      />
      
      {/* Popup - Centered */}
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div className="bg-zinc-600 rounded-xl shadow-2xl border border-zinc-500 w-[600px] 3k:w-[800px] 4k:w-[1000px] max-w-[90vw] max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-zinc-700">
            <div className="flex items-center space-x-3">
              <h3 className={`${textSizes.label} font-semibold text-white`}>
                Edit pillar {pillar.cut_through}
              </h3>
              {/* Only show duplicate button for last pillar */}
              {isLastPillar && (
                <button
                  onClick={handleDuplicatePillar}
                  className={`
                    flex items-center space-x-2 px-3 py-1 rounded-lg border border-zinc-500 
                    bg-zinc-700 text-zinc-300 hover:bg-zinc-600 hover:border-zinc-400 
                    transition-colors ${textSizes.button}
                  `}
                >
                  <Copy className="w-4 h-4" />
                  <span>Duplicate</span>
                </button>
              )}
            </div>
            <button
              onClick={closePopup}
              className="p-1 text-zinc-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-4 space-y-6">
            {/* Length Section */}
            <div>
              <label className={`block ${textSizes.button} font-medium text-zinc-300 mb-3`}>
                Length
              </label>
              
              {/* Length Display */}
              <div className="bg-zinc-700 rounded-lg px-4 py-2 mb-4">
                <span className={`${textSizes.label} font-mono text-white`}>
                  {pillarData.length}m
                </span>
              </div>

              {/* Custom Length Slider */}
              <div className="relative w-full">
                {/* Custom slider track */}
                <div className="relative w-full h-2 bg-zinc-400 rounded-lg">
                  {/* Slider track */}
                  <div className="absolute inset-0 bg-zinc-400 rounded-lg"></div>
                  
                  {/* Tick marks */}
                  {Array.from({ length: 11 }, (_, i) => (
                    <div
                      key={i}
                      className="absolute top-0 w-px h-2 bg-zinc-600"
                      style={{ left: `${(i / 10) * 100}%` }}
                    />
                  ))}
                  
                  {/* Slider thumb */}
                  <div
                    className="absolute top-1/2 w-5 h-5 bg-white border-2 border-zinc-700 rounded-full cursor-pointer transform -translate-x-1/2 -translate-y-1/2 hover:bg-gray-100 transition-colors"
                    style={{ 
                      left: `${((pillarData.length - 50) / (150 - 50)) * 100}%` 
                    }}
                    onMouseDown={(e) => {
                      const track = e.currentTarget.parentElement;
                      if (!track) return;
                      
                      const handleMouseMove = (e: MouseEvent) => {
                        const rect = track.getBoundingClientRect();
                        const x = e.clientX - rect.left;
                        const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
                        const value = Math.round(50 + (percentage / 100) * 100);
                        handleLengthChange({ target: { value: value.toString() } } as any);
                      };
                      
                      const handleMouseUp = () => {
                        document.removeEventListener('mousemove', handleMouseMove);
                        document.removeEventListener('mouseup', handleMouseUp);
                      };
                      
                      document.addEventListener('mousemove', handleMouseMove);
                      document.addEventListener('mouseup', handleMouseUp);
                    }}
                  />
                </div>
                
                {/* Scale markers with exact positioning */}
                <div className="relative w-full mt-2 h-4">
                  {Array.from({ length: 11 }, (_, i) => {
                    const value = 50 + (i * 10);
                    return (
                      <span
                        key={value}
                        className="absolute text-xs 3k:text-lg 4k:text-xl text-zinc-300"
                        style={{ 
                          left: `${(i / 10) * 100}%`,
                          transform: i === 0 ? 'translateX(0)' : i === 10 ? 'translateX(-100%)' : 'translateX(-50%)'
                        }}
                      >
                        {value}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Angles Section */}
            <div className="grid grid-cols-2 gap-6">
              {/* CT Angle Inbye */}
              <div>
                <label className={`block ${textSizes.button} font-medium text-zinc-300 mb-3`}>
                  CT Angle Inbye
                </label>
                <div className="flex space-x-2">
                  <AngleButton
                    angle={70}
                    isSelected={pillarData.inbyeAngle === 70}
                    onClick={() => handleAngleSelect('inbye', 70)}
                  />
                  <AngleButton
                    angle={90}
                    isSelected={pillarData.inbyeAngle === 90}
                    onClick={() => handleAngleSelect('inbye', 90)}
                  />
                  <AngleButton
                    angle={110}
                    isSelected={pillarData.inbyeAngle === 110}
                    onClick={() => handleAngleSelect('inbye', 110)}
                  />
                </div>
              </div>

              {/* CT Angle Outbye */}
              <div>
                <label className={`block ${textSizes.button} font-medium text-zinc-300 mb-3`}>
                  CT Angle Outbye
                </label>
                <div className="flex space-x-2">
                  <AngleButton
                    angle={70}
                    isSelected={pillarData.outbyeAngle === 70}
                    onClick={() => handleAngleSelect('outbye', 70)}
                  />
                  <AngleButton
                    angle={90}
                    isSelected={pillarData.outbyeAngle === 90}
                    onClick={() => handleAngleSelect('outbye', 90)}
                  />
                  <AngleButton
                    angle={110}
                    isSelected={pillarData.outbyeAngle === 110}
                    onClick={() => handleAngleSelect('outbye', 110)}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3">
              {/* Remove Button */}
              <button
                onClick={handleRemovePillar}
                className={`
                  flex-1 bg-zinc-700 hover:bg-zinc-600 text-zinc-300 font-medium py-3 rounded-lg 
                  transition-colors ${textSizes.button} flex items-center justify-center space-x-2
                  border border-zinc-600 hover:border-zinc-500
                `}
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove</span>
              </button>

              {/* Save Button */}
              <button
                onClick={handleSavePillar}
                className={`
                  flex-1 bg-white hover:bg-gray-100 text-black font-medium py-3 rounded-lg 
                  transition-colors ${textSizes.button} flex items-center justify-center space-x-2
                `}
              >
                <span>✓</span>
                <span>Save</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .slider {
          background: #a1a1aa;
          height: 8px;
          border-radius: 4px;
          outline: none;
          width: 100%;
          box-sizing: border-box;
        }
        
        .slider::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
          border: 2px solid #27272a;
          position: relative;
          z-index: 2;
        }
        
        .slider::-webkit-slider-thumb:hover {
          background: #f8f8f8;
        }
        
        .slider::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
          border: 2px solid #27272a;
          position: relative;
          z-index: 2;
        }
        
        .slider::-moz-range-track {
          background: #a1a1aa;
          height: 8px;
          border-radius: 4px;
          width: 100%;
        }
      `}</style>
    </>
  );
}