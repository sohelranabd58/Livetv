import React, { useState, useEffect } from 'react';

interface ChannelLogoProps {
  name: string;
  logoUrl?: string;
  className?: string;
}

export default function ChannelLogo({ name, logoUrl, className = 'w-12 h-12' }: ChannelLogoProps) {
  const [imgError, setImgError] = useState(false);

  // Reset error when logoUrl changes
  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const cleanName = (name || '').trim();
  
  // Extract initials
  const getInitials = (chName: string): string => {
    if (!chName) return 'TV';
    
    // Support Bangla initials or English
    const parts = chName.replace(/[^a-zA-Z0-9\s\u0980-\u09ff]/g, '').trim().split(/\s+/);
    if (parts.length >= 2 && parts[0] && parts[1]) {
      const char1 = parts[0].charAt(0);
      const char2 = parts[1].charAt(0);
      if (char1 && char2) {
        return (char1 + char2).toUpperCase();
      }
    }
    return chName.substring(0, 2).toUpperCase();
  };

  const getGradientColor = (chName: string): string => {
    let hash = 0;
    for (let i = 0; i < chName.length; i++) {
      hash = chName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      'from-[#3b82f6] to-[#1d4ed8] text-white', // blue
      'from-[#10b981] to-[#047857] text-white', // emerald
      'from-[#8b5cf6] to-[#6d28d9] text-white', // violet
      'from-[#ec4899] to-[#be185d] text-white', // pink
      'from-[#f59e0b] to-[#b45309] text-white', // amber
      'from-[#06b6d4] to-[#0e7490] text-white', // cyan
      'from-[#6366f1] to-[#4338ca] text-white', // indigo
      'from-[#34d399] to-[#059669] text-white', // green-teal
      'from-[#f43f5e] to-[#be123c] text-white', // rose
      'from-[#14b8a6] to-[#0f766e] text-white'  // teal
    ];
    const index = Math.abs(hash) % colors.length;
    return colors[index];
  };

  const initials = getInitials(cleanName);
  const bgGradient = getGradientColor(cleanName);

  // Parse proxied URL
  const getProxiedUrl = (url: string): string => {
    if (!url) return '';
    const trimmed = url.trim();
    if (!trimmed || trimmed.includes('unsplash.com')) return trimmed;
    
    let clean = trimmed;
    if (clean.startsWith('//')) {
      clean = 'https:' + clean;
    }
    
    // Proxy through weserv.nl to solve Mixed Content (HTTP channels logo) and Referer protection
    return `https://images.weserv.nl/?url=${encodeURIComponent(clean)}&w=120&h=120&fit=contain&error=ssl`;
  };

  const hasLogo = logoUrl && logoUrl.trim().length > 0 && !logoUrl.includes('unsplash.com');

  if (!hasLogo || imgError) {
    return (
      <div 
        className={`${className} shrink-0 rounded-xl flex flex-col items-center justify-center font-bold tracking-tight bg-gradient-to-tr ${bgGradient} shadow-inner select-none`}
        title={cleanName}
      >
        <span className="text-xs font-sans font-extrabold tracking-wider">{initials}</span>
      </div>
    );
  }

  return (
    <div className={`${className} shrink-0 bg-white p-1 rounded-xl flex items-center justify-center border border-slate-200/15 overflow-hidden shadow-sm relative group`}>
      <img
        src={getProxiedUrl(logoUrl!)}
        alt={`${cleanName} live stream logo - BufferFree IPTV`}
        className="w-full h-full object-contain max-w-full max-h-full"
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
      />
    </div>
  );
}
