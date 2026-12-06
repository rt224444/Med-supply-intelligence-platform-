import React, { useMemo, useState } from 'react';
import type { FacilityMedicineForecast } from '../types/supply';

interface ConsumptionForecastChartProps {
  forecast: FacilityMedicineForecast;
  inboundTransferUnits?: number;
}

export const ConsumptionForecastChart: React.FC<ConsumptionForecastChartProps> = ({
  forecast,
  inboundTransferUnits = 0,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    const horizonDays = 21;
    const points: {
      dayOffset: number;
      label: string;
      projectedStock: number;
      withTransferStock: number;
      dailyBurn: number;
    }[] = [];

    for (let d = 0; d <= horizonDays; d++) {
      const projected = Math.max(0, Math.round((forecast.totalUnits - forecast.avgDailyBurn * d) * 10) / 10);
      const withTransfer = Math.max(
        0,
        Math.round((forecast.totalUnits + inboundTransferUnits - forecast.avgDailyBurn * d) * 10) / 10,
      );
      points.push({
        dayOffset: d,
        label: d === 0 ? 'Today' : `+${d}d`,
        projectedStock: projected,
        withTransferStock: withTransfer,
        dailyBurn: forecast.avgDailyBurn,
      });
    }
    return points;
  }, [forecast.totalUnits, forecast.avgDailyBurn, inboundTransferUnits]);

  const width = 640;
  const height = 210;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxStock = Math.max(
    10,
    forecast.totalUnits + inboundTransferUnits,
    Math.ceil(forecast.avgDailyBurn * 14),
  );

  const xFor = (dayIdx: number) => padLeft + (dayIdx / 21) * plotW;
  const yFor = (val: number) => padTop + plotH - (Math.min(val, maxStock) / maxStock) * plotH;

  const baselinePath = chartData
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xFor(p.dayOffset).toFixed(1)} ${yFor(p.projectedStock).toFixed(1)}`)
    .join(' ');

  const baselineArea = `${baselinePath} L ${xFor(21).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${xFor(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const transferPath =
    inboundTransferUnits > 0
      ? chartData
          .map(
            (p, i) =>
              `${i === 0 ? 'M' : 'L'} ${xFor(p.dayOffset).toFixed(1)} ${yFor(p.withTransferStock).toFixed(1)}`,
          )
          .join(' ')
      : null;

  const safetyThreshold = Math.ceil(forecast.avgDailyBurn * 7);
  const safetyY = yFor(safetyThreshold);

  const yTicks = [0, Math.round(maxStock * 0.5), maxStock];
  const hovered = hoverIdx !== null ? chartData[hoverIdx] : null;

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="text-xs text-slate-500">
          21-Day Depletion Forecast · Burn {forecast.avgDailyBurn} {forecast.unit}/day
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-slate-800 inline-block" />
            Current Trajectory
          </span>
          {inboundTransferUnits > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-teal-600 inline-block border-t border-dashed border-teal-600" />
              With +{inboundTransferUnits} Transfer
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-red-500 inline-block" />
            7d Safety Floor ({safetyThreshold})
          </span>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none overflow-visible"
          role="img"
          aria-label={`Inventory depletion forecast for ${forecast.medicineName} at ${forecast.facilityShortName}`}
        >
          {/* Grid lines */}
          {yTicks.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono tabular-nums"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* 7-day safety line */}
          {safetyThreshold <= maxStock && (
            <line
              x1={padLeft}
              y1={safetyY}
              x2={width - padRight}
              y2={safetyY}
              stroke="#EF4444"
              strokeWidth="1"
              strokeDasharray="4 4"
              opacity="0.7"
            />
          )}

          {/* Baseline fill */}
          <path d={baselineArea} fill="#0F172A" opacity="0.05" />

          {/* With-transfer trajectory */}
          {transferPath && (
            <path
              d={transferPath}
              fill="none"
              stroke="#0F766E"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          )}

          {/* Baseline line */}
          <path d={baselinePath} fill="none" stroke="#0F172A" strokeWidth="2.25" />

          {/* X-axis ticks */}
          {[0, 4, 7, 14, 21].map((d) => (
            <text
              key={d}
              x={xFor(d)}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-400 text-[10px] font-mono tabular-nums"
            >
              {d === 0 ? 'Today' : `+${d}d`}
            </text>
          ))}

          {/* Hover vertical marker & targets */}
          {hovered && (
            <g>
              <line
                x1={xFor(hovered.dayOffset)}
                y1={padTop}
                x2={xFor(hovered.dayOffset)}
                y2={padTop + plotH}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={xFor(hovered.dayOffset)}
                cy={yFor(hovered.projectedStock)}
                r="4"
                fill="#0F172A"
              />
              {transferPath && (
                <circle
                  cx={xFor(hovered.dayOffset)}
                  cy={yFor(hovered.withTransferStock)}
                  r="4"
                  fill="#0F766E"
                />
              )}
            </g>
          )}

          {/* Interactive hit columns */}
          {chartData.map((p, idx) => (
            <rect
              key={p.dayOffset}
              x={xFor(p.dayOffset) - plotW / 44}
              y={padTop}
              width={plotW / 22}
              height={plotH}
              fill="transparent"
              className="cursor-crosshair"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          ))}
        </svg>

        {hovered && (
          <div className="mt-2 flex items-center justify-between px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 font-mono tabular-nums">
            <span>Day {hovered.label}</span>
            <span>Projected: {hovered.projectedStock} {forecast.unit}</span>
            {inboundTransferUnits > 0 && (
              <span className="text-teal-700 font-medium">
                Post-Transfer: {hovered.withTransferStock} {forecast.unit}
              </span>
            )}
          </div>
        )}
      </div>

      {/* 14-Day Historical Daily Consumption Bars */}
      <div className="mt-4 pt-3 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <span>14-Day Historical Consumption</span>
          <span className="font-mono tabular-nums">
            7d Trend: {forecast.trendPct >= 0 ? `+${forecast.trendPct}%` : `${forecast.trendPct}%`}
          </span>
        </div>
        <div className="flex items-end gap-1.5 h-12">
          {forecast.dailyHistory14d.map((val, i) => {
            const maxH = Math.max(1, ...forecast.dailyHistory14d);
            const pct = Math.max(12, Math.round((val / maxH) * 100));
            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1 group relative">
                <div
                  className={`w-full rounded-sm transition-colors ${
                    i >= 7 ? 'bg-teal-600/80 group-hover:bg-teal-700' : 'bg-slate-300 group-hover:bg-slate-400'
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`Day -${14 - i}: ${val} ${forecast.unit}`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
