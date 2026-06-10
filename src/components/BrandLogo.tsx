import React from 'react';

interface BrandLogoProps {
  className?: string;
  size?: number;
  variant?: 'neon' | 'gold' | 'flat' | 'solid-white';
}

export default function BrandLogo({ className = '', size = 40, variant = 'neon' }: BrandLogoProps) {
  // SVG of the beautiful monogram AS (Serif 'A' with the sweeping calligraphic 'S' loop)
  // Perfectly proportioned and hand-optimized to look exactly like the user's custom brand layout.
  
  const getColors = () => {
    switch (variant) {
      case 'gold':
        return {
          stroke1: 'url(#gold-grad)',
          stroke2: 'url(#gold-grad-light)',
          fill: '#f59e0b',
        };
      case 'solid-white':
        return {
          stroke1: '#ffffff',
          stroke2: '#ffffff',
          fill: '#ffffff',
        };
      case 'flat':
        return {
          stroke1: '#3b82f6',
          stroke2: '#10b981',
          fill: '#3b82f6',
        };
      case 'neon':
      default:
        return {
          stroke1: 'url(#neon-blue-grad)',
          stroke2: 'url(#neon-indigo-grad)',
          fill: '#60a5fa',
        };
    }
  };

  const colors = getColors();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none duration-200 ${className}`}
      id="brand-monogram-svg"
    >
      <defs>
        {/* Neon Gradient Definition */}
        <linearGradient id="neon-blue-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="50%" stopColor="#0051ff" />
          <stop offset="100%" stopColor="#8b5cf6" />
        </linearGradient>
        <linearGradient id="neon-indigo-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>

        {/* Executive Gold Gradient Definition */}
        <linearGradient id="gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="50%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="gold-grad-light" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        
        {/* Shadow Filter for Glow effect */}
        <filter id="glow-effect" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0051ff" floodOpacity="0.3" />
        </filter>
      </defs>

      <g filter="url(#glow-effect)">
        {/* --- Back Layer: The Classic Royal Serif 'A' --- */}
        {/* Left Foot of 'A' */}
        <path
          d="M 28 85 L 42 85 M 35 85 L 35 83 M 35 83 L 52 40"
          stroke={colors.stroke1}
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        
        {/* Right Main Stem of 'A' (Bold, thick, high-contrast serif diagonal) */}
        <path
          d="M 52 40 L 76 83 L 76 85 M 68 85 L 84 85"
          stroke={colors.stroke1}
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Top Cap & Serif details of 'A' */}
        <path
          d="M 44 42 L 52 38 L 60 42"
          stroke={colors.stroke2}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Horizontal Crossbar of 'A' */}
        <path
          d="M 43 68 L 65 68"
          stroke={colors.stroke2}
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* --- Foreground Layer: The Calligraphic Loop Ribbon 'S' --- */}
        {/* The 'S' ribbon starting with loop at top-left, wrapping around, and swooping to a giant loop at bottom-left */}
        <path
          d="M 64 36 C 45 32, 28 44, 38 60 C 44 68, 70 56, 85 64 C 98 72, 94 92, 78 92 C 55 92, 34 84, 25 76 C 16 68, 12 55, 24 50 C 32 46, 42 54, 36 66 C 30 76, 17 84, 25 96 C 31 103, 52 107, 72 102 M 25 76 L 24 76"
          stroke={colors.stroke2}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Stylish decorative anchor circle inside the 'S' loop */}
        <circle cx="72" cy="102" r="3.5" fill={colors.fill} />
      </g>
    </svg>
  );
}
