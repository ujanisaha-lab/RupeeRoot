import React from 'react';

export default function Logo({ size = 'md', className = '' }) {
  const sizes = {
    sm: { container: 'w-8 h-8', text: 'text-xs', symbol: 'text-lg' },
    md: { container: 'w-12 h-12', text: 'text-sm', symbol: 'text-2xl' },
    lg: { container: 'w-16 h-16', text: 'text-base', symbol: 'text-3xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className={`${s.container} rounded-xl bg-gradient-to-br from-[#3a3a3a] to-[#1a1a1a] flex items-center justify-center border border-[#444] shadow-lg`}
      >
        <span
          className={`${s.symbol} font-bold text-[#F5F3EF]`}
          style={{ fontFamily: "'Georgia', serif" }}
        >
          ₹
        </span>
      </div>
      <div className="flex flex-col">
        <span
          className={`${s.text} font-bold tracking-wider text-[#F5F3EF] uppercase`}
          style={{ fontFamily: "'Georgia', serif", letterSpacing: '0.15em' }}
        >
          RupeeRoot
        </span>
      </div>
    </div>
  );
}
