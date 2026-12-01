import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  inputClassName?: string;
}

export function PasswordInput({
  inputClassName = '',
  className = '',
  ...props
}: PasswordInputProps) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <input
        {...props}
        type={showPassword ? 'text' : 'password'}
        className={`w-full px-3 py-2 pr-20 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-colors ${inputClassName}`}
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? 'Hide password' : 'Show password'}
        aria-pressed={showPassword}
        title={showPassword ? 'Hide password' : 'Show password'}
        className="absolute inset-y-1 right-1.5 px-2 inline-flex items-center gap-1 rounded text-xs font-semibold text-slate-600 hover:text-[#1e3a8a] hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30 cursor-pointer select-none"
      >
        {showPassword ? (
          <>
            <EyeOff className="w-3.5 h-3.5" />
            <span>Hide</span>
          </>
        ) : (
          <>
            <Eye className="w-3.5 h-3.5" />
            <span>Show</span>
          </>
        )}
      </button>
    </div>
  );
}
