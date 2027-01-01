/**
 * WorldChain MiniKit Payment Modal
 * Handles real 1.00 WLD entry payment via MiniKit.pay and backend verification
 */
import React, { useCallback, useEffect, useState } from 'react';
import { MiniKit } from '@worldcoin/minikit-js';
import { soundManager } from '../game/audio';
import { ShieldCheck, CheckCircle2, Loader2, ArrowRight, AlertTriangle, RefreshCw } from 'lucide-react';
import { initWorldIdSDK, WLD_APP_ID } from '../utils/worldId';

import { VerifiedPaymentProof } from '../types';

const RECIPIENT_ADDRESS = '0x80ced0841852c5f7766a039b12f609b7cf23a7e0';

interface Web3ModalProps {
  onSuccess: (proof: VerifiedPaymentProof) => void;
  onCancel: () => void;
  walletBalance: number;
}

type PaymentStep = 'INITIATING' | 'AWAITING_WALLET' | 'VERIFYING' | 'CONFIRMED' | 'ERROR';

export const Web3Modal: React.FC<Web3ModalProps> = ({ onSuccess, onCancel, walletBalance }) => {
  const [step, setStep] = useState<PaymentStep>('INITIATING');
  const [txHash, setTxHash] = useState<string>('');
  const [paymentProof, setPaymentProof] = useState<VerifiedPaymentProof | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const runPaymentFlow = useCallback(async () => {
    setStep('INITIATING');
    setErrorMessage('');
    setTxHash('');

    try {
      initWorldIdSDK();

      if (!MiniKit.isInstalled()) {
        setStep('ERROR');
        setErrorMessage(
          'World App no detectada. Abre esta Mini App dentro de World App para realizar el pago real de 1.00 WLD.'
        );
        return;
      }

      // 1. Request unique payment reference from backend
      const initRes = await fetch('/api/initiate-payment', { method: 'POST' });
      if (!initRes.ok) {
        throw new Error('No se pudo iniciar la orden de pago en el servidor.');
      }
      const { id: reference, to } = await initRes.json();

      // 2. Trigger native World App MiniKit payment
      setStep('AWAITING_WALLET');
      const result = await MiniKit.pay({
        reference,
        to: to || RECIPIENT_ADDRESS,
        tokens: [
          {
            symbol: 'WLD' as never,
            token_amount: '1000000000000000000',
          },
        ],
        description: 'Entrada Arena PvP - Star World 3D (1 WLD)',
      });

      if (result.executedWith !== 'minikit' || !result.data?.transactionId) {
        throw new Error('El pago fue cancelado o no se completó en World App.');
      }

      // 3. Verify transaction on backend against World Developer Portal
      setStep('VERIFYING');
      const confirmRes = await fetch('/api/confirm-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: result.data.transactionId,
          reference: result.data.reference || reference,
        }),
      });

      const confirmData = await confirmRes.json();
      if (!confirmRes.ok || !confirmData.success) {
        throw new Error(confirmData.error || 'No se pudo verificar el pago en WorldChain.');
      }

      setTxHash(confirmData.transactionHash || confirmData.transactionId || result.data.transactionId);
      setPaymentProof({
        transactionId: confirmData.transactionId || result.data.transactionId,
        reference: confirmData.reference || result.data.reference || reference,
      });
      setStep('CONFIRMED');
      soundManager.playWeb3Success();
    } catch (err) {
      setStep('ERROR');
      setErrorMessage(err instanceof Error ? err.message : 'Error inesperado procesando el pago.');
    }
  }, []);

  useEffect(() => {
    runPaymentFlow();
  }, [runPaymentFlow]);

  const stepIndex =
    step === 'INITIATING'
      ? 1
      : step === 'AWAITING_WALLET'
      ? 2
      : step === 'VERIFYING'
      ? 3
      : step === 'CONFIRMED'
      ? 4
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-900 border-2 border-cyan-500/60 rounded-xl p-6 shadow-[0_0_30px_rgba(6,182,212,0.4)] relative">
        {/* Header */}
        <div className="flex items-center gap-3 border-b border-cyan-500/30 pb-4 mb-5">
          <div className="w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-400 flex items-center justify-center text-cyan-300">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h3 className="text-lg font-orbitron font-bold text-white tracking-wide">
              WorldChain MiniKit Pay
            </h3>
            <p className="text-xs font-rajdhani text-cyan-300">
              Destino:{' '}
              <span className="font-mono">
                {RECIPIENT_ADDRESS.slice(0, 8)}...{RECIPIENT_ADDRESS.slice(-6)}
              </span>
            </p>
          </div>
        </div>

        {/* Prize Pool Breakdown */}
        <div className="bg-slate-950/80 rounded-lg p-3.5 border border-slate-800 mb-5 text-sm space-y-2 font-rajdhani">
          <div className="flex justify-between text-slate-300">
            <span>Costo de Entrada:</span>
            <span className="font-bold text-cyan-400 font-orbitron">1.00 WLD</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Premio al Ganador (1° lugar):</span>
            <span className="font-bold text-emerald-400 font-orbitron">6.00 WLD</span>
          </div>
          <div className="flex justify-between text-slate-400 text-xs">
            <span>Fee de Desarrollador:</span>
            <span className="font-mono">2.00 WLD</span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex justify-between text-xs text-slate-400">
            <span>Saldo local de referencia:</span>
            <span className="text-white font-mono">{walletBalance.toFixed(2)} WLD</span>
          </div>
        </div>

        {/* Dynamic Progress Steps */}
        <div className="space-y-3 mb-6 font-rajdhani">
          <div className="flex items-center gap-3 text-sm">
            {stepIndex >= 2 ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            ) : step === 'INITIATING' ? (
              <Loader2 size={18} className="text-cyan-400 animate-spin shrink-0" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0" />
            )}
            <div className="flex flex-col">
              <span className={stepIndex >= 2 ? 'text-slate-300' : 'text-cyan-300 font-semibold'}>
                {stepIndex >= 2 ? 'Orden de pago generada' : 'Creando orden de pago...'}
              </span>
              {WLD_APP_ID && (
                <span className="text-[10px] text-cyan-400/80 font-mono tracking-wider">
                  App ID: {WLD_APP_ID}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 text-sm">
            {stepIndex >= 3 ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            ) : step === 'AWAITING_WALLET' ? (
              <Loader2 size={18} className="text-cyan-400 animate-spin shrink-0" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0" />
            )}
            <span
              className={
                stepIndex >= 3
                  ? 'text-slate-300'
                  : step === 'AWAITING_WALLET'
                  ? 'text-cyan-300 font-semibold'
                  : 'text-slate-500'
              }
            >
              {stepIndex >= 3
                ? 'Pago aprobado en World App'
                : 'Confirma el pago de 1.00 WLD en World App...'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-sm">
            {stepIndex >= 4 ? (
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            ) : step === 'VERIFYING' ? (
              <Loader2 size={18} className="text-cyan-400 animate-spin shrink-0" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0" />
            )}
            <span
              className={
                stepIndex >= 4
                  ? 'text-slate-300'
                  : step === 'VERIFYING'
                  ? 'text-cyan-300 font-semibold'
                  : 'text-slate-500'
              }
            >
              {stepIndex >= 4
                ? 'Transacción verificada en WorldChain'
                : 'Verificando transacción en servidor...'}
            </span>
          </div>
        </div>

        {/* Error Box */}
        {step === 'ERROR' && (
          <div className="p-3 bg-rose-950/50 border border-rose-500/50 rounded-lg mb-5 text-xs text-rose-200 font-rajdhani flex items-start gap-2">
            <AlertTriangle size={16} className="text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Transaction Details when complete */}
        {step === 'CONFIRMED' && (
          <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg mb-5 text-xs text-emerald-300 font-mono break-all">
            <div className="font-bold font-orbitron text-emerald-200 mb-1 flex items-center gap-1.5">
              <CheckCircle2 size={14} /> ¡ENTRADA CONFIRMADA!
            </div>
            <div>Tx: {txHash.length > 26 ? `${txHash.slice(0, 18)}...${txHash.slice(-8)}` : txHash}</div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {step === 'ERROR' ? (
            <>
              <button
                onClick={onCancel}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm font-rajdhani font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={runPaymentFlow}
                className="px-4 py-2 rounded-lg bg-cyan-500 text-black hover:bg-cyan-400 text-sm font-orbitron font-bold flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw size={15} /> Reintentar
              </button>
            </>
          ) : step !== 'CONFIRMED' ? (
            <button
              onClick={onCancel}
              className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-sm font-rajdhani font-semibold transition-colors"
            >
              Cancelar
            </button>
          ) : (
            <button
              onClick={() => paymentProof && onSuccess(paymentProof)}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-sky-600 text-black font-orbitron font-bold text-sm tracking-wider flex items-center justify-center gap-2 shadow-[0_0_15px_#38bdf8] hover:brightness-110 active:scale-95 transition-all"
            >
              ENTRAR A LA ARENA AHORA <ArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
