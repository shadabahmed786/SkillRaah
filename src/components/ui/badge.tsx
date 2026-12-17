import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--primary-soft)] text-[var(--primary)]',
        secondary:
          'border-transparent bg-[var(--surface-subtle)] text-[var(--muted)]',
        accent:
          'border-transparent bg-[var(--accent-soft)] text-[var(--accent)]',
        success:
          'border-transparent bg-[var(--success-soft)] text-[var(--success)]',
        warning:
          'border-transparent bg-[var(--warning-soft)] text-[var(--warning)]',
        destructive:
          'border-transparent bg-[var(--error-soft)] text-[var(--error)]',
        outline:
          'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
