import { CheckCircle2, Circle } from 'lucide-react';

interface PasswordStrengthMeterProps {
  password: string;
  showWhenEmpty?: boolean;
  className?: string;
}

interface StrengthEvaluation {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  barColor: string;
  textColor: string;
  checks: {
    minLength: boolean;
    recommendedLength: boolean;
    mixedCase: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): StrengthEvaluation {
  const checks = {
    minLength: password.length >= 6,
    recommendedLength: password.length >= 8,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  if (!password) {
    return {
      level: 0,
      label: 'Enter a password',
      barColor: 'bg-slate-200',
      textColor: 'text-slate-500',
      checks,
    };
  }

  let varietyScore = 0;
  if (checks.mixedCase) varietyScore++;
  if (checks.hasNumber) varietyScore++;
  if (checks.hasSymbol) varietyScore++;

  if (!checks.minLength || (password.length < 8 && varietyScore <= 1)) {
    return {
      level: 1,
      label: 'Weak',
      barColor: 'bg-red-500',
      textColor: 'text-red-700',
      checks,
    };
  }

  if (!checks.recommendedLength || varietyScore <= 1) {
    return {
      level: 2,
      label: 'Fair',
      barColor: 'bg-amber-500',
      textColor: 'text-amber-700',
      checks,
    };
  }

  if (varietyScore === 2 || password.length < 10) {
    return {
      level: 3,
      label: 'Good',
      barColor: 'bg-blue-500',
      textColor: 'text-blue-700',
      checks,
    };
  }

  return {
    level: 4,
    label: 'Strong',
    barColor: 'bg-emerald-500',
    textColor: 'text-emerald-700',
    checks,
  };
}

export function PasswordStrengthMeter({
  password,
  showWhenEmpty = false,
  className = '',
}: PasswordStrengthMeterProps) {
  if (!password && !showWhenEmpty) {
    return null;
  }

  const strength = evaluatePasswordStrength(password);

  const criteria = [
    { label: '6+ characters', met: strength.checks.minLength },
    { label: 'Upper & lowercase', met: strength.checks.mixedCase },
    { label: 'Number', met: strength.checks.hasNumber },
    { label: 'Special symbol', met: strength.checks.hasSymbol },
  ];

  return (
    <div className={`mt-2 space-y-1.5 ${className}`} aria-live="polite">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-medium text-slate-500">Password strength</span>
        <span className={`font-bold ${strength.textColor}`}>{strength.label}</span>
      </div>

      <div
        role="progressbar"
        aria-label="Password strength"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={strength.level}
        className="grid grid-cols-4 gap-1"
      >
        {[1, 2, 3, 4].map((segment) => {
          const active = strength.level >= segment;
          return (
            <div
              key={segment}
              className={`h-1.5 rounded-sm transition-colors duration-200 ${
                active ? strength.barColor : 'bg-slate-200'
              }`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-0.5">
        {criteria.map((item) => (
          <div
            key={item.label}
            className={`inline-flex items-center gap-1 text-[11px] transition-colors ${
              item.met ? 'text-emerald-700 font-medium' : 'text-slate-400'
            }`}
          >
            {item.met ? (
              <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600" />
            ) : (
              <Circle className="w-3 h-3 shrink-0 text-slate-300" />
            )}
            <span>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
