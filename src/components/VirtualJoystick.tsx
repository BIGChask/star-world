/**
 * Virtual Analog Touch Joystick for Mobile & Tablet Controls
 * Controls Pitch (Y) and Yaw/Steering (X)
 */
import React, { useRef, useState, useCallback, useEffect } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
  size?: number;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove, size = 150 }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [knobPos, setKnobPos] = useState({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);
  const activeTouchId = useRef<number | null>(null);

  const radius = size / 2;
  const maxDistance = radius * 0.7;

  const handlePointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      let dx = clientX - centerX;
      let dy = clientY - centerY;

      const dist = Math.hypot(dx, dy);
      if (dist > maxDistance) {
        dx = (dx / dist) * maxDistance;
        dy = (dy / dist) * maxDistance;
      }

      setKnobPos({ x: dx, y: dy });

      // Normalize between -1 and 1
      const normX = dx / maxDistance;
      const normY = dy / maxDistance;
      onMove(normX, normY);
    },
    [maxDistance, onMove]
  );

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    if (activeTouchId.current !== null) return;
    const touch = e.changedTouches[0];
    activeTouchId.current = touch.identifier;
    setIsActive(true);
    handlePointer(touch.clientX, touch.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === activeTouchId.current) {
        handlePointer(touch.clientX, touch.clientY);
        break;
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === activeTouchId.current) {
        activeTouchId.current = null;
        setIsActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove(0, 0);
        break;
      }
    }
  };

  // Mouse fallback for desktop testing with mouse drag
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsActive(true);
    handlePointer(e.clientX, e.clientY);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isActive && activeTouchId.current === null) {
        handlePointer(e.clientX, e.clientY);
      }
    };

    const handleMouseUp = () => {
      if (isActive && activeTouchId.current === null) {
        setIsActive(false);
        setKnobPos({ x: 0, y: 0 });
        onMove(0, 0);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isActive, handlePointer, onMove]);

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onMouseDown={handleMouseDown}
      style={{ width: size, height: size }}
      className="relative select-none touch-none cursor-pointer flex items-center justify-center rounded-full bg-slate-950/60 border-2 border-cyan-500/40 backdrop-blur-md shadow-[0_0_20px_rgba(6,182,212,0.25)]"
    >
      {/* Directional Arrow Triangles matching screenshot */}
      <div className="absolute top-2.5 text-cyan-400/60 text-xs">▲</div>
      <div className="absolute bottom-2.5 text-cyan-400/60 text-xs">▼</div>
      <div className="absolute left-2.5 text-cyan-400/60 text-xs">◄</div>
      <div className="absolute right-2.5 text-cyan-400/60 text-xs">►</div>

      {/* Outer concentric guide ring */}
      <div className="w-28 h-28 rounded-full border border-cyan-400/25 pointer-events-none" />

      {/* Inner Movable Thumb Knob */}
      <div
        style={{
          transform: `translate(${knobPos.x}px, ${knobPos.y}px)`,
          transition: isActive ? 'none' : 'transform 0.15s ease-out',
        }}
        className={`w-14 h-14 rounded-full flex items-center justify-center pointer-events-none ${
          isActive
            ? 'bg-gradient-to-b from-cyan-400 to-sky-600 border-2 border-white shadow-[0_0_16px_rgba(56,189,248,0.9)]'
            : 'bg-gradient-to-b from-cyan-900/80 to-slate-800 border-2 border-cyan-400/60 shadow-[0_0_10px_rgba(6,182,212,0.4)]'
        }`}
      >
        <div className="w-4 h-4 rounded-full bg-cyan-200/80" />
      </div>
    </div>
  );
};
