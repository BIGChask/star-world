/**
 * In-Game Sci-Fi Arcade HUD Overlay
 * Replicating the Star Fox All-Range Mode screenshot with precision
 */
import React, { useState } from 'react';
import { PlayerStats, ShipParticipant, GameMode } from '../types';
import { Radar } from './Radar';
import { VirtualJoystick } from './VirtualJoystick';
import { soundManager } from '../game/audio';
import { Volume2, VolumeX, Flame, RotateCcw, Crosshair, Music } from 'lucide-react';

interface HUDProps {
  mode: GameMode;
  stats: PlayerStats;
  participants: ShipParticipant[];
  onSteer: (pitch: number, yaw: number) => void;
  onFireChange: (isFiring: boolean) => void;
  onBoostChange: (isBoosting: boolean) => void;
  onBrakeChange: (isBraking: boolean) => void;
  onSpecialManeuver: (type: 'UTURN' | 'SOMERSAULT' | 'BARREL_ROLL') => void;
  onExitToMenu: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  mode,
  stats,
  participants,
  onSteer,
  onFireChange,
  onBoostChange,
  onBrakeChange,
  onSpecialManeuver,
  onExitToMenu,
}) => {
  const [isMuted, setIsMuted] = useState(soundManager.getIsMuted());
  const [maneuverMode, setManeuverMode] = useState<'UTURN' | 'SOMERSAULT'>('UTURN');

  const aliveCount = participants.filter((p) => !p.isDead).length;

  const handleToggleMute = () => {
    const muted = soundManager.toggleMute();
    setIsMuted(muted);
  };

  // Shield color
  const shieldColor =
    stats.shields > 55
      ? 'from-emerald-400 to-green-500 shadow-[0_0_12px_rgba(34,197,94,0.8)]'
      : stats.shields > 25
      ? 'from-amber-400 to-yellow-500 shadow-[0_0_12px_rgba(245,158,11,0.8)]'
      : 'from-rose-500 to-red-600 shadow-[0_0_14px_rgba(239,68,68,0.9)] animate-pulse';

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-5 select-none overflow-hidden">
      {/* 1. TOP SECTION: Scoreboard (Left), Boundary Alert (Center), Radar (Right) */}
      <div className="flex items-start justify-between w-full relative z-20">
        {/* TOP-LEFT: Rank Badge + Mode Title + Participants Table */}
        <div className="flex flex-col gap-1 max-w-[280px] sm:max-w-xs">
          <div className="flex items-center gap-2.5">
            {/* Rank Badge [ 1 ] */}
            <div className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-lg bg-sky-950/80 border-2 border-cyan-400 text-cyan-300 font-orbitron font-bold text-xl shadow-[0_0_12px_rgba(56,189,248,0.6)]">
              {stats.rank}
            </div>

            {/* Room Info */}
            <div className="leading-tight">
              <div className="text-sm sm:text-base font-orbitron font-bold text-white tracking-wide drop-shadow-md">
                {mode === 'WLD_ARENA' ? 'WLD Arena PvP - 8 Jugadores' : 'Modo Entrenamiento - 8 Bots'}
              </div>
              <div className="text-xs sm:text-sm font-rajdhani font-semibold text-slate-300 flex items-center gap-3">
                <span>Jugadores vivos: <strong className="text-cyan-400">{aliveCount}/8</strong></span>
                <span>Bajas: <strong className="text-amber-400">{stats.kills}</strong></span>
              </div>
            </div>
          </div>

          {/* Ranking List matching screenshot */}
          <div className="mt-1 bg-slate-950/60 border border-cyan-500/20 rounded-md p-1.5 backdrop-blur-sm shadow-lg max-h-36 overflow-hidden">
            {participants.slice(0, 7).map((p, idx) => {
              const isMe = p.isPlayer;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between text-xs sm:text-sm px-1.5 py-0.5 rounded ${
                    isMe
                      ? 'bg-amber-500/25 text-amber-300 font-bold border-l-2 border-amber-400'
                      : p.isDead
                      ? 'text-slate-500 line-through opacity-60'
                      : 'text-slate-200'
                  }`}
                >
                  <span className="truncate max-w-[140px]">
                    {idx + 1}. {p.name}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 ml-2">
                    {p.isDead ? 'ELIMINADO' : `${p.kills} K`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* TOP-CENTER: BOUNDARY ALERT WARNING */}
        {stats.alertBoundary && (
          <div className="absolute left-1/2 -translate-x-1/2 top-4 sm:top-6 pointer-events-none flex flex-col items-center animate-bounce">
            <div className="px-5 py-2 rounded-lg bg-red-950/80 border-2 border-red-500 text-amber-300 font-orbitron font-extrabold text-base sm:text-xl tracking-wider glow-amber text-center shadow-[0_0_25px_rgba(239,68,68,0.9)]">
              ¡ALERTA: LÍMITE DE LA ARENA!
            </div>
            <div className="text-[11px] font-rajdhani text-red-300 uppercase tracking-widest mt-1">
              Gira hacia el centro para evitar daños
            </div>
          </div>
        )}

        {/* TOP-RIGHT: Sound Toggle & Radar */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              onClick={handleToggleMute}
              className={`px-2 py-1.5 rounded-md border flex items-center gap-1.5 text-xs font-rajdhani font-semibold transition-colors ${
                isMuted
                  ? 'bg-slate-900/80 border-slate-700 text-slate-400'
                  : 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.3)]'
              }`}
              title={isMuted ? 'Activar música y efectos' : 'Silenciar música y efectos'}
            >
              {isMuted ? <VolumeX size={15} /> : <Music size={15} className="animate-pulse" />}
              <span className="hidden sm:inline">{isMuted ? 'MUTE' : 'BGM ON'}</span>
            </button>
            <button
              onClick={onExitToMenu}
              className="px-2.5 py-1 rounded-md bg-rose-950/80 border border-rose-500/40 text-rose-300 text-xs font-rajdhani font-bold hover:bg-rose-900 transition-colors"
            >
              Salir
            </button>
          </div>

          <Radar participants={participants} arenaRadius={280} />
        </div>
      </div>

      {/* 2. CENTER RETICLE / SPEED / MANEUVER INDICATOR */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
        {/* Sci-Fi Center Crosshair */}
        <div className="w-10 h-10 border border-cyan-400/40 rounded-full flex items-center justify-center">
          <div className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#38bdf8]" />
        </div>

        {/* Maneuver In Progress Display */}
        {stats.currentManeuver !== 'NONE' && (
          <div className="mt-4 px-3 py-1 rounded bg-sky-900/80 border border-sky-400 text-sky-200 text-xs font-orbitron tracking-widest animate-pulse">
            {stats.currentManeuver === 'UTURN' && 'MANIOBRA: U-TURN 180°'}
            {stats.currentManeuver === 'SOMERSAULT' && 'MANIOBRA: SOMERSAULT 360°'}
            {stats.currentManeuver === 'BARREL_ROLL' && 'BARREL ROLL ACTIVO'}
          </div>
        )}

        {/* Speedometer */}
        <div className="mt-2 text-[11px] font-orbitron tracking-widest text-cyan-300/80">
          VELOCIDAD: {stats.speed} KM/S
        </div>
      </div>

      {/* 3. BOTTOM SECTION: Virtual Joystick (Left), Shields (Center), Action Buttons (Right) */}
      <div className="flex items-end justify-between w-full relative z-20 pb-1">
        {/* BOTTOM-LEFT: Virtual Touch Joystick */}
        <div className="pointer-events-auto">
          <VirtualJoystick onMove={onSteer} size={135} />
        </div>

        {/* BOTTOM-CENTER: Shields Health Bar */}
        <div className="flex flex-col items-center gap-1 mb-1 sm:mb-2">
          <div className="font-orbitron font-bold text-sm sm:text-base text-cyan-300 tracking-wider flex items-center gap-2 drop-shadow-md">
            <span>ESCUDOS:</span>
            <span className={stats.shields <= 25 ? 'text-rose-400 font-extrabold' : 'text-emerald-300 font-extrabold'}>
              {stats.shields}%
            </span>
          </div>

          {/* Trapezoidal Neon Health Bar matching screenshot */}
          <div className="relative w-48 sm:w-64 h-4 sm:h-5 bg-slate-950/80 border border-cyan-500/50 rounded-sm overflow-hidden p-0.5 shadow-[0_0_12px_rgba(6,182,212,0.3)]">
            <div
              style={{ width: `${stats.shields}%` }}
              className={`h-full rounded-sm bg-gradient-to-r transition-all duration-150 ${shieldColor}`}
            />
          </div>

          {/* Boost Energy Meter */}
          <div className="w-40 sm:w-52 flex items-center gap-1.5 mt-0.5">
            <span className="text-[10px] font-orbitron text-sky-300">BOOST</span>
            <div className="flex-1 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-sky-600/40">
              <div
                style={{ width: `${stats.boostEnergy}%` }}
                className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-100 shadow-[0_0_6px_#38bdf8]"
              />
            </div>
          </div>
        </div>

        {/* BOTTOM-RIGHT: 4 Circular Action Buttons matching screenshot */}
        <div className="pointer-events-auto grid grid-cols-2 gap-2 sm:gap-3">
          {/* Button 1: DISPARO (Fire Lasers) */}
          <button
            onPointerDown={() => onFireChange(true)}
            onPointerUp={() => onFireChange(false)}
            onPointerLeave={() => onFireChange(false)}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-full arcade-btn flex flex-col items-center justify-center p-1 cursor-pointer transition-transform"
          >
            <Crosshair className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-300 drop-shadow-[0_0_8px_#38bdf8]" />
            <span className="text-[9px] sm:text-[11px] font-orbitron font-bold text-cyan-200 mt-0.5 tracking-wider">
              DISPARO
            </span>
          </button>

          {/* Button 2: IMPULSO / BOOST */}
          <button
            onPointerDown={() => onBoostChange(true)}
            onPointerUp={() => onBoostChange(false)}
            onPointerLeave={() => onBoostChange(false)}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full arcade-btn flex flex-col items-center justify-center p-1 cursor-pointer transition-transform ${
              stats.isBoosting ? 'border-sky-300 bg-sky-900/90 shadow-[0_0_20px_#38bdf8]' : ''
            }`}
          >
            <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-sky-300 drop-shadow-[0_0_8px_#38bdf8]" />
            <span className="text-[8px] sm:text-[10px] font-orbitron font-bold text-sky-200 leading-tight text-center mt-0.5">
              IMPULSO<br />/BOOST
            </span>
          </button>

          {/* Button 3: FRENO / BRAKE */}
          <button
            onPointerDown={() => onBrakeChange(true)}
            onPointerUp={() => onBrakeChange(false)}
            onPointerLeave={() => onBrakeChange(false)}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full arcade-btn flex flex-col items-center justify-center p-1 cursor-pointer transition-transform ${
              stats.isBraking ? 'border-amber-400 bg-amber-950/90 shadow-[0_0_20px_#f59e0b]' : ''
            }`}
          >
            <div className="w-4 h-1 sm:w-5 sm:h-1.5 bg-cyan-300 rounded mb-1 shadow-[0_0_6px_#38bdf8]" />
            <span className="text-[8px] sm:text-[10px] font-orbitron font-bold text-cyan-200 leading-tight text-center">
              FRENO<br />/BRAKE
            </span>
          </button>

          {/* Button 4: U-TURN / SOMERSAULT */}
          <div className="relative">
            <button
              onClick={() => onSpecialManeuver(maneuverMode)}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full arcade-btn flex flex-col items-center justify-center p-1 cursor-pointer transition-transform hover:scale-105 active:scale-95"
            >
              <RotateCcw className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-300 drop-shadow-[0_0_8px_#38bdf8]" />
              <span className="text-[9px] sm:text-[11px] font-orbitron font-bold text-cyan-200 mt-0.5 tracking-wider">
                {maneuverMode === 'UTURN' ? 'U-TURN' : 'LOOP'}
              </span>
            </button>

            {/* Quick Switch Toggle above button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setManeuverMode((prev) => (prev === 'UTURN' ? 'SOMERSAULT' : 'UTURN'));
              }}
              className="absolute -top-3 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-slate-900 border border-cyan-500 text-[8px] font-orbitron text-cyan-300 whitespace-nowrap"
            >
              {maneuverMode === 'UTURN' ? '⇄ Loop 360°' : '⇄ U-Turn'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
