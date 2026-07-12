'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import Card, { CardHeader } from '@/components/ui/Card';

interface AnalyticsChartProps {
  data: { type: string; count: number; rate: number }[];
}

const COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AnalyticsChart({ data }: AnalyticsChartProps) {
  const chartData = data.filter((d) => d.count > 0);

  return (
    <Card>
      <CardHeader title="Attendance Analytics" subtitle="Attendance rate by meeting type" />
      {chartData.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">No completed meetings yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="type" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} unit="%" />
            <Tooltip
              formatter={(value: any, name: any) => [
                name === 'rate' ? `${value}%` : value,
                name === 'rate' ? 'Attendance Rate' : 'Meetings',
              ]}
            />
            <Bar dataKey="rate" radius={[4, 4, 0, 0]}>
              {chartData.map((_, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
