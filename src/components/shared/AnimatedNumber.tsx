'use client';

import { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  indianFormat?: boolean;
  className?: string;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  indianFormat = false,
  className,
}: AnimatedNumberProps) {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    const controls = animate(prevValue.current, value, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayValue(latest),
    });
    prevValue.current = value;
    return () => controls.stop();
  }, [value]);

  const rounded =
    decimals > 0
      ? displayValue.toFixed(decimals)
      : Math.round(displayValue).toString();

  const formatted =
    indianFormat && decimals === 0
      ? Number(rounded).toLocaleString('en-IN')
      : rounded;

  return (
    <span className={`tabular-nums ${className ?? ''}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
