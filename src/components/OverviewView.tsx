import React from 'react';
import { ArrowRight, AlertTriangle, CalendarClock, ArrowLeftRight, ShoppingCart, Sparkles } from 'lucide-react';
import type {
  AiDecisionBrief,
  Facility,
  FacilityMedicineForecast,
  Medicine,
  ProcurementRecommendation,
  RedistributionMatch,
  TransferProposal,
} from '../types/supply';

interface OverviewViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  forecasts: FacilityMedicineForecast[];
  redistributionMatches: RedistributionMatch[];
  procurementRecommendations: ProcurementRecommendation[];
  transfers: TransferProposal[];
  aiBrief: AiDecisionBrief | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
  onSelectCell: (facilityId: string, medicineId: string) => void;
  onCreateProposalFromMatch: (match: RedistributionMatch) => void;
  onNavigate: (tab: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  facilities,
  medicines,
  forecasts,
  redistributionMatches,
  procurementRecommendations,
  transfers,
  aiBrief,
  aiLoading,
  aiError,
  onRunAiAnalysis,
  onSelectCell,
  onCreateProposalFromMatch,
  onNavigate,
}) => {
  const criticalForecasts = forecasts.filter((f) => f.riskLevel === 'Critical');
  const warningForecasts = forecasts.filter((f) => f.riskLevel === 'Warning');
  const totalExpiringUnits = forecasts.reduce((s, f) => s + f.expiringBeforeConsumedUnits, 0);
  const totalAtRiskUsd = forecasts.reduce((s, f) => s + f.atRiskValueUsd, 0);
  const immediatePOs = procurementRecommendations.filter((p) => p.urgency === 'Immediate');

  const forecastMap = new Map<string, FacilityMedicineForecast>();
  for (const f of forecasts) {
    forecastMap.set(`${f.medicineId}::${f.facilityId}`, f);
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Critical Stockouts (&lt;7 Days)</span>
            <AlertTriangle className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {criticalForecasts.length}
            </span>
            <span className="text-xs text-red-700 font-medium">
              +{warningForecasts.length} warning lines
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Nearest depletion in{' '}
            <span className="font-mono tabular-nums font-medium text-slate-800">
              {criticalForecasts.length > 0
                ? `${Math.min(...criticalForecasts.map((f) => f.daysOfSupply))}d`
                : 'N/A'}
            </span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('expiry')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Avoidable Expiry Risk</span>
            <CalendarClock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              ${totalAtRiskUsd.toLocaleString()}
            </span>
            <span className="text-xs text-amber-700 font-medium font-mono tabular-nums">
              {totalExpiringUnits} units
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Surplus batches expiring before local burn
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('redistribution')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Smart Transfer Matches</span>
            <ArrowLeftRight className="w-4 h-4 text-teal-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {redistributionMatches.length}
            </span>
            <span className="text-xs text-teal-700 font-medium font-mono tabular-nums">
              {transfers.filter((t) => t.status !== 'Dismissed' && t.status !== 'Completed').length} active
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Inter-facility rebalancing opportunities
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('procurement')}
          className="text-left bg-white border border-slate-200 rounded-lg p-5 hover:border-slate-300 transition-colors"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Vendor Replenishment</span>
            <ShoppingCart className="w-4 h-4 text-slate-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {immediatePOs.length}
            </span>
            <span className="text-xs text-slate-600 font-medium font-mono tabular-nums">
              {procurementRecommendations.length} total POs
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Orders required inside supplier lead time
          </p>
        </button>
      </section>

      {/* Multi-Facility Imbalance Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Cross-Facility Inventory &amp; Runway Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any facility cell to inspect FEFO batches, 14-day burn rate, and adjustment controls
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="text-red-700 font-medium">Critical &lt;7d</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-amber-700 font-medium">Warning 7–14d</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-700">Adequate 14–35d</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-emerald-700 font-medium">Surplus &gt;35d</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-6 py-3 min-w-[220px]">Essential Medicine</th>
                {facilities.map((fac) => (
                  <th key={fac.id} className="text-right px-4 py-3 min-w-[136px]">
                    <div className="text-slate-800 font-semibold">{fac.code}</div>
                    <div className="text-[11px] font-normal text-slate-500 truncate max-w-[140px] ml-auto">
                      {fac.shortName.replace(/\s*\(.*\)/, '')}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {medicines.map((med) => (
                <tr key={med.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-3.5 align-middle">
                    <div className="font-medium text-slate-900">{med.name}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <span>{med.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{med.coldChainRequired ? 'Cold Chain 2–8°C' : 'Ambient'}</span>
                    </div>
                  </td>
                  {facilities.map((fac) => {
                    const cell = forecastMap.get(`${med.id}::${fac.id}`);
                    if (!cell) {
                      return (
                        <td key={fac.id} className="px-4 py-3.5 text-right text-xs text-slate-300 font-mono">
                          —
                        </td>
                      );
                    }

                    const tone =
                      cell.riskLevel === 'Critical'
                        ? 'bg-red-50/80 text-red-800 hover:bg-red-100/80'
                        : cell.riskLevel === 'Warning'
                          ? 'bg-amber-50/70 text-amber-800 hover:bg-amber-100/70'
                          : cell.riskLevel === 'Surplus'
                            ? 'bg-emerald-50/60 text-emerald-800 hover:bg-emerald-100/70'
                            : 'text-slate-800 hover:bg-slate-100';

                    return (
                      <td key={fac.id} className="px-2 py-2 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => onSelectCell(fac.id, med.id)}
                          className={`w-full px-3 py-2 rounded-md text-right transition-colors ${tone}`}
                        >
                          <div className="font-mono tabular-nums font-semibold text-sm">
                            {cell.totalUnits} <span className="text-[11px] font-normal opacity-75">{med.unit}</span>
                          </div>
                          <div className="font-mono tabular-nums text-[11px] opacity-85 mt-0.5">
                            {cell.daysOfSupply}d left
                            {cell.expiringBeforeConsumedUnits > 0 && (
                              <span className="ml-1 text-amber-700 font-medium">
                                · {cell.expiringBeforeConsumedUnits} exp
                              </span>
                            )}
                          </div>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Split: Top Redistribution Actions & AI Decision Brief */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recommended Immediate Transfers */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Priority Redistribution Recommendations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Matched by stockout urgency, FEFO expiry savings, and cold-chain transit constraints
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('redistribution')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {redistributionMatches.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                All facilities currently meet the 14-day safety stock threshold.
              </div>
            ) : (
              redistributionMatches.slice(0, 4).map((match) => {
                const alreadyProposed = transfers.some(
                  (t) =>
                    t.batchId === match.batchId &&
                    t.toFacilityId === match.toFacilityId &&
                    t.status !== 'Dismissed' &&
                    t.status !== 'Completed',
                );
                return (
                  <div key={match.matchKey} className="px-6 py-4 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {match.medicineName}
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-medium text-slate-800">
                            {match.fromFacilityCode} → {match.toFacilityCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-semibold text-teal-800">
                            {match.recommendedQty} {match.unit}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{match.estimatedTransitHours}h transit</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyProposed}
                        onClick={() => onCreateProposalFromMatch(match)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                          alreadyProposed
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-teal-700 text-white hover:bg-teal-800'
                        }`}
                      >
                        {alreadyProposed ? 'Proposed' : 'Generate Proposal'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{match.reason}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>
                        Runway: {match.destinationCurrentDays}d → {match.destinationNewDays}d
                      </span>
                      {match.expirySavingsUnits > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-700 font-medium">
                            Saves {match.expirySavingsUnits} {match.unit} (${match.valueSavedUsd})
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className={match.coldChainVerified ? 'text-slate-600' : 'text-amber-700 font-medium'}>
                        {match.constraintNote}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Gemini AI Decision Intelligence Brief */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                AI Decision Intelligence Brief
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Root-cause synthesis of shortages, affected sites, and mitigation strategy
              </p>
            </div>
            <button
              type="button"
              onClick={onRunAiAnalysis}
              disabled={aiLoading}
              className="px-3.5 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Analyzing…' : aiBrief ? 'Refresh Brief' : 'Generate AI Brief'}
            </button>
          </div>

          <div className="p-6">
            {aiError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md text-xs text-red-800 mb-4">
                {aiError}
              </div>
            )}

            {aiLoading ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-5/6" />
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="h-14 bg-slate-100 rounded" />
                  <div className="h-14 bg-slate-100 rounded" />
                </div>
              </div>
            ) : aiBrief ? (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-teal-800">
                    Posture: {aiBrief.networkRiskPosture}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {aiBrief.executiveSummary}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-4">
                  {aiBrief.shortageInsights.map((insight, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {insight.medicineName} · {insight.facilityName}
                        </span>
                        <span
                          className={`text-xs font-medium whitespace-nowrap ${
                            insight.severity === 'Critical'
                              ? 'text-red-700'
                              : insight.severity === 'Elevated'
                                ? 'text-amber-700'
                                : 'text-teal-700'
                          }`}
                        >
                          {insight.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong className="text-slate-800 font-medium">Cause:</strong> {insight.rootCause}
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong className="text-teal-800 font-medium">Action:</strong> {insight.recommendedAction} ({insight.expectedOutcome})
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-100 pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <div className="font-semibold text-slate-800">Expiry Mitigation</div>
                    <p className="mt-1 text-slate-600 leading-relaxed">{aiBrief.expiryMitigationSummary}</p>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Procurement Directive</div>
                    <p className="mt-1 text-slate-600 leading-relaxed">{aiBrief.procurementDirective}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center space-y-3">
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Generate an executive AI analysis explaining why stockouts are emerging, which facilities carry idle or expiring inventory, and the optimal sequence of transfers and POs.
                </p>
                <button
                  type="button"
                  onClick={onRunAiAnalysis}
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 transition-colors"
                >
                  Run Gemini Decision Intelligence
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
