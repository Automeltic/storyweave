import { useState } from 'react';
import { BarChart3, TrendingUp, Users, Clock, ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AnalyticsData } from '../../types';

const mockData: AnalyticsData = {
  totalReads: 1247,
  completionRate: 0.34,
  popularBranches: [
    { branchId: 'b1', label: 'Enter the forest', count: 423 },
    { branchId: 'b2', label: 'Follow the river', count: 312 },
    { branchId: 'b3', label: 'Climb the mountain', count: 198 },
  ],
  averageSessionDuration: 420,
  readsOverTime: [
    { date: '2024-01-01', count: 45 },
    { date: '2024-01-02', count: 62 },
    { date: '2024-01-03', count: 38 },
    { date: '2024-01-04', count: 71 },
    { date: '2024-01-05', count: 55 },
    { date: '2024-01-06', count: 89 },
    { date: '2024-01-07', count: 67 },
  ],
};

function StatCard({ title, value, icon, trend, trendUp }: { title: string; value: string; icon: React.ReactNode; trend?: string; trendUp?: boolean }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-gray-500">{title}</span>
        <div className="text-gray-400">{icon}</div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {trend && (
        <div className={cn('flex items-center gap-1 mt-1 text-xs', trendUp ? 'text-green-600' : 'text-red-600')}>
          {trendUp ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
          {trend}
        </div>
      )}
    </div>
  );
}

export default function AnalyticsDashboard() {
  const [data] = useState<AnalyticsData>(mockData);

  const maxCount = Math.max(...data.readsOverTime.map((d) => d.count));

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-gray-400" />
        <h2 className="text-lg font-semibold text-gray-900">Analytics</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Reads" value={data.totalReads.toLocaleString()} icon={<Users className="h-5 w-5" />} trend="+12% this week" trendUp />
        <StatCard title="Completion Rate" value={`${(data.completionRate * 100).toFixed(0)}%`} icon={<TrendingUp className="h-5 w-5" />} trend="+3% this week" trendUp />
        <StatCard title="Avg. Session" value={`${Math.floor(data.averageSessionDuration / 60)}m ${data.averageSessionDuration % 60}s`} icon={<Clock className="h-5 w-5" />} trend="-2% this week" />
        <StatCard title="Branches Used" value={`${data.popularBranches.length}`} icon={<BarChart3 className="h-5 w-5" />} />
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Reads Over Time</h3>
        <div className="flex items-end gap-2 h-32">
          {data.readsOverTime.map((d) => (
            <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded bg-primary-400 hover:bg-primary-500 transition-colors"
                style={{ height: `${(d.count / maxCount) * 100}%`, minHeight: '4px' }}
              />
              <span className="text-xs text-gray-400">
                {new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Popular Branches</h3>
        <div className="space-y-3">
          {data.popularBranches.map((branch, i) => (
            <div key={branch.branchId} className="flex items-center gap-3">
              <span className="text-xs font-medium text-gray-400 w-5">{i + 1}.</span>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-700">{branch.label}</span>
                  <span className="text-sm font-medium text-gray-900">{branch.count}</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-500"
                    style={{ width: `${(branch.count / data.popularBranches[0].count) * 100}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
