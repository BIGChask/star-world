/**
 * Main Menu Screen
 * Star Fox All-Range Mode 3D with WorldChain Web3 Economy
 */
import React, { useState, useEffect } from 'react';
import { GameMode } from '../types';
import {
  Gamepad2,
  Coins,
  HelpCircle,
  Sparkles,
  Zap,
  Volume2,
  VolumeX,
  Music,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { soundManager } from '../game/audio';
import { WLD_APP_ID } from '../utils/worldId';


interface MainMenuProps {
  onStartMode: (mode: GameMode) => void;
  walletBalance: number;
  onClaimFaucet: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartMode,
  walletBalance,
  onClaimFaucet,
}) => {
  const [showHelp, setShowHelp] = useState(false);
  const [isMuted, setIsMuted] = useState(soundManager.getIsMuted());

  useEffect(() => {
    // Attempt playback on mount
    soundManager.startBgm();

    const handleUnlockAudio = () => {
      soundManager.startBgm();
      window.removeEventListener('pointerdown', handleUnlockAudio);
      window.removeEventListener('keydown', handleUnlockAudio);
    };

    window.addEventListener('pointerdown', handleUnlockAudio);
    window.addEventListener('keydown', handleUnlockAudio);

    return () => {
      window.removeEventListener('pointerdown', handleUnlockAudio);
      window.removeEventListener('keydown', handleUnlockAudio);
    };
  }, []);

  const handleMuteToggle = () => {
    soundManager.startBgm();
    setIsMuted(soundManager.toggleMute());
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between p-4 sm:p-8 select-none overflow-y-auto bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
      {/* Background Starfield Grid Pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none" />

      {/* Top Header Bar: WorldChain Wallet & Sound */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-between">
        {/* WorldChain Wallet & World ID Status */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2.5 bg-slate-900/80 border border-cyan-500/30 rounded-xl px-3.5 py-2 backdrop-blur-md shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <div className="w-8 h-8 rounded-lg bg-cyan-950 border border-cyan-400/80 flex items-center justify-center text-cyan-300">
              <Coins size={18} />
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-rajdhani text-slate-400 flex items-center gap-1.5">
                <span>WorldChain Wallet</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              </div>
              <div className="text-sm font-orbitron font-bold text-white flex items-center gap-2">
                <span className="text-cyan-400">{walletBalance.toFixed(2)} WLD</span>
              </div>
            </div>
          </div>

          <div
            className="hidden sm:flex items-center gap-2 bg-slate-900/80 border border-emerald-500/30 rounded-xl px-3 py-2 backdrop-blur-md shadow-[0_0_15px_rgba(16,185,129,0.15)]"
            title={`World ID SDK App ID: ${WLD_APP_ID}`}
          >
            <div className="w-7 h-7 rounded-lg bg-emerald-950 border border-emerald-400/80 flex items-center justify-center text-emerald-400">
              <ShieldCheck size={16} />
            </div>
            <div className="leading-tight">
              <div className="text-[10px] font-rajdhani text-emerald-400 font-semibold flex items-center gap-1">
                <span>World ID SDK</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <div className="text-[11px] font-mono text-slate-300 truncate max-w-[120px]">
                {WLD_APP_ID ? `${WLD_APP_ID.slice(0, 10)}...` : 'Activo'}
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls: Sound & Help */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHelp(true)}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            title="Guía de Controles"
          >
            <HelpCircle size={18} />
          </button>

          <button
            onClick={handleMuteToggle}
            className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer flex items-center gap-1.5"
            title={isMuted ? 'Activar música y sonido' : 'Silenciar música y sonido'}
          >
            {isMuted ? <VolumeX size={18} /> : <Music size={18} className="text-cyan-400" />}
          </button>
        </div>
      </div>

      {/* Main Title Hero Section */}
      <div className="relative z-10 my-auto py-6 flex flex-col items-center text-center max-w-2xl">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-orbitron font-semibold tracking-widest mb-3 glow-cyan">
          <Sparkles size={13} /> COMBATE AÉREO 3D
        </div>

        <h1 className="text-4xl sm:text-6xl font-orbitron font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-200 to-sky-500 tracking-wider drop-shadow-[0_0_30px_rgba(56,189,248,0.4)]">
          STAR WORLD
        </h1>
        <div className="text-lg sm:text-2xl font-orbitron font-bold text-amber-400 tracking-[0.25em] -mt-1 sm:-mt-2 mb-2 glow-amber">
          ALL-RANGE MODE 3D
        </div>

        <p className="text-xs sm:text-sm font-rajdhani text-slate-300 max-w-lg mb-8 leading-relaxed">
          Combate en una arena espacial 3D cerrada contra 7 pilotos IA. Realiza maniobras acrobáticas
          de 360°, U-Turns, y compite en el torneo PvP con economía WLD en WorldChain.
        </p>

        {/* Mode Selection Cards */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          {/* Card 1: Entrenamiento */}
          <div
            onClick={() => onStartMode('TRAINING')}
            className="group relative p-5 rounded-2xl bg-slate-900/70 border-2 border-slate-700 hover:border-cyan-400 transition-all duration-300 backdrop-blur-md cursor-pointer hover:shadow-[0_0_25px_rgba(6,182,212,0.35)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-600 flex items-center justify-center text-cyan-400 group-hover:bg-cyan-950 group-hover:border-cyan-400 transition-colors">
                  <Gamepad2 size={22} />
                </div>
                <span className="text-[10px] font-orbitron font-bold px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500 text-emerald-300">
                  GRATIS
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-orbitron font-bold text-white group-hover:text-cyan-300 transition-colors">
                Modo Entrenamiento
              </h3>
              <p className="text-xs font-rajdhani text-slate-400 mt-1">
                8 participantes en batalla local (Tú vs 7 Bots IA). Respawn continuo, sin costo, ideal para dominar el vuelo y apuntado.
              </p>
            </div>

            <button className="mt-5 w-full py-2.5 rounded-xl bg-slate-800 group-hover:bg-cyan-600 text-white font-orbitron font-bold text-xs tracking-wider transition-all flex items-center justify-center gap-2">
              JUGAR AHORA <Zap size={14} />
            </button>
          </div>

          {/* Card 2: Arena PvP (1 WLD) */}
          <div
            onClick={() => onStartMode('WLD_ARENA')}
            className="group relative p-5 rounded-2xl bg-gradient-to-b from-slate-900/90 to-sky-950/50 border-2 border-cyan-500/60 hover:border-cyan-300 transition-all duration-300 backdrop-blur-md cursor-pointer hover:shadow-[0_0_30px_rgba(56,189,248,0.5)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-950 border border-cyan-400 flex items-center justify-center text-cyan-300 shadow-[0_0_10px_#38bdf8]">
                  <Coins size={22} />
                </div>
                <span className="text-[10px] font-orbitron font-bold px-2 py-0.5 rounded bg-cyan-950 border border-cyan-400 text-cyan-300">
                  WORLDCHAIN
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-orbitron font-bold text-white group-hover:text-cyan-300 transition-colors">
                Arena PvP (1 WLD)
              </h3>
              <p className="text-xs font-rajdhani text-slate-300 mt-1">
                Pozo total de 8 WLD. Eliminación definitiva (muerte permanente en la sala).
              </p>

              {/* Economy info */}
              <div className="mt-3 p-2 rounded-lg bg-slate-950/80 border border-cyan-500/20 text-[11px] font-mono space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span>Entrada:</span>
                  <span className="text-cyan-400 font-bold">1.00 WLD</span>
                </div>
                <div className="flex justify-between">
                  <span>Ganador (1°):</span>
                  <span className="text-emerald-400 font-bold">6.00 WLD</span>
                </div>
                <div className="flex justify-between text-slate-400 text-[10px]">
                  <span>Fee Desarrollador:</span>
                  <span>2.00 WLD</span>
                </div>
              </div>
            </div>

            <button className="mt-4 w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 text-slate-950 font-orbitron font-bold text-xs tracking-wider transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(56,189,248,0.4)]">
              INGRESAR A LA ARENA (1 WLD) <ExternalLink size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Footer info */}
      <div className="relative z-10 w-full max-w-5xl flex items-center justify-center text-xs text-slate-500 font-rajdhani">
        <span>© Prototipo 3D WebGL con Three.js & WorldChain Mini App. Star World All-Range Mode.</span>
      </div>

      {/* Controls Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border-2 border-cyan-500/50 rounded-2xl p-6 shadow-[0_0_30px_rgba(6,182,212,0.3)]">
            <h3 className="text-lg font-orbitron font-bold text-white mb-4 flex items-center gap-2">
              <HelpCircle className="text-cyan-400" /> Guía de Controles
            </h3>

            <div className="space-y-4 text-xs font-rajdhani text-slate-300">
              <div>
                <h4 className="font-orbitron text-cyan-300 font-bold mb-1">📱 Pantalla Táctil / Mobile</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li><strong>Joystick Virtual (Izq):</strong> Arrastra para cabecear (Pitch) y girar (Yaw).</li>
                  <li><strong>Botón DISPARO:</strong> Toca o mantén presionado para ráfaga continua.</li>
                  <li><strong>Botón IMPULSO/BOOST:</strong> Acelera a máxima velocidad.</li>
                  <li><strong>Botón FRENO/BRAKE:</strong> Reduce velocidad para giros cerrados.</li>
                  <li><strong>Botón U-TURN / LOOP:</strong> Maniobras especiales 180° y 360°.</li>
                </ul>
              </div>

              <div>
                <h4 className="font-orbitron text-amber-300 font-bold mb-1">⌨️ Teclado (PC / Laptop)</h4>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  <li><strong>W / S o Flechas:</strong> Cabeceo (Pitch arriba / abajo).</li>
                  <li><strong>A / D o Flechas:</strong> Giro y alabeo (Yaw & Roll).</li>
                  <li><strong>Barra Espaciadora:</strong> Disparar lásers frontales.</li>
                  <li><strong>Shift (Izq):</strong> Impulso / Turbo Boost.</li>
                  <li><strong>Ctrl o B:</strong> Freno desacelerador.</li>
                  <li><strong>E:</strong> Vuelta en U (U-Turn 180°).</li>
                  <li><strong>Q:</strong> Vuelta completa (Somersault 360°).</li>
                  <li><strong>R:</strong> Barrel Roll (deflexión de disparos).</li>
                </ul>
              </div>
            </div>

            <button
              onClick={() => setShowHelp(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-cyan-600 text-slate-950 font-orbitron font-bold text-xs tracking-wider hover:bg-cyan-500 transition-colors"
            >
              ENTENDIDO
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
