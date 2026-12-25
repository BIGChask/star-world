/**
 * Circular 2D HUD Radar / Mini-map
 * Tracks player in center (green) and 7 enemy bots (red dots) in real time
 */
import React, { useEffect, useRef } from 'react';
import { ShipParticipant } from '../types';

interface RadarProps {
  participants: ShipParticipant[];
  arenaRadius: number;
}

export const Radar: React.FC<RadarProps> = ({ participants, arenaRadius }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let sweepAngle = 0;

    const render = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const radarR = w * 0.44;

      ctx.clearRect(0, 0, w, h);

      // 1. Radar Base Glow & Disk
      const bgGrad = ctx.createRadialGradient(cx, cy, 5, cx, cy, radarR);
      bgGrad.addColorStop(0, 'rgba(6, 40, 30, 0.75)');
      bgGrad.addColorStop(0.8, 'rgba(10, 25, 20, 0.85)');
      bgGrad.addColorStop(1, 'rgba(5, 15, 12, 0.95)');

      ctx.beginPath();
      ctx.arc(cx, cy, radarR, 0, Math.PI * 2);
      ctx.fillStyle = bgGrad;
      ctx.fill();

      // Outer Bezel Rim
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.5)';
      ctx.stroke();

      // Outer glow circle
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(cx, cy, radarR + 2, 0, Math.PI * 2);
      ctx.stroke();

      // 2. Concentric Range Rings
      const ringSteps = [0.33, 0.66, 1.0];
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.22)';
      for (const step of ringSteps) {
        ctx.beginPath();
        ctx.arc(cx, cy, radarR * step, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Crosshair Axes
      ctx.beginPath();
      ctx.moveTo(cx - radarR, cy);
      ctx.lineTo(cx + radarR, cy);
      ctx.moveTo(cx, cy - radarR);
      ctx.lineTo(cx, cy + radarR);
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.stroke();

      // 4. Rotating Radar Sweep Line
      sweepAngle += 0.04;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radarR, sweepAngle, sweepAngle + 0.35);
      ctx.closePath();
      const sweepGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radarR);
      sweepGrad.addColorStop(0, 'rgba(74, 222, 128, 0.35)');
      sweepGrad.addColorStop(1, 'rgba(74, 222, 128, 0.0)');
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      // 5. Participants Positioning
      const player = participants.find((p) => p.isPlayer);
      const playerPos = player ? player.mesh.position : null;
      const playerRotY = player ? player.mesh.rotation.y : 0;

      // Draw enemies relative to arena or player
      for (const p of participants) {
        if (p.isDead) continue;

        if (p.isPlayer) {
          // Center green dot & direction chevron
          ctx.save();
          ctx.translate(cx, cy);
          ctx.beginPath();
          ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#22c55e'; // Bright green
          ctx.shadowColor = '#22c55e';
          ctx.shadowBlur = 8;
          ctx.fill();

          // Heading cone
          ctx.beginPath();
          ctx.moveTo(0, -9);
          ctx.lineTo(-4, 0);
          ctx.lineTo(4, 0);
          ctx.closePath();
          ctx.fillStyle = '#4ade80';
          ctx.fill();
          ctx.restore();
        } else if (playerPos) {
          // Calculate relative position rotated by player's orientation
          const dx = p.mesh.position.x - playerPos.x;
          const dz = p.mesh.position.z - playerPos.z;

          // Rotate by negative player yaw so "up" on radar is forward for the player!
          const angle = -playerRotY;
          const rx = dx * Math.cos(angle) - dz * Math.sin(angle);
          const rz = dx * Math.sin(angle) + dz * Math.cos(angle);

          // Scale to radar coordinates (max range approx arena radius)
          const scale = (radarR * 0.9) / arenaRadius;
          const px = cx + rx * scale;
          const py = cy + rz * scale;

          // Clamp within radar circle
          const distFromCenter = Math.hypot(px - cx, py - cy);
          const drawX = distFromCenter < radarR - 4 ? px : cx + ((px - cx) / distFromCenter) * (radarR - 6);
          const drawY = distFromCenter < radarR - 4 ? py : cy + ((py - cy) / distFromCenter) * (radarR - 6);

          // Draw red glowing enemy dot
          ctx.beginPath();
          ctx.arc(drawX, drawY, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444'; // Neon red
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 6;
          ctx.fill();

          // Altitude indicator (tick line above or below dot)
          const dy = p.mesh.position.y - playerPos.y;
          if (Math.abs(dy) > 10) {
            ctx.beginPath();
            ctx.moveTo(drawX, drawY);
            ctx.lineTo(drawX, drawY - Math.sign(dy) * 4);
            ctx.strokeStyle = '#f87171';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [participants, arenaRadius]);

  return (
    <div className="relative pointer-events-auto">
      <canvas
        ref={canvasRef}
        width={130}
        height={130}
        className="w-[110px] h-[110px] sm:w-[130px] sm:h-[130px] rounded-full drop-shadow-[0_0_12px_rgba(34,197,94,0.35)]"
      />
    </div>
  );
};
