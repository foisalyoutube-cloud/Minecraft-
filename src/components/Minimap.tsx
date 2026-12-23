import React, { useEffect, useRef } from 'react';

interface MinimapProps {
  coords: { x: number; y: number; z: number };
  facing: string;
  zoomRadius: number;
  onAttachCanvas: (canvas: HTMLCanvasElement | null) => void;
  onCycleZoom: () => void;
}

export const Minimap: React.FC<MinimapProps> = ({
  coords,
  facing,
  zoomRadius,
  onAttachCanvas,
  onCycleZoom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    onAttachCanvas(canvasRef.current);
    return () => {
      onAttachCanvas(null);
    };
  }, [onAttachCanvas]);

  return (
    <div className="voxel-panel rounded-md p-1.5 flex flex-col items-center gap-1 pointer-events-auto w-[142px] sm:w-[154px]">
      {/* Interactive radar compass dial (click to cycle zoom) */}
      <button
        type="button"
        onClick={onCycleZoom}
        title={`Minimap radar (${zoomRadius} block radius) — click to zoom`}
        aria-label="Cycle minimap zoom"
        className="relative w-[126px] h-[126px] sm:w-[138px] sm:h-[138px] rounded-full overflow-hidden border-2 border-[#594f42] bg-[#151816] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f4c868]"
        style={{
          boxShadow: 'inset 0 0 12px rgba(0,0,0,0.65)',
        }}
      >
        <canvas
          ref={canvasRef}
          width={140}
          height={140}
          className="w-full h-full block pixel-art"
        />

        {/* Subtle circular radar range ring */}
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <circle
            cx="50"
            cy="50"
            r="26"
            fill="none"
            stroke="rgba(255,248,225,0.16)"
            strokeWidth="0.8"
            strokeDasharray="2 3"
          />
          <line x1="50" y1="6" x2="50" y2="14" stroke="rgba(244,200,104,0.55)" strokeWidth="1" />
          <line x1="50" y1="86" x2="50" y2="94" stroke="rgba(255,248,225,0.28)" strokeWidth="0.9" />
          <line x1="6" y1="50" x2="14" y2="50" stroke="rgba(255,248,225,0.28)" strokeWidth="0.9" />
          <line x1="86" y1="50" x2="94" y2="50" stroke="rgba(255,248,225,0.28)" strokeWidth="0.9" />
        </svg>

        {/* Crisp north-up cardinal markers */}
        <span className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 text-[10px] font-bold leading-none text-[#f4c868] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          N
        </span>
        <span className="pointer-events-none absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-semibold leading-none text-[#e7dfd1]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          S
        </span>
        <span className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 text-[9px] font-semibold leading-none text-[#e7dfd1]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          E
        </span>
        <span className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 text-[9px] font-semibold leading-none text-[#e7dfd1]/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          W
        </span>
      </button>

      {/* Player coordinates & heading */}
      <div className="w-full flex items-center justify-between px-1 text-[10px] leading-tight text-[#f4eee0] tabular-nums">
        <span className="font-medium tracking-tight truncate">
          {coords.x}, {coords.y}, {coords.z}
        </span>
        <span className="text-[#f4c868] font-semibold shrink-0 ml-1">
          {facing.charAt(0)}
        </span>
      </div>
    </div>
  );
};
