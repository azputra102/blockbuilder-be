import React, { useState, useEffect } from "react";
import { Pillar } from "@/types/pillar";

const METER_GAP = 5.4;

// Define screen resolution types
type ScreenResolution = '2k' | '3k' | '4k';

// Define adjustment type
type AdjustmentConfig = {
  "90-90": number;
  "110-90": number;
  "70-110": number;
  "70-70": number;
  "110-70": number;
  "110-110": number;
  "90-110": number;
  "90-70": number;
  "70-90": number;
};

// Define angle key type
type AngleKey = keyof AdjustmentConfig;

const getScreenResolution = (): ScreenResolution => {
  if (typeof window === 'undefined') return '2k';
  
  const width = window.innerWidth;
  
  if (width >= 3840) return '4k';
  if (width >= 2560) return '3k';
  return '2k';
};

// Get responsive skew angle with config per resolution
const getResponsiveSkewAngle = (baseAngle: number, screenRes: ScreenResolution): number => {
  if (baseAngle === 0) return 0; // 90 degrees still 0
  
  // Config skew per resolusi
  const skewConfigs = {
    '2k': 0.7,    // Original skew
    '3k': 0.6,    // Reduced skew for 3K
    '4k': 0.5     // Much reduced skew for 4K
  };
  
  return baseAngle * skewConfigs[screenRes];
};

// Specific adjustment per resolution
const getDynamicAdjustment = (
  inbyeAngle: number, 
  outbyeAngle: number, 
  type: 'width' | 'position',
  screenRes: ScreenResolution
): number => {
  const key = `${inbyeAngle}-${outbyeAngle}` as AngleKey;
  
  const adjustmentsByResolution: Record<ScreenResolution, { width: AdjustmentConfig; position: AdjustmentConfig }> = {
    '2k': {
      width: {
        "90-90": 0,
        "110-90": 20,
        "70-110": 40,
        "70-70": 0,
        "110-70": 43,
        "110-110": 0,
        "90-110": 28,
        "90-70": 20,
        "70-90": 20,
      },
      position: {
        "90-90": 0,
        "110-90": 2,
        "70-110": 20,
        "70-70": 8,
        "110-70": 23,
        "110-110": 0,
        "90-110": 25,
        "90-70": 20,
        "70-90": 0,
      }
    },
    
    '3k': {
      width: {
        "90-90": 0,
        "110-90": 33,
        "70-110": 60,
        "70-70": 0,
        "110-70": 60,
        "110-110": 0,
        "90-110": 38,
        "90-70": 20,
        "70-90": 20,
      },
      position: {
        "90-90": 0,
        "110-90": 5,      
        "70-110": 30,     
        "70-70": 0,      
        "110-70": 30,     
        "110-110": 0,
        "90-110": 35,
        "90-70": 20,
        "70-90": 0,
      }
    },
    
    '4k': {
      width: {
        "90-90": 0,
        "110-90": 40,
        "70-110": 80,
        "70-70": 0,
        "110-70": 50,
        "110-110": 0,
        "90-110": 20,
        "90-70": 20,
        "70-90": 20,
      },
      position: {
        "90-90": 0,
        "110-90": 10,      
        "70-110": 45,     
        "70-70": 5,      
        "110-70": 30,     
        "110-110": 0,
        "90-110": 30,
        "90-70": 30,
        "70-90": 0,
      }
    }
  };
  
  const configs = adjustmentsByResolution[screenRes];
  return configs[type][key] || 0;
};

// Responsive text size configuration for pillars
const getResponsivePillarTextSizes = (screenRes: ScreenResolution) => {
  const textSizeConfigs = {
    '2k': {
      pillarLabel: 'text-base',
      gapLabel: 'text-base'
    },
    '3k': {
      pillarLabel: 'text-lg',
      gapLabel: 'text-lg'
    },
    '4k': {
      pillarLabel: 'text-3xl',
      gapLabel: 'text-3xl'
    }
  };
  
  return textSizeConfigs[screenRes];
};

// Responsive spacing for pillars
const getResponsivePillarSpacing = (screenRes: ScreenResolution) => {
  const spacingConfigs = {
    '2k': {
      labelTop: '9px',
      labelLeft: '20px'
    },
    '3k': {
      labelTop: '12px',
      labelLeft: '24px'
    },
    '4k': {
      labelTop: '15px',
      labelLeft: '28px'
    }
  };
  
  return spacingConfigs[screenRes];
};

interface BlockPillarsProps {
  dataList: Pillar[];
  sectionHeight: number;
  gapClick: (x: number, y: number, wrapperRef: HTMLElement) => void;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  meterScale: number;
  onPillarClick?: (pillar: Pillar, event: React.MouseEvent) => void;
}

