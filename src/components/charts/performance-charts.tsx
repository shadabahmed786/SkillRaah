'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '@/components/theme/theme-provider';

export interface CourseAccuracyDatum {
  course: string;
  accuracy: number;
  attempted: number;
}

export interface ScoreTrendDatum {
  label: string;
  score: number;
}

export function CourseAccuracyChart({ data }: { data: CourseAccuracyDatum[] }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
        Attempt practice questions or mock exams to visualize course-wise accuracy.
      </div>
    );
  }

  const gridColor = isDark ? '#26334D' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#475569';
  const barColor = isDark ? '#60A5FA' : '#2563EB';
  const tooltipBg = isDark ? '#131C31' : '#FFFFFF';
  const tooltipText = isDark ? '#E2E8F0' : '#0F172A';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis
            dataKey="course"
            tick={{ fontSize: 11, fill: tickColor }}
            interval={0}
            angle={-18}
            textAnchor="end"
            height={52}
          />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickColor }} unit="%" />
          <Tooltip
            formatter={(value: number) => [`${value}%`, 'Accuracy']}
            contentStyle={{
              backgroundColor: tooltipBg,
              color: tooltipText,
              borderRadius: '0.75rem',
              border: `1px solid ${gridColor}`,
              fontSize: '12px',
            }}
          />
          <Bar dataKey="accuracy" fill={barColor} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreTrendChart({ data }: { data: ScoreTrendDatum[] }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-sm text-[var(--muted)]">
        Complete practice tests or mock exams to track your improvement over time.
      </div>
    );
  }

  const gridColor = isDark ? '#26334D' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#475569';
  const lineColor = isDark ? '#2DD4BF' : '#0F766E';
  const dotColor = isDark ? '#60A5FA' : '#2563EB';
  const tooltipBg = isDark ? '#131C31' : '#FFFFFF';
  const tooltipText = isDark ? '#E2E8F0' : '#0F172A';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, left: -16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: tickColor }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: tickColor }} unit="%" />
          <Tooltip
            formatter={(value: number) => [`${value}%`, 'Score']}
            contentStyle={{
              backgroundColor: tooltipBg,
              color: tooltipText,
              borderRadius: '0.75rem',
              border: `1px solid ${gridColor}`,
              fontSize: '12px',
            }}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke={lineColor}
            strokeWidth={2.5}
            dot={{ r: 4, fill: dotColor }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
