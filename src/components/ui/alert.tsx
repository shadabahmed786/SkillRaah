import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva(
  'relative w-full rounded-xl border p-4 text-sm [&>svg~*]:pl-7 [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4',
  {
    variants: {
      variant: {
        default: 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)]',
        info: 'border-[var(--primary)]/30 bg-[var(--primary-soft)] text-[var(--text)]',
        success: 'border-[var(--success)]/35 bg-[var(--success-soft)] text-[var(--success)]',
        warning: 'border-[var(--warning)]/35 bg-[var(--warning-soft)] text-[var(--warning)]',
        destructive: 'border-[var(--error)]/35 bg-[var(--error-soft)] text-[var(--error)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, ...props }, ref) => (
    <div
      ref={ref}
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
);
Alert.displayName = 'Alert';

export { Alert };
