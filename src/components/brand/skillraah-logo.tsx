import * as React from 'react';
import { cn } from '@/lib/utils';

interface SkillRaahLogoProps {
  variant?: 'primary' | 'icon' | 'badge' | 'monochrome';
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
  className?: string;
}

const S_ROAD_PATH =
  'M27 10H16.5A6.75 6.75 0 0 0 16.5 23.5H30.5A7.25 7.25 0 0 1 30.5 38H11.5';

export function SkillRaahMark({
  variant = 'open',
  monochrome = false,
  inverted = false,
  className,
}: {
  variant?: 'open' | 'badge';
  monochrome?: boolean;
  inverted?: boolean;
  className?: string;
}) {
  if (variant === 'badge') {
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn('h-9 w-9 shrink-0', className)}
      >
        <rect
          width="48"
          height="48"
          rx="12"
          fill={monochrome ? 'currentColor' : '#2563EB'}
        />
        <g transform="translate(4.8 4.8) scale(0.8)">
          <path
            d={S_ROAD_PATH}
            stroke="#FFFFFF"
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={S_ROAD_PATH}
            stroke={monochrome ? 'currentColor' : '#2563EB'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeDasharray="3.2 4.2"
          />
          <circle
            cx="37.5"
            cy="10"
            r="4.5"
            fill={monochrome ? '#FFFFFF' : '#2DD4BF'}
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn('h-9 w-9 shrink-0', className)}
    >
      {/* S-shaped pathway ("Raah") */}
      <path
        d={S_ROAD_PATH}
        stroke={
          monochrome ? 'currentColor' : inverted ? '#60A5FA' : 'var(--primary)'
        }
        strokeWidth="8.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Dashed road centerline */}
      <path
        d={S_ROAD_PATH}
        stroke={inverted ? '#0B1120' : 'var(--bg)'}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="3.2 4.2"
      />
      {/* Teal destination milestone dot */}
      <circle
        cx="37.5"
        cy="10"
        r="4.5"
        fill={
          monochrome ? 'currentColor' : inverted ? '#2DD4BF' : 'var(--accent)'
        }
        fillOpacity={monochrome ? 0.7 : 1}
      />
    </svg>
  );
}

export function SkillRaahLogo({
  variant = 'primary',
  subtitle,
  size = 'md',
  inverted = false,
  className,
}: SkillRaahLogoProps) {
  const monochrome = variant === 'monochrome';
  const markSize =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-10 w-10' : 'h-9 w-9';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-xl';

  if (variant === 'icon') {
    return (
      <SkillRaahMark
        variant="open"
        monochrome={monochrome}
        inverted={inverted}
        className={cn(markSize, className)}
      />
    );
  }

  if (variant === 'badge') {
    return (
      <SkillRaahMark
        variant="badge"
        monochrome={monochrome}
        className={cn(markSize, className)}
      />
    );
  }

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <SkillRaahMark
        variant="open"
        monochrome={monochrome}
        inverted={inverted}
        className={markSize}
      />
      <div className="leading-none">
        <span
          className={cn(
            'font-heading font-extrabold tracking-tight',
            textSize,
            monochrome
              ? 'text-current'
              : inverted
              ? 'text-white'
              : 'text-[var(--text)]'
          )}
        >
          Skill
          <span
            className={
              monochrome
                ? 'opacity-80'
                : inverted
                ? 'text-[#60A5FA]'
                : 'text-[var(--primary)]'
            }
          >
            Raah
          </span>
        </span>
        {subtitle && (
          <p
            className={cn(
              'mt-0.5 text-[10px] font-medium',
              monochrome
                ? 'opacity-75'
                : inverted
                ? 'text-[#94A3B8]'
                : 'text-[var(--muted)]'
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
