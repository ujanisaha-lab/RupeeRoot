import React from 'react';

export default function Logo({ size = 'md', className = '' }) {
  const sizes = {
    sm: { container: 'w-8 h-8 rounded-lg', text: 'text-xs', symbol: 'text-base' },
    md: { container: 'w-10 h-10 rounded-xl', text: 'text-sm', symbol: 'text-xl' },
    lg: { container: 'w-12 h-12 rounded-2xl', text: 'text-base', symbol: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className={`${s.container} bg-gradient-to-br from-[#0F766E] to-[#065F46] flex items-center justify-center shadow-sm border border-[#0F766E]/20`}
      >
        <span className={`${s.symbol} font-bold text-[#FAF7F2]`}>₹</span>
      </div>
      <div className="flex flex-col">
        <span className={`${s.text} font-extrabold tracking-wide text-[#0F172A]`}>
          Rupee<span className="text-[#0F766E]">Root</span>
        </span>
      </div>
    </div>
  );
}
