import React, { useState } from 'react';
import { Lock, Mail, Shield, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { adminApi, AdminUser, OtpChallengeResponse } from './api';
import { InputOtp10, OtpStatus } from '@/components/ui/input-otp-10';

interface AdminLoginProps {
  onLoginSuccess: (admin: AdminUser) => void;
  onBackToPortfolio: () => void;
}

export const AdminLogin: React.FC<AdminLoginProps> = ({ onLoginSuccess, onBackToPortfolio }) => {
  // Step 1: Credentials (empty by default as per security requirements)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Step 2: OTP State
  const [challenge, setChallenge] = useState<OtpChallengeResponse | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpStatus, setOtpStatus] = useState<OtpStatus>('idle');
  const [resending, setResending] = useState(false);

  // Common UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Validate Email & Password
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await adminApi.login(email.trim(), password);
    setLoading(false);

    if (result.success && result.challenge) {
      setChallenge(result.challenge);
      setOtpCode('');
      setOtpStatus('idle');
    } else {
      setError(result.error || 'Authentication failed. Please verify credentials.');
    }
  };

  // Step 2: Verify OTP via Backend
  const handleVerifyOtp = async () => {
    if (!challenge || otpCode.length !== 6 || otpStatus === 'verifying') return;

    setOtpStatus('verifying');
    setError(null);

    const result = await adminApi.verifyOtp(challenge.challengeId, otpCode);

    if (result.success && result.admin) {
      setOtpStatus('success');
      // Give the user a brief, polished confirmation effect before navigating
      setTimeout(() => {
        onLoginSuccess(result.admin!);
      }, 700);
    } else {
      setOtpStatus('error');
      setError(result.error || 'Invalid or expired verification code.');
    }
  };

  // Step 2: Resend Code
  const handleResendOtp = async () => {
    if (!challenge || resending || otpStatus === 'verifying') return;

    setResending(true);
    setError(null);

    const result = await adminApi.resendOtp(challenge.challengeId);
    setResending(false);

    if (result.success) {
      setChallenge((prev) =>
        prev
          ? {
              ...prev,
              challengeId: result.newChallengeId || prev.challengeId,
              expiresInSeconds: 300,
              cooldownSeconds: 60,
            }
          : null,
      );
      setOtpCode('');
      setOtpStatus('idle');
    } else {
      setError(result.error || 'Failed to resend code.');
    }
  };

  // Cancel & return to Step 1
  const handleBackToCredentials = () => {
    setChallenge(null);
    setOtpCode('');
    setOtpStatus('idle');
    setError(null);
    setPassword('');
  };

  return (
    <div className="min-h-screen bg-[#04060f] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Cyber Accents */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Back link */}
        <button
          onClick={onBackToPortfolio}
          className="inline-flex items-center gap-2 text-xs font-mono text-gray-400 hover:text-cyan-400 transition-colors mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Public Portfolio</span>
        </button>

        {/* Login Glass Card */}
        <div className="glass-card rounded-2xl p-8 border border-white/10 shadow-2xl backdrop-blur-xl">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 mb-4 shadow-[0_0_20px_rgba(0,255,255,0.2)]">
              <Shield className="w-7 h-7" />
            </div>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-mono uppercase tracking-widest text-cyan-400">
                {challenge ? 'AETHER-01 SECURITY GATEWAY' : 'AETHER CONTROL TERMINAL'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {challenge ? 'Identity Verification' : 'Portfolio Admin Gateway'}
            </h1>
            <p className="text-xs text-gray-400 mt-1">
              {challenge
                ? 'Two-Step Email Authorization • Strict 1-Hour Session'
                : 'Authenticated Session · Argon2id + Resend OTP'}
            </p>
          </div>

          {/* ================= STEP 1: CREDENTIALS ================= */}
          {!challenge ? (
            <>
              {error && (
                <div className="mb-6 p-4 rounded-xl text-xs font-mono text-red-400 bg-red-500/10 border border-red-500/30 flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleCredentialsSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase tracking-wider text-gray-400 mb-1.5">
                    Master Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition-all font-mono"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3.5 px-6 rounded-xl text-sm font-bold text-black bg-gradient-to-r from-cyan-400 to-[#00ffaa] hover:shadow-[0_0_24px_rgba(0,255,255,0.4)] disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying Credentials...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Verify & Request Security OTP</span>
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            /* ================= STEP 2: CUSTOMIZED INPUT-OTP-10 ================= */
            <InputOtp10
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val);
                if (otpStatus === 'error') setOtpStatus('idle');
              }}
              onVerify={handleVerifyOtp}
              onResend={handleResendOtp}
              onBack={handleBackToCredentials}
              status={otpStatus}
              errorMessage={error || undefined}
              maskedEmail={challenge.maskedEmail}
              expiresInSeconds={challenge.expiresInSeconds || 300}
              resendInSeconds={challenge.cooldownSeconds || 60}
              isResending={resending}
            />
          )}

          {/* Footer note */}
          <div className="mt-8 pt-6 border-t border-white/5 text-center">
            <span className="text-[10px] font-mono text-gray-500">
              Strict 1-Hour Absolute Session Expiration • Zero Plaintext Storage
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
