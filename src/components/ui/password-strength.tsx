'use client';

import { CheckCircle2, Circle } from 'lucide-react';

export interface PasswordRuleResult {
  label: string;
  met: boolean;
}

export function evaluatePasswordStrength(password: string): {
  rules: PasswordRuleResult[];
  score: number;
  label: 'Empty' | 'Weak' | 'Fair' | 'Good' | 'Strong';
} {
  const rules: PasswordRuleResult[] = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'Contains an uppercase letter (A–Z)', met: /[A-Z]/.test(password) },
    { label: 'Contains a lowercase letter (a–z)', met: /[a-z]/.test(password) },
    { label: 'Contains a number (0–9)', met: /\d/.test(password) },
    { label: 'Contains a special character (!@#$...)', met: /[^A-Za-z0-9]/.test(password) },
  ];

  if (!password) return { rules, score: 0, label: 'Empty' };
  const metCount = rules.filter((r) => r.met).length;
  const label =
    metCount <= 2
      ? 'Weak'
      : metCount === 3
      ? 'Fair'
      : metCount === 4
      ? 'Good'
      : 'Strong';

  return { rules, score: metCount, label };
}

export function PasswordStrength({ password }: { password: string }) {
  const { rules, score, label } = evaluatePasswordStrength(password);

  const barColor =
    score <= 2
      ? 'bg-[var(--error)]'
      : score === 3
      ? 'bg-[var(--warning)]'
      : score === 4
      ? 'bg-[var(--primary)]'
      : 'bg-[var(--success)]';

  return (
    <div className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-medium text-[var(--muted)]">Password strength</span>
        <span className="font-semibold text-[var(--text)]">
          {label === 'Empty' ? 'Not entered' : label}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              score >= step ? barColor : 'bg-[var(--border)]'
            }`}
          />
        ))}
      </div>

      <ul className="space-y-1 pt-0.5">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={`flex items-center gap-1.5 ${
              rule.met ? 'text-[var(--success)]' : 'text-[var(--muted)]'
            }`}
          >
            {rule.met ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{rule.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
