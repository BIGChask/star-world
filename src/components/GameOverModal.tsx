/**
 * Game Over & Victory Modal
 * Displays match statistics, rank, WLD winnings, and restart options
 */
import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { GameMode } from '../types';
import { Trophy, Skull, RefreshCw, Home, Award } from 'lucide-react';
import { soundManager } from '../game/audio';

interface GameOverModalProps {
  won: boolean;
  rank: number;
  kills: number;
  mode: GameMode;
  onRestart: () => void;
  onMainMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  won,
  rank,
  kills,
  mode,
  onRestart,
  onMainMenu,
}) => {
  useEffect(() => {
    soundManager.stopBgm();
    if (won) {
      soundManager.playVictory();
      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#22c55e', '#f59e0b', '#ffffff'],
      });
    } else {
      soundManager.playDefeat();
    }
  }, [won]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-900 border-2 border-cyan-500/50 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_rgba(6,182,212,0.35)] text-center relative overflow-hidden">
        {/* Top Glow bar */}
        <div
          className={`absolute top-0 left-0 right-0 h-2 ${
            won ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 shadow-[0_0_15px_#22c55e]' : 'bg-red-500 shadow-[0_0_15px_#ef4444]'
          }`}
        />

        {/* Icon & Title */}
        <div className="flex flex-col items-center mb-4">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center mb-3 ${
              won
                ? 'bg-emerald-950 border-2 border-emerald-400 text-emerald-300 shadow-[0_0_20px_#22c55e]'
                : 'bg-red-950 border-2 border-red-500 text-red-400 shadow-[0_0_20px_#ef4444]'
            }`}
          >
            {won ? <Trophy size={32} /> : <Skull size={32} />}
          </div>

          <h2 className="text-2xl sm:text-3xl font-orbitron font-extrabold text-white tracking-wider">
            {won ? '¡VICTORIA EN LA ARENA!' : 'NAVE DESTRUIDA'}
          </h2>
          <p className="text-xs sm:text-sm font-rajdhani text-slate-400 mt-1">
            {won
              ? 'Has demostrado ser el piloto as definitivo del espacio'
              : 'Los escudos colapsaron ante el fuego enemigo'}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-4 mb-6">
          <div className="flex flex-col items-center p-2 rounded-lg bg-slate-900/50">
            <span className="text-xs text-slate-400 font-rajdhani">Posición Final</span>
            <span className="text-xl sm:text-2xl font-orbitron font-bold text-cyan-300">
              #{rank} de 8
            </span>
          </div>
          <div className="flex flex-col items-center p-2 rounded-lg bg-slate-900/50">
            <span className="text-xs text-slate-400 font-rajdhani">Bajas Logradas</span>
            <span className="text-xl sm:text-2xl font-orbitron font-bold text-amber-400">
              {kills} Kills
            </span>
          </div>
        </div>

        {/* WorldChain Prize payout in WLD Mode */}
        {mode === 'WLD_ARENA' && (
          <div className="mb-6 p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-950/30 text-left font-rajdhani">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-slate-300 flex items-center gap-1.5">
                <Award size={14} className="text-cyan-400" />
                Recompensa WorldChain:
              </span>
              <span className={`text-sm font-orbitron font-bold ${won ? 'text-emerald-400' : 'text-slate-400'}`}>
                {won ? '+6.00 WLD' : '0.00 WLD'}
              </span>
            </div>
            {won && (
              <p className="text-[11px] font-mono text-cyan-400/80 truncate">
                Tx: 0x9e4b7c12f88301...a512
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              soundManager.startBgm();
              onRestart();
            }}
            className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 text-slate-950 font-orbitron font-bold text-sm tracking-wider flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-[0_0_15px_rgba(56,189,248,0.5)] cursor-pointer"
          >
            <RefreshCw size={18} /> JUGAR DE NUEVO
          </button>
          <button
            onClick={() => {
              soundManager.startBgm();
              onMainMenu();
            }}
            className="flex-1 py-3 px-4 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 font-orbitron font-bold text-sm tracking-wider flex items-center justify-center gap-2 hover:bg-slate-700 active:scale-95 transition-all cursor-pointer"
          >
            <Home size={18} /> MENÚ PRINCIPAL
          </button>
        </div>
      </div>
    </div>
  );
};
