import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2 } from 'lucide-react';
import { getTodayIso } from '../data/seedData';
import { daysBetweenIso } from '../utils/supplyEngine';
import type {
  Facility,
  FacilityMedicineForecast,
  InventoryBatch,
  Medicine,
  RedistributionMatch,
} from '../types/supply';

interface ExpiryWatchViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  batches: InventoryBatch[];
  forecasts: FacilityMedicineForecast[];
  redistributionMatches: RedistributionMatch[];
  onCreateProposalFromMatch: (match: RedistributionMatch) => void;
  onQuarantineBatch: (batchId: string) => void;
  onNavigateToRedistribution: () => void;
}

export const ExpiryWatchView: React.FC<ExpiryWatchViewProps> = ({
  facilities,
  medicines,
  batches,
  forecasts,
  redistributionMatches,
  onCreateProposalFromMatch,
  onQuarantineBatch,
  onNavigateToRedistribution,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'waste' | '30d'>('all');
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const today = getTodayIso();

  const expiryRows = useMemo(() => {
    return batches
      .filter((b) => b.status === 'Available' && b.quantity > 0)
      .map((batch) => {
        const med = medicines.find((m) => m.id === batch.medicineId)!;
        const fac = facilities.find((f) => f.id === batch.facilityId)!;
        const fc = forecasts.find(
          (f) => f.facilityId === batch.facilityId && f.medicineId === batch.medicineId,
        );
        const daysRemaining = daysBetweenIso(today, batch.expiryDate);
        const burn = fc?.avgDailyBurn ?? 0.5;
        const maxConsumable = Math.max(0, Math.floor(Math.max(0, daysRemaining) * burn));
        const batchWasteUnits = Math.max(0, batch.quantity - maxConsumable);
        const wasteValueUsd = Math.round(batchWasteUnits * med.unitCostUsd);

        const match = redistributionMatches.find((m) => m.batchId === batch.id) ?? null;

        return {
          batch,
          med,
          fac,
          daysRemaining,
          burn,
          batchWasteUnits,
          wasteValueUsd,
          match,
        };
      })
      .filter((row) => {
        if (filterMode === 'waste') return row.batchWasteUnits > 0;
        if (filterMode === '30d') return row.daysRemaining <= 30;
        return row.daysRemaining <= 60 || row.batchWasteUnits > 0;
      })
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [batches, medicines, facilities, forecasts, redistributionMatches, filterMode, today]);

  const totalWasteUnits = expiryRows.reduce((s, r) => s + r.batchWasteUnits, 0);
  const totalWasteUsd = expiryRows.reduce((s, r) => s + r.wasteValueUsd, 0);
  const urgentLots = expiryRows.filter((r) => r.daysRemaining <= 30).length;

  return (
    <div className="space-y-6">
      {/* Top Summary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Projected Unconsumed Waste</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-amber-700">
              {totalWasteUnits}
            </span>
            <span className="text-xs text-slate-600">units across watched lots</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Capital At Risk of Expiry</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              ${totalWasteUsd.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">recoverable via FEFO transfer</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Lots Expiring Within 30 Days</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {urgentLots}
            </span>
            <span className="text-xs text-slate-500">active batches requiring action</span>
          </div>
        </div>
      </div>

      {/* Expiry Intelligence Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              FEFO Batch Expiry Intelligence
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares batch expiry horizon against local daily consumption to isolate avoidable wastage
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { id: 'all', label: 'All Watched (≤60d)' },
              { id: 'waste', label: 'Avoidable Waste' },
              { id: '30d', label: 'Urgent (≤30d)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id as 'all' | 'waste' | '30d')}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-6 py-3">Lot / Medicine</th>
                <th className="text-left px-4 py-3">Facility</th>
                <th className="text-right px-4 py-3">Batch Qty</th>
                <th className="text-right px-4 py-3">Expiry Horizon</th>
                <th className="text-right px-4 py-3">Unconsumed Waste</th>
                <th className="text-left px-6 py-3">Recommended Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expiryRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    No batches match the selected expiry horizon filter.
                  </td>
                </tr>
              ) : (
                expiryRows.map((row) => {
                  const isFlagged = flaggedIds[row.batch.id];
                  return (
                    <tr key={row.batch.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{row.med.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {row.batch.lotNumber}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-slate-800 font-medium">{row.fac.code}</div>
                        <div className="text-xs text-slate-500">
                          Burn {row.burn} {row.med.unit}/d
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-medium text-slate-900">
                        {row.batch.quantity} {row.med.unit}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div
                          className={
                            row.daysRemaining <= 21
                              ? 'text-red-700 font-semibold'
                              : row.daysRemaining <= 35
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-700'
                          }
                        >
                          {row.daysRemaining}d
                        </div>
                        <div className="text-[11px] text-slate-500">{row.batch.expiryDate}</div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {row.batchWasteUnits > 0 ? (
                          <div>
                            <span className="text-amber-700 font-semibold">
                              {row.batchWasteUnits} {row.med.unit}
                            </span>
                            <div className="text-[11px] text-slate-500">
                              ${row.wasteValueUsd.toLocaleString()} loss
                            </div>
                          </div>
                        ) : (
                          <span className="text-emerald-700 text-xs font-medium">0 waste</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          {row.match ? (
                            <button
                              type="button"
                              onClick={() => {
                                onCreateProposalFromMatch(row.match!);
                                onNavigateToRedistribution();
                              }}
                              className="px-3 py-1.5 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                              Transfer {row.match.recommendedQty} to {row.match.toFacilityCode}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setFlaggedIds((prev) => ({ ...prev, [row.batch.id]: true }))
                              }
                              disabled={isFlagged}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                                isFlagged
                                  ? 'bg-emerald-50 text-emerald-700 cursor-default'
                                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {isFlagged ? 'FEFO Priority Set' : 'Prioritize FEFO Use'}
                            </button>
                          )}

                          {row.daysRemaining <= 0 && (
                            <button
                              type="button"
                              onClick={() => onQuarantineBatch(row.batch.id)}
                              className="px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md whitespace-nowrap shrink-0"
                            >
                              Quarantine Expired
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
