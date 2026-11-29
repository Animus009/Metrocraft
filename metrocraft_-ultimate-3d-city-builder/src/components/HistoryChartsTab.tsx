import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HudSnapshot, SaveSlotSummary } from '../game/types';

interface HistoryChartsTabProps {
  hud: HudSnapshot;
  savedCities: SaveSlotSummary[];
}

type TimeRange = '20' | '60' | 'all';

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#f1f5f9',
};

export const HistoryChartsTab: React.FC<HistoryChartsTabProps> = ({ hud, savedCities }) => {
  const [range, setRange] = useState<TimeRange>('60');

  const data = useMemo(() => {
    const h = hud.history ?? [];
    if (range === '20') return h.slice(-20);
    if (range === '60') return h.slice(-60);
    return h;
  }, [hud.history, range]);

  const compareData = useMemo(() => {
    const rows = savedCities.slice(0, 5).map((s) => ({
      name: s.name.length > 12 ? `${s.name.slice(0, 12)}…` : s.name,
      Population: s.population,
      Prestige: s.prestige ?? 0,
    }));
    const hasCurrent = savedCities.some((s) => s.name === hud.cityName);
    if (!hasCurrent) {
      rows.unshift({
        name: hud.cityName.length > 12 ? `${hud.cityName.slice(0, 12)}…` : hud.cityName,
        Population: hud.stats.population,
        Prestige: hud.prestige.total,
      });
    }
    return rows.slice(0, 5);
  }, [savedCities, hud.cityName, hud.stats.population, hud.prestige.total]);

  const first = data[0];
  const last = data[data.length - 1];
  const popDelta = first && last ? last.population - first.population : 0;
  const prestigeDelta = first && last ? last.prestige - first.prestige : 0;
  const moneyDelta = first && last ? last.money - first.money : 0;

  if (data.length < 2) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center">
        <div className="text-sm font-semibold text-white">Recording Live Simulation Telemetry</div>
        <p className="text-xs text-slate-400 mt-2 max-w-md mx-auto">
          Historical charts plot real recorded simulation cycles — no synthetic or placeholder figures are used. Unpause the city and let at least 2 simulation cycles run to view live trends.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header Controls + Trend Deltas */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
          <div>
            <span className="text-slate-400">Pop Trend: </span>
            <span className={`font-bold ${popDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {popDelta >= 0 ? '+' : ''}
              {popDelta.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Prestige Trend: </span>
            <span className={`font-bold ${prestigeDelta >= 0 ? 'text-amber-400' : 'text-rose-400'}`}>
              {prestigeDelta >= 0 ? '+' : ''}
              {prestigeDelta}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Treasury Delta: </span>
            <span className={`font-bold ${moneyDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {moneyDelta >= 0 ? '+' : '-'}${Math.abs(moneyDelta).toLocaleString()}
            </span>
          </div>
          <div className="text-slate-500">Samples: {data.length} cycles</div>
        </div>
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {([
            ['20', 'Last 20'],
            ['60', 'Last 60'],
            ['all', 'All Cycles'],
          ] as Array<[TimeRange, string]>).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setRange(val)}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                range === val ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. Population & City Prestige */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Population & City Prestige Growth
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="population" name="Population" stroke="#22c55e" fill="#22c55e" fillOpacity={0.2} strokeWidth={2} />
                <Area type="monotone" dataKey="prestige" name="Prestige" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.18} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Income vs Expenses & Cash Balance */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Municipal Income vs Expenses
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="income" name="Income ($)" stroke="#10b981" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expenses" name="Expenses ($)" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. RCI Zone Demand */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            R / C / I Zone Demand History
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis domain={[-100, 100]} stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="demandR" name="Residential" stroke="#22c55e" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="demandC" name="Commercial" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="demandI" name="Industrial" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Happiness, Congestion & Transit Usage */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Happiness, Traffic Congestion & Public Transit (%)
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis domain={[0, 100]} stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="happiness" name="Happiness %" stroke="#34d399" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="congestion" name="Congestion %" stroke="#f97316" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="transitUsage" name="Transit %" stroke="#38bdf8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Tourism & Pollution */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Tourism Activity & Pollution Level
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Area type="monotone" dataKey="tourism" name="Tourists" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} strokeWidth={2} />
                <Area type="monotone" dataKey="pollution" name="Pollution Index" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6. Electricity & Water Consumption */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Power (MW) & Water (kL) Consumption
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="powerConsumed" name="Power (MW)" stroke="#facc15" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="waterConsumed" name="Water (kL)" stroke="#38bdf8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Saved Cities Comparison Chart */}
      {compareData.length > 1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Saved Cities Benchmark Comparison
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="Population" fill="#22c55e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Prestige" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
