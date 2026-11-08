import React, { useEffect, useState } from 'react';
import { OTPInput, SlotProps } from 'input-otp';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, RefreshCw, CheckCircle2, AlertCircle, ArrowLeft, KeyRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ParticleSphereAnimation } from '@/components/ui/input-otp-10-utils/particle-sphere-animation';

export type OtpStatus = 'idle' | 'verifying' | 'success' | 'error' | 'expired';

export interface InputOtp10Props {
  value: string;
  onChange: (value: string) => void;
  onVerify: () => void;
  onResend: () => void;
  onBack: () => void;

  status: OtpStatus;
  errorMessage?: string;
  maskedEmail?: string;

  expiresInSeconds: number;
  resendInSeconds: number;
  isResending?: boolean;
  disabled?: boolean;
}

// Individual Slot with Cyberpunk styling & motion
function Slot(props: SlotProps & { status: OtpStatus }) {
  const isFilled = props.char !== null;
  const isActive = props.isActive;
  const isSuccess = props.status === 'success';
  const isError = props.status === 'error' || props.status === 'expired';

  return (
    <div
      className={cn(
        'relative w-11 h-14 sm:w-13 sm:h-16 flex items-center justify-center rounded-xl text-xl sm:text-2xl font-mono font-bold transition-all duration-200 select-none border',
        // Backgrounds & borders
        'bg-[#070c1b]/80 backdrop-blur-md',
        !isActive && !isFilled && 'border-white/10 text-gray-400',
        isFilled && !isActive && 'border-cyan-500/40 text-cyan-300 shadow-[0_0_12px_rgba(6,182,212,0.15)]',
        isActive && 'border-cyan-400 text-white ring-2 ring-cyan-400/30 shadow-[0_0_20px_rgba(0,255,255,0.3)]',
        isSuccess && 'border-emerald-400 text-[#00ffaa] ring-2 ring-emerald-400/40 shadow-[0_0_24px_rgba(0,255,170,0.4)]',
        isError && 'border-rose-500 text-rose-400 ring-2 ring-rose-500/30 shadow-[0_0_20px_rgba(244,63,94,0.3)]',
      )}
    >
      <AnimatePresence mode="wait">
        {props.char !== null ? (
          <motion.span
            key={props.char}
            initial={{ scale: 0.5, opacity: 0, y: 4 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="tracking-tight"
          >
            {props.char}
          </motion.span>
        ) : (
          <span className="text-white/10 text-sm">·</span>
        )}
      </AnimatePresence>

      {/* Pulsing cursor caret when active and empty */}
      {props.hasFakeCaret && (
        <motion.div
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 0.8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-[2px] h-6 bg-cyan-400 rounded-full shadow-[0_0_8px_#00ffff]"
        />
      )}
    </div>
  );
}

export const InputOtp10: React.FC<InputOtp10Props> = ({
  value,
  onChange,
  onVerify,
  onResend,
  onBack,
  status,
  errorMessage,
  maskedEmail,
  expiresInSeconds,
  resendInSeconds,
  isResending = false,
  disabled = false,
}) => {
  // Local validity timer countdown
  const [validityRemaining, setValidityRemaining] = useState(expiresInSeconds);
  const [cooldownRemaining, setCooldownRemaining] = useState(resendInSeconds);

  useEffect(() => {
    setValidityRemaining(expiresInSeconds);
  }, [expiresInSeconds]);

  useEffect(() => {
    setCooldownRemaining(resendInSeconds);
  }, [resendInSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setValidityRemaining((prev) => Math.max(0, prev - 1));
      setCooldownRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatMinutes = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getStatusLabel = () => {
    switch (status) {
      case 'verifying':
        return { text: 'AUTHENTICATING WITH AETHER-01', color: 'text-cyan-400' };
      case 'success':
        return { text: 'ACCESS GRANTED • REDIRECTING', color: 'text-[#00ffaa]' };
      case 'error':
        return { text: 'VERIFICATION FAILED', color: 'text-rose-400' };
      case 'expired':
        return { text: 'VERIFICATION EXPIRED', color: 'text-rose-400' };
      case 'idle':
      default:
        return { text: 'AWAITING IDENTITY VERIFICATION', color: 'text-gray-400' };
    }
  };

  const statusLabel = getStatusLabel();

  return (
    <div className="w-full flex flex-col items-center">
      {/* Decorative Cybernetic Particle Core */}
      <div className="mb-4">
        <ParticleSphereAnimation status={status} />
      </div>

      {/* Gateway Subheading */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-2 mb-1.5">
          <span
            className={cn(
              'w-2 h-2 rounded-full animate-pulse',
              status === 'success' ? 'bg-[#00ffaa]' : status === 'error' || status === 'expired' ? 'bg-rose-500' : 'bg-cyan-400',
            )}
          />
          <span className={cn('text-[11px] font-mono uppercase tracking-widest', statusLabel.color)}>
            {statusLabel.text}
          </span>
        </div>
        <p className="text-xs text-gray-400 max-w-xs mx-auto">
          {maskedEmail ? (
            <>Code dispatched to <span className="text-cyan-300 font-mono font-bold">{maskedEmail}</span></>
          ) : (
            'Enter the 6-digit cryptographic verification code.'
          )}
        </p>
      </div>

      {/* Error / Status Callout */}
      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full mb-6 p-3.5 rounded-xl text-xs font-mono bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
        </motion.div>
      )}

      {/* 6-Digit OTP Slots via input-otp */}
      <div className="my-2">
        <OTPInput
          maxLength={6}
          value={value}
          onChange={onChange}
          disabled={disabled || status === 'verifying' || status === 'success'}
          onComplete={onVerify}
          containerClassName="flex justify-center items-center gap-2 sm:gap-3"
          render={({ slots }) => (
            <>
              {slots.map((slot, idx) => (
                <Slot key={idx} {...slot} status={status} />
              ))}
            </>
          )}
        />
      </div>

      {/* Validity Expiry Info */}
      <div className="mt-4 mb-6 flex items-center justify-between w-full text-[11px] font-mono text-gray-400 px-2">
        <span>Session Expiration: 1h</span>
        <span className={cn(validityRemaining < 60 ? 'text-amber-400 font-bold' : 'text-gray-400')}>
          ⏱️ Code valid: {formatMinutes(validityRemaining)}
        </span>
      </div>

      {/* Verify Action Button */}
      <button
        type="button"
        onClick={onVerify}
        disabled={disabled || value.length !== 6 || status === 'verifying' || status === 'success'}
        className={cn(
          'w-full py-3.5 px-6 rounded-xl text-sm font-bold text-black transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg',
          status === 'success'
            ? 'bg-[#00ffaa] shadow-[0_0_24px_rgba(0,255,170,0.5)]'
            : 'bg-gradient-to-r from-cyan-400 via-teal-300 to-[#00ffaa] hover:shadow-[0_0_24px_rgba(0,255,255,0.4)] disabled:opacity-40 disabled:cursor-not-allowed',
        )}
      >
        {status === 'verifying' ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Validating Security Token...</span>
          </>
        ) : status === 'success' ? (
          <>
            <CheckCircle2 className="w-4 h-4" />
            <span>Identity Verified</span>
          </>
        ) : (
          <>
            <KeyRound className="w-4 h-4" />
            <span>Authorize Admin Session</span>
          </>
        )}
      </button>

      {/* Secondary Actions (Back & Resend) */}
      <div className="flex items-center justify-between w-full mt-6 pt-4 border-t border-white/5 text-xs font-mono">
        <button
          type="button"
          onClick={onBack}
          disabled={status === 'verifying' || status === 'success'}
          className="text-gray-400 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-40"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <button
          type="button"
          disabled={cooldownRemaining > 0 || isResending || status === 'verifying' || status === 'success'}
          onClick={onResend}
          className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <RefreshCw className={cn('w-3.5 h-3.5', isResending && 'animate-spin')} />
          <span>
            {cooldownRemaining > 0 ? `Resend in ${cooldownRemaining}s` : 'Resend Code'}
          </span>
        </button>
      </div>
    </div>
  );
};

