'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface RadarAvatarProps {
  initials: string;
  accentColor: string;
  isPulsing?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function RadarAvatar({
  initials,
  accentColor,
  isPulsing = false,
  size = 'md',
}: RadarAvatarProps) {
  const sizeClasses = {
    sm: 'h-10 w-10 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-lg',
  };

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {isPulsing && (
        <>
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#2563EB]/30"
            animate={{ scale: [1, 1.55, 1.9], opacity: [0.65, 0.2, 0] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeOut',
            }}
          />
          <motion.span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-[#10B981]/30"
            animate={{ scale: [1, 1.45, 1.75], opacity: [0.55, 0.2, 0] }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeOut',
              delay: 0.7,
            }}
          />
        </>
      )}
      <div
        className={cn(
          'relative z-10 flex items-center justify-center rounded-full font-heading font-bold text-white shadow-sm ring-2 ring-white',
          sizeClasses[size]
        )}
        style={{ backgroundColor: accentColor }}
      >
        {initials}
      </div>
      {isPulsing && (
        <span
          title="Live location active"
          className="absolute -bottom-0.5 -right-0.5 z-20 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white shadow-xs"
        >
          <span className="h-2 w-2 rounded-full bg-[#10B981]" />
        </span>
      )}
    </div>
  );
}
