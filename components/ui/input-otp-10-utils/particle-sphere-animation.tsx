import React from 'react';
import { motion } from 'motion/react';

interface ParticleSphereAnimationProps {
  status?: 'idle' | 'verifying' | 'success' | 'error' | 'expired';
}

export const ParticleSphereAnimation: React.FC<ParticleSphereAnimationProps> = ({ status = 'idle' }) => {
  const getColors = () => {
    switch (status) {
      case 'success':
        return {
          core: '#00ffaa',
          glow: 'rgba(0, 255, 170, 0.45)',
          ring: 'rgba(0, 255, 170, 0.3)',
          halo: 'rgba(0, 255, 170, 0.15)',
        };
      case 'error':
      case 'expired':
        return {
          core: '#f43f5e',
          glow: 'rgba(244, 63, 94, 0.45)',
          ring: 'rgba(244, 63, 94, 0.3)',
          halo: 'rgba(244, 63, 94, 0.15)',
        };
      case 'verifying':
        return {
          core: '#38bdf8',
          glow: 'rgba(56, 189, 248, 0.55)',
          ring: 'rgba(168, 85, 247, 0.4)',
          halo: 'rgba(6, 182, 212, 0.25)',
        };
      case 'idle':
      default:
        return {
          core: '#00ffff',
          glow: 'rgba(0, 255, 255, 0.4)',
          ring: 'rgba(168, 85, 247, 0.3)',
          halo: 'rgba(0, 255, 255, 0.12)',
        };
    }
  };

  const colors = getColors();

  return (
    <div className="relative w-24 h-24 sm:w-28 sm:h-28 mx-auto flex items-center justify-center pointer-events-none select-none">
      {/* Outer Ambient Halo */}
      <motion.div
        animate={{
          scale: status === 'verifying' ? [1, 1.25, 1] : [1, 1.12, 1],
          opacity: status === 'verifying' ? [0.4, 0.8, 0.4] : [0.3, 0.6, 0.3],
        }}
        transition={{
          duration: status === 'verifying' ? 1.4 : 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute inset-0 rounded-full blur-xl"
        style={{ backgroundColor: colors.halo }}
      />

      {/* Orbit Ring 1 (Rotated 45deg) */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{
          duration: status === 'verifying' ? 4 : 12,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full border border-dashed"
        style={{
          borderColor: colors.ring,
          transform: 'rotateX(65deg) rotateY(15deg)',
        }}
      />

      {/* Orbit Ring 2 (Opposite rotation) */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{
          duration: status === 'verifying' ? 6 : 16,
          repeat: Infinity,
          ease: 'linear',
        }}
        className="absolute w-16 h-16 sm:w-20 sm:h-20 rounded-full border"
        style={{
          borderColor: colors.ring,
          transform: 'rotateX(75deg) rotateY(-35deg)',
        }}
      />

      {/* Central Core Pulse */}
      <motion.div
        animate={{
          scale: status === 'verifying' ? [0.85, 1.15, 0.85] : [0.92, 1.05, 0.92],
          boxShadow: [
            `0 0 15px ${colors.glow}`,
            `0 0 28px ${colors.glow}`,
            `0 0 15px ${colors.glow}`,
          ],
        }}
        transition={{
          duration: status === 'verifying' ? 1 : 2.5,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border"
        style={{
          borderColor: colors.core,
          backgroundColor: '#070c1b',
        }}
      >
        {/* Core Inner Point */}
        <div
          className="w-3.5 h-3.5 rounded-full"
          style={{
            backgroundColor: colors.core,
            boxShadow: `0 0 12px ${colors.core}`,
          }}
        />

        {/* Dynamic Scan Line */}
        <motion.div
          animate={{
            y: [-16, 16],
            opacity: [0, 0.8, 0],
          }}
          transition={{
            duration: 1.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute w-8 h-[1px]"
          style={{ backgroundColor: colors.core }}
        />
      </motion.div>
    </div>
  );
};

