"use client";

import {
  RadialBarChart,
  RadialBar,
  ResponsiveContainer,
  PolarAngleAxis,
} from "recharts";

interface ScoreGaugeProps {
  label: string;
  value: number;
  color: string;
  glow: string;
}

function ScoreGauge({ label, value, color, glow }: ScoreGaugeProps) {
  const clamped = Math.min(100, Math.max(0, value));
  const data = [{ name: label, value: clamped, fill: color }];

  return (
    <div className="flex flex-col items-center p-3 rounded-xl bg-black/20 border border-white/5">
      <div className="w-[88px] h-[88px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart
            cx="50%"
            cy="50%"
            innerRadius="72%"
            outerRadius="100%"
            barSize={6}
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar
              background={{ fill: "rgba(255,255,255,0.06)" }}
              dataKey="value"
              cornerRadius={8}
            />
          </RadialBarChart>
        </ResponsiveContainer>
        <span
          className="absolute inset-0 flex items-center justify-center text-xl font-bold"
          style={{ color, textShadow: `0 0 20px ${glow}` }}
        >
          {clamped}
        </span>
      </div>
      <span className="text-[11px] text-zinc-400 mt-1 font-medium">{label}</span>
    </div>
  );
}

interface ScoreDashboardProps {
  scores: {
    ats: number;
    overall: number;
    readability: number;
    impact: number;
  };
  summary?: string;
}

export default function ScoreDashboard({ scores, summary }: ScoreDashboardProps) {
  const avg = Math.round(
    (scores.ats + scores.overall + scores.readability + scores.impact) / 4
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold text-white">Score Dashboard</h3>
        <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-zinc-300">
          Avg: {avg}/100
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <ScoreGauge label="ATS" value={scores.ats} color="#60a5fa" glow="rgba(96,165,250,0.5)" />
        <ScoreGauge label="Overall" value={scores.overall} color="#c084fc" glow="rgba(192,132,252,0.5)" />
        <ScoreGauge label="Readability" value={scores.readability} color="#4ade80" glow="rgba(74,222,128,0.5)" />
        <ScoreGauge label="Impact" value={scores.impact} color="#fbbf24" glow="rgba(251,191,36,0.5)" />
      </div>

      {summary && (
        <p className="text-sm text-zinc-400 leading-relaxed mt-4 pt-4 border-t border-white/10">
          {summary}
        </p>
      )}
    </div>
  );
}