export function BlockPillars({
  dataList,
  sectionHeight,
  gapClick,
  wrapperRef,
  meterScale,
  onPillarClick
}: BlockPillarsProps) {

  const [screenRes, setScreenRes] = useState<ScreenResolution>(getScreenResolution());
  const [screenWidth, setScreenWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1920);

  // Get responsive configurations
  const textSizes = getResponsivePillarTextSizes(screenRes);
  const spacing = getResponsivePillarSpacing(screenRes);

  useEffect(() => {
    const handleResize = () => {
      const newWidth = window.innerWidth;
      const newRes = getScreenResolution();
      
      setScreenWidth(newWidth);
      setScreenRes(newRes);
    };

    // Initial setup
    handleResize();

    // Add event listener with throttling
    let timeoutId: NodeJS.Timeout;
    const throttledResize = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(handleResize, 16);
    };

    window.addEventListener('resize', throttledResize);
    return () => {
      window.removeEventListener('resize', throttledResize);
      clearTimeout(timeoutId);
    };
  }, []);
  
  const generatePillarSVG = (inbyeAngle: number, outbyeAngle: number, width: number, height: number, id: string): string => {
    if (inbyeAngle === outbyeAngle) {
      return "";
    }
    
    const configsByResolution: Record<ScreenResolution, Record<string, any>> = {
      '2k': {
        "90-70": {
          topLeft: 0,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 0.95,
          description: "|=//"
        },
        "70-90": {
          topLeft: 0.04,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 1,
          description: "/=|"
        },
        "70-110": {
          topLeft: 0.14,
          topRight: 0.88,
          bottomLeft: 0.07,
          bottomRight: 0.98,
          description: "/=\\"
        },
        "110-90": {
          topLeft: 0.01,
          topRight: 1,
          bottomLeft: 0.06,
          bottomRight: 1,
          description: "\\=|"
        },
        "110-70": {
          topLeft: 0.01,
          topRight: 0.99,
          bottomLeft: 0.09,
          bottomRight: 0.91,
          description: "\\=/"
        },
        "90-110": {
          topLeft: 0,
          topRight: 0.80,
          bottomLeft: 0,
          bottomRight: 0.87,
          description: "|=\\"
        }
      },
      '3k': {
        "90-70": {
          topLeft: 0,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 0.78,
          description: "|=//"
        },
        "70-90": {
          topLeft: 0.22,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 1,
          description: "/=|"
        },
        "70-110": {
          topLeft: 0.10,
          topRight: 0.90,
          bottomLeft: 0.04,
          bottomRight: 0.96,
          description: "/=\\"
        },
        "110-90": {
          topLeft: 0.02,
          topRight: 1,
          bottomLeft: 0.08,
          bottomRight: 1,
          description: "\\=|"
        },
        "110-70": {
          topLeft: 0,
          topRight: 0.95,
          bottomLeft: 0.08,
          bottomRight: 0.88,
          description: "\\=/"
        },
        "90-110": {
          topLeft: 0,
          topRight: 0.85,
          bottomLeft: 0,
          bottomRight: 0.92,
          description: "|=\\"
        }
      },
      '4k': {
        "90-70": {
          topLeft: 0,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 0.95,
          description: "|=//"
        },
        "70-90": {
          topLeft: 0.04,
          topRight: 1,
          bottomLeft: 0,
          bottomRight: 1,
          description: "/=|"
        },
        "70-110": {
          topLeft: 0.14,
          topRight: 0.88,
          bottomLeft: 0.07,
          bottomRight: 0.98,
          description: "/=\\"
        },
        "110-90": {
          topLeft: 0.01,
          topRight: 1,
          bottomLeft: 0.06,
          bottomRight: 1,
          description: "\\=|"
        },
        "110-70": {
          topLeft: 0,
          topRight: 1,
          bottomLeft: 0.09,
          bottomRight: 0.90,
          description: "\\=/"
        },
        "90-110": {
          topLeft: 0,
          topRight: 0.80,
          bottomLeft: 0,
          bottomRight: 0.88,
          description: "|=\\"
        }
      }
    };
    
    const key = `${inbyeAngle}-${outbyeAngle}`;
    const configs = configsByResolution[screenRes];
    const config = configs[key];
    
    if (!config) {
      console.log(`No config found for ${key} at ${screenRes}`);
      return "";
    }
    
    const getSkewOffset = (angle: number): number => {
      let baseSkewValue = 0;
      if (angle === 70) baseSkewValue = -15;   
      if (angle === 110) baseSkewValue = 16;   
      if (angle === 90) baseSkewValue = 0;

      const responsiveSkewValue = getResponsiveSkewAngle(baseSkewValue, screenRes);
      
      // Convert skew angle to pixel offset
      // tan(skewAngle) * height = horizontal offset
      const skewRadians = (responsiveSkewValue * Math.PI) / 180;
      return Math.tan(skewRadians) * height;
    };
    
    const inbyeOffset = getSkewOffset(inbyeAngle);
    const outbyeOffset = getSkewOffset(outbyeAngle);
    
    const topLeftOffset = Math.max(0, -inbyeOffset);
    const topRightOffset = Math.max(0, outbyeOffset);
    const bottomLeftOffset = Math.max(0, inbyeOffset);
    const bottomRightOffset = Math.max(0, -outbyeOffset);
    
    // Responsive radius based on screen resolution
    const radiusConfigs = {
      '2k': 20,
      '3k': 24,
      '4k': 28
    };
    const radius = radiusConfigs[screenRes];
    
     const pathData = `
    M ${topLeftOffset + radius} 0 
    L ${width - topRightOffset - radius} 0 
    Q ${width - topRightOffset} 6 ${width - topRightOffset} ${radius}
    L ${width - bottomRightOffset} ${height - radius} 
    Q ${width - bottomRightOffset} ${height} ${width - bottomRightOffset - radius} ${height}
    L ${bottomLeftOffset + radius} ${height}
    Q ${bottomLeftOffset} ${height} ${bottomLeftOffset} ${height - radius}
    L ${topLeftOffset} ${radius}
    Q ${topLeftOffset} 6 ${topLeftOffset + radius} 0
    Z
  `;
    
    return `
      <svg 
        width="100%" 
        height="100%" 
        viewBox="0 0 ${width} ${height}"
        style="position: absolute; top: 0; left: 0;"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="border-gradient-${id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:#7D7D8E"/>
            <stop offset="100%" style="stop-color:#2B2B32"/>
          </linearGradient>
          <linearGradient id="content-gradient-${id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style="stop-color:#33333B"/>
            <stop offset="100%" style="stop-color:#131316"/>
          </linearGradient>
        </defs>
        
        <path 
          d="${pathData}" 
          fill="url(#content-gradient-${id})"
          stroke="url(#border-gradient-${id})"
          stroke-width="4"
          stroke-linejoin="round"
        />
      </svg>
    `;
  };

  // Using screenRes instead of screenWidth
  const getPillarStyle = (inbyeAngle: number, outbyeAngle: number, width: number, height: number) => {
    if (inbyeAngle === outbyeAngle) {
      let baseSkewValue = 0;
      if (inbyeAngle === 70) baseSkewValue = -20;   
      if (inbyeAngle === 110) baseSkewValue = 20;   
      if (inbyeAngle === 90) baseSkewValue = 0;     
      
      // Apply responsive skew by resolusi
      const responsiveSkewValue = getResponsiveSkewAngle(baseSkewValue, screenRes);
      
      // Responsive border radius
      const radiusConfigs = {
        '2k': '20px',
        '3k': '24px',
        '4k': '28px'
      };
      
      return {
        transform: `skewX(${responsiveSkewValue}deg)`,
        useSVG: false,
        borderRadius: radiusConfigs[screenRes]
      };
    }
    
    return {
      transform: "none",
      useSVG: true,
      borderRadius: "0px"
    };
  };

  // Updated functions with screenRes
  const getPillarWidthAdjustment = (inbyeAngle: number, outbyeAngle: number): number => {
    return getDynamicAdjustment(inbyeAngle, outbyeAngle, 'width', screenRes);
  };

  const getPillarPositionAdjustment = (inbyeAngle: number, outbyeAngle: number): number => {
    return getDynamicAdjustment(inbyeAngle, outbyeAngle, 'position', screenRes);
  };

  // Label positioning with responsive spacing
  const getLabelPosition = (inbyeAngle: number, outbyeAngle: number, pillarWidth: number): { top: string; left: string } => {
    const baseTop = parseFloat(spacing.labelTop);
    const baseLeft = parseFloat(spacing.labelLeft);
    
    let left = baseLeft;
    
    if ((inbyeAngle === 90 && outbyeAngle === 70) || 
        (inbyeAngle === 110 && outbyeAngle === 70) ||
        (inbyeAngle === 110 && outbyeAngle === 90)) {
      left = baseLeft;
    } else if (inbyeAngle === 70 && outbyeAngle === 90) {
      left = pillarWidth * 0.15;
    } else if (inbyeAngle === 70 && outbyeAngle === 110) {
      left = pillarWidth * 0.16;
    }
    
    return {
      top: `${baseTop}px`,
      left: `${left}px`
    };
  };

  const handlePillarClick = (item: Pillar, event: React.MouseEvent) => {
    event.stopPropagation();
    if (onPillarClick) {
      onPillarClick(item, event);
    }
  };
  
  return (
    <div className="relative overflow-visible" style={{ height: sectionHeight }}>
      {dataList.map((item: any, index: number) => {
        // Width calculation
        const gapWidth = METER_GAP * meterScale;
        const halfGap = gapWidth / 2;
        
        const totalSpace = item.length * meterScale;
        const basePillarWidth = totalSpace - gapWidth;
        const widthAdjustment = getPillarWidthAdjustment(item.inbye_angle, item.outbye_angle);
        const pillarWidth = basePillarWidth + widthAdjustment;
        
        // Position calculation
        let rightPosition = 0;
        for (let i = 0; i < index; i++) {
          rightPosition += dataList[i].length * meterScale;
        }
        
        const positionAdjustment = getPillarPositionAdjustment(item.inbye_angle, item.outbye_angle);
        const pillarStyle = getPillarStyle(item.inbye_angle, item.outbye_angle, pillarWidth, sectionHeight);
        const labelPosition = getLabelPosition(item.inbye_angle, item.outbye_angle, pillarWidth);

        return (
          <React.Fragment key={item.pillar_id}>
            {/* Gap before pillar */}
            {index > 0 && (
              <div
                className="absolute flex items-center justify-center cursor-pointer"
                style={{
                  right: rightPosition - halfGap,
                  width: gapWidth,
                  height: "100%",
                  zIndex: 10
                }}
                onClick={(e) => gapClick(e.clientX, e.clientY, wrapperRef.current!)}
              >
                <div className={`2k:text-[8px] 3k:text-base 4k:text-2xl text-xs text-zinc-200 font-medium px-1 py-1 rounded`}>
                  {dataList[index - 1].cut_through}
                </div>
              </div>
            )}
            {index === dataList.length-1 && (
              <div
                className="absolute flex items-center justify-center cursor-pointer"
                style={{
                  right: rightPosition + basePillarWidth + halfGap,
                  width: gapWidth,
                  height: "100%",
                  zIndex: 30
                }}
                onClick={(e) => gapClick(e.clientX, e.clientY, wrapperRef.current!)}
              >
                <div className={`2k:text-[8px] 3k:text-base 4k:text-2xl text-xs text-zinc-200 font-medium px-1 py-1 rounded`}>
                  {dataList[index].cut_through}
                </div>
              </div>
            )}

            {/* Pillar Content Area */}
            <div
              className="absolute cursor-pointer transition-all duration-300 ease-out hover:z-40 hover:brightness-110 group"
              style={{
                right: rightPosition + halfGap - positionAdjustment,
                height: "100%",
                width: pillarWidth,
                zIndex: 20,
                willChange: "filter",
                boxShadow: "0 0 0 0 rgba(0, 0, 0, 0)",
                transition: "all 0.3s ease-out, box-shadow 0.3s ease-out"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(0, 0, 0, 0.3)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = "0 0 0 0 rgba(0, 0, 0, 0)";
              }}
              onClick={(e) => handlePillarClick(item, e)}
            >
              {pillarStyle.useSVG ? (
                <div className="relative w-full h-full">
                  <div dangerouslySetInnerHTML={{ 
                    __html: generatePillarSVG(item.inbye_angle, item.outbye_angle, pillarWidth, sectionHeight, item.pillar_id)
                  }} />
                  
                  {/* Optional: Add pillar label overlay */}
                  {/* <div 
                    className={`absolute z-20 bg-zinc-600 text-white ${textSizes.pillarLabel} px-2 py-1 rounded-md shadow-lg`}
                    style={{
                      top: labelPosition.top,
                      left: labelPosition.left,
                      maxWidth: `${pillarWidth - 16}px`,
                    }}
                  >
                    Length {item.length}m
                  </div> */}
                </div>
              ) : (
                <div
                  className="transition-all duration-300 ease-out"
                  style={{
                    width: "100%",
                    height: "100%",
                    transform: pillarStyle.transform,
                    transformOrigin: "left center"
                  }}
                >
                  <div
                    className="relative p-[2.5px] w-full h-full"
                    style={{
                      background: "linear-gradient(180deg, #7D7D8E 0%, #2B2B32 100%)",
                      borderRadius: pillarStyle.borderRadius,
                    }}
                  >
                    <div
                      className="relative w-full h-full"
                      style={{
                        background: "linear-gradient(180deg, #33333B 0%, #131316 100%)",
                        borderRadius: "17.5px",
                      }}
                    >
                      {/* Optional: Add pillar label overlay */}
                      {/* <div 
                        className={`absolute z-20 bg-zinc-600 text-white ${textSizes.pillarLabel} px-2 py-1 rounded-md shadow-lg transition-all duration-200 hover:bg-zinc-500`}
                        style={{
                          top: labelPosition.top,
                          left: labelPosition.left,
                          maxWidth: `${pillarWidth - 16}px`,
                        }}
                      >
                        Length {item.length}m
                      </div> */}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}