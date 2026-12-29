'use client';

import React, { useRef, useState } from 'react';

interface TiltCard3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glowColor?: string;
  enabled?: boolean;
  onClick?: () => void;
}

export default function TiltCard3D({
  children,
  className = '',
  maxTilt = 8,
  glowColor = 'rgba(56, 189, 248, 0.22)',
  enabled = true,
  onClick,
}: TiltCard3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -maxTilt;
    const rotateY = ((x - centerX) / centerX) * maxTilt;

    setTransform(
      `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015,1.015,1.015)`
    );
    setGlare({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 1,
    });
  };

  const handleMouseLeave = () => {
    if (!enabled) return;
    setTransform('rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  if (!enabled) {
    return (
      <div className="relative" onClick={onClick}>
        <div className={`relative overflow-hidden ${className}`}>{children}</div>
      </div>
    );
  }

  return (
    <div
      className="perspective-stage"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
    >
      <div
        ref={ref}
        className={`tilt-card-inner relative overflow-hidden transition-transform duration-200 ease-out will-change-transform ${className}`}
        style={{
          transform,
          transformStyle: 'preserve-3d',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(420px circle at ${glare.x}% ${glare.y}%, ${glowColor}, transparent 60%)`,
          }}
        />
        {children}
      </div>
    </div>
  );
}
