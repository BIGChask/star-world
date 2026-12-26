/**
 * Strict 8-Human PvP Arena Waiting Lobby Modal
 * Never starts the match until 8/8 verified human players are connected.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Users, ShieldCheck, AlertTriangle, X } from 'lucide-react';
import { PvpMatchConfig, PvpPlayerInfo, VerifiedPaymentProof } from '../types';

interface PvpLobbyModalProps {
  paymentProof: VerifiedPaymentProof;
  walletAddress: string | null;
  onMatchStart: (config: PvpMatchConfig) => void;
  onCancel: () => void;
}

const REQUIRED_PLAYERS = 8;

export const PvpLobbyModal: React.FC<PvpLobbyModalProps> = ({
  paymentProof,
  walletAddress,
  onMatchStart,
  onCancel,
}) => {
  const [players, setPlayers] = useState<PvpPlayerInfo[]>([]);
  const [localPlayerId, setLocalPlayerId] = useState<string>('');
  const [roomId, setRoomId] = useState<string>('');
  const [statusText, setStatusText] = useState<string>('Conectando al servidor PvP...');
  const [error, setError] = useState<string>('');
  const wsRef = useRef<WebSocket | null>(null);
  const localPlayerIdRef = useRef<string>('');
  const startedRef = useRef(false);

  useEffect(() => {
    const wsUrl = (import.meta as unknown as { env?: Record<string, string> }).env
      ?.VITE_MULTIPLAYER_WS_URL;

    if (!wsUrl) {
      setError(
        'Servidor multijugador aún no configurado (falta VITE_MULTIPLAYER_WS_URL en Vercel). La Arena PvP requiere 8 humanos conectados antes de iniciar.'
      );
      return;
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatusText('Verificando entrada de 1 WLD en el lobby...');
      ws.send(
        JSON.stringify({
          type: 'JOIN_ARENA',
          transactionId: paymentProof.transactionId,
          reference: paymentProof.reference,
          walletAddress: walletAddress || '',
          playerName: 'Piloto',
        })
      );
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'ERROR') {
          setError(msg.error || 'No se pudo unir a la sala.');
          return;
        }
        if (msg.type === 'JOINED') {
          localPlayerIdRef.current = msg.playerId;
          setLocalPlayerId(msg.playerId);
          setRoomId(msg.roomId);
          setStatusText('Esperando a completar 8 jugadores humanos...');
          return;
        }
        if (msg.type === 'LOBBY_UPDATE') {
          setPlayers(msg.players || []);
          setRoomId(msg.roomId || '');
          setStatusText(
            `Esperando pilotos (${msg.count}/${msg.required || REQUIRED_PLAYERS})...`
          );
          return;
        }
        if (msg.type === 'MATCH_START') {
          startedRef.current = true;
          onMatchStart({
            ws,
            localPlayerId: localPlayerIdRef.current || msg.localPlayerId,
            players: msg.players || [],
          });
        }
      } catch {
        // Ignore malformed packets
      }
    };

    ws.onerror = () => {
      setError('No se pudo conectar al servidor multijugador WebSocket.');
    };

    ws.onclose = () => {
      if (!startedRef.current) {
        setError((prev) => prev || 'Conexión cerrada con el lobby PvP.');
      }
    };

    return () => {
      if (!startedRef.current && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };
  }, [paymentProof, onMatchStart]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-900 border-2 border-cyan-500/60 rounded-xl p-6 shadow-[0_0_30px_rgba(6,182,212,0.35)]">
        <div className="flex items-center justify-between border-b border-cyan-500/30 pb-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-400 flex items-center justify-center text-cyan-300">
              <Users size={22} />
            </div>
            <div>
              <h3 className="text-lg font-orbitron font-bold text-white">
                ARENA PVP — SALA 8/8
              </h3>
              <p className="text-xs font-rajdhani text-cyan-300">
                {roomId ? `Sala: ${roomId}` : 'Matchmaking estricto (solo humanos)'}
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              wsRef.current?.close();
              onCancel();
            }}
            className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
            title="Salir del lobby"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex items-center justify-between bg-slate-950/80 border border-slate-800 rounded-lg px-4 py-3 mb-4 font-rajdhani">
          <div className="flex items-center gap-2 text-sm text-cyan-200">
            {!error ? (
              <Loader2 size={16} className="animate-spin text-cyan-400" />
            ) : (
              <AlertTriangle size={16} className="text-rose-400" />
            )}
            <span>{error ? 'Error de conexión' : statusText}</span>
          </div>
          <span className="font-orbitron font-bold text-cyan-400 text-base">
            {players.length}/{REQUIRED_PLAYERS}
          </span>
        </div>

        {error ? (
          <div className="p-3 bg-rose-950/50 border border-rose-500/50 rounded-lg mb-4 text-xs text-rose-200 font-rajdhani">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 mb-5">
            {Array.from({ length: REQUIRED_PLAYERS }).map((_, idx) => {
              const p = players.find((item) => item.slot === idx);
              const isMe = p && p.id === localPlayerId;
              return (
                <div
                  key={idx}
                  className={`px-3 py-2 rounded-lg border text-xs font-rajdhani flex items-center justify-between ${
                    p
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500'
                  }`}
                >
                  <span className="truncate font-semibold">
                    {p ? `${p.name}${isMe ? ' (Tú)' : ''}` : `Esperando #${idx + 1}...`}
                  </span>
                  {p && <ShieldCheck size={14} className="text-emerald-400 shrink-0" />}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between text-[11px] font-rajdhani text-slate-400 border-t border-slate-800 pt-3">
          <span>Pozo: 8.00 WLD (1°: 6.00 WLD · Fee: 2.00 WLD)</span>
          <button
            onClick={() => {
              wsRef.current?.close();
              onCancel();
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 font-semibold"
          >
            Salir
          </button>
        </div>
      </div>
    </div>
  );
};
