import React, { useMemo, useState } from 'react';
import { Search, Plus, Minus, PackagePlus } from 'lucide-react';
import { ConsumptionForecastChart } from './ConsumptionForecastChart';
import type {
  Facility,
  FacilityMedicineForecast,
  Medicine,
  RedistributionMatch,
  StockoutRiskLevel,
} from '../types/supply';

interface InventoryForecastViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  forecasts: FacilityMedicineForecast[];
  redistributionMatches: RedistributionMatch[];
  selectedPair: { facilityId: string; medicineId: string } | null;
  onSelectPair: (pair: { facilityId: string; medicineId: string }) => void;
  onAdjustBatchQty: (batchId: string, delta: number) => void;
  onAddBatch: (params: {
    facilityId: string;
    medicineId: string;
    lotNumber: string;
    quantity: number;
    expiryDate: string;
  }) => void;
  onCreateProposalFromMatch: (match: RedistributionMatch) => void;
}

export const InventoryForecastView: React.FC<InventoryForecastViewProps> = ({
  facilities,
  medicines,
  forecasts,
  redistributionMatches,
  selectedPair,
  onSelectPair,
  onAdjustBatchQty,
  onAddBatch,
  onCreateProposalFromMatch,
}) => {
  const [search, setSearch] = useState('');
  const [facilityFilter, setFacilityFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<'ALL' | StockoutRiskLevel>('ALL');
  const [showAddBatch, setShowAddBatch] = useState(false);
  const [newLot, setNewLot] = useState('');
  const [newQty, setNewQty] = useState('30');
  const [newExpiry, setNewExpiry] = useState(() => {
    const dt = new Date();
    dt.setDate(dt.getDate() + 90);
    return dt.toISOString().slice(0, 10);
  });

  const filtered = useMemo(() => {
    return forecasts
      .filter((f) => {
        if (facilityFilter !== 'ALL' && f.facilityId !== facilityFilter) return false;
        if (riskFilter !== 'ALL' && f.riskLevel !== riskFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            f.medicineName.toLowerCase().includes(q) ||
            f.medicineCode.toLowerCase().includes(q) ||
            f.facilityName.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.daysOfSupply - b.daysOfSupply);
  }, [forecasts, facilityFilter, riskFilter, search]);

  const activeForecast = useMemo(() => {
    if (selectedPair) {
      const found = forecasts.find(
        (f) => f.facilityId === selectedPair.facilityId && f.medicineId === selectedPair.medicineId,
      );
      if (found) return found;
    }
    return filtered[0] ?? forecasts[0] ?? null;
  }, [selectedPair, forecasts, filtered]);

  const matchingInbound = useMemo(() => {
    if (!activeForecast) return [];
    return redistributionMatches.filter(
      (m) =>
        m.toFacilityId === activeForecast.facilityId &&
        m.medicineId === activeForecast.medicineId,
    );
  }, [activeForecast, redistributionMatches]);

  const totalInboundSuggested = matchingInbound.reduce((s, m) => s + m.recommendedQty, 0);

  const handleAddBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForecast) return;
    const qty = Math.max(1, parseInt(newQty, 10) || 0);
    const lot = newLot.trim() || `LOT-${Math.floor(1000 + Math.random() * 9000)}`;
    onAddBatch({
      facilityId: activeForecast.facilityId,
      medicineId: activeForecast.medicineId,
      lotNumber: lot,
      quantity: qty,
      expiryDate: newExpiry,
    });
    setNewLot('');
    setShowAddBatch(false);
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search medicine or facility…"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
          </div>

          <select
            value={facilityFilter}
            onChange={(e) => setFacilityFilter(e.target.value)}
            aria-label="Filter by facility"
            className="px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="ALL">All Facilities ({facilities.length})</option>
            {facilities.map((fac) => (
              <option key={fac.id} value={fac.id}>
                {fac.shortName}
              </option>
            ))}
          </select>
        </div>

        {/* Interactive Risk Segmented Control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['ALL', 'Critical', 'Warning', 'Adequate', 'Surplus'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setRiskFilter(level)}
              className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                riskFilter === level
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {level === 'ALL' ? 'All Status' : level}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Inventory Grid + Forecast & Lot Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Predictive Inventory Ledger ({filtered.length} lines)
            </h2>
            <span className="text-xs text-slate-500">{medicines.length} SKUs tracked</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="text-left px-4 py-2.5">Medicine / Facility</th>
                  <th className="text-right px-3 py-2.5">Stock</th>
                  <th className="text-right px-3 py-2.5">Burn/Day</th>
                  <th className="text-right px-3 py-2.5">7d Trend</th>
                  <th className="text-right px-3 py-2.5">Runway</th>
                  <th className="text-left px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                      No inventory records match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((item) => {
                    const isSelected =
                      activeForecast?.facilityId === item.facilityId &&
                      activeForecast?.medicineId === item.medicineId;

                    const statusColor =
                      item.riskLevel === 'Critical'
                        ? 'text-red-700 font-semibold'
                        : item.riskLevel === 'Warning'
                          ? 'text-amber-700 font-medium'
                          : item.riskLevel === 'Surplus'
                            ? 'text-emerald-700 font-medium'
                            : 'text-slate-600';

                    return (
                      <tr
                        key={`${item.facilityId}-${item.medicineId}`}
                        onClick={() =>
                          onSelectPair({
                            facilityId: item.facilityId,
                            medicineId: item.medicineId,
                          })
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{item.medicineName}</div>
                          <div className="text-xs text-slate-500">
                            {item.facilityShortName}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                          {item.totalUnits}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                          {item.avgDailyBurn}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-mono tabular-nums text-xs ${
                            item.trendPct >= 15
                              ? 'text-red-700'
                              : item.trendPct <= -10
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {item.trendPct >= 0 ? `+${item.trendPct}%` : `${item.trendPct}%`}
                        </td>
                        <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {item.daysOfSupply}d
                        </td>
                        <td className={`px-4 py-3 text-xs whitespace-nowrap ${statusColor}`}>
                          {item.riskLevel}
                          {item.expiringBeforeConsumedUnits > 0 && (
                            <span className="text-amber-700 font-normal ml-1">
                              · {item.expiringBeforeConsumedUnits} exp
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Detailed Forecast & Batch Controls */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          {activeForecast ? (
            <div>
              <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500">
                    {activeForecast.facilityName} · {activeForecast.category}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                    {activeForecast.medicineName}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddBatch((v) => !v)}
                  className="px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-800 rounded-md hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <PackagePlus className="w-3.5 h-3.5" />
                  Receive Batch
                </button>
              </div>

              {showAddBatch && (
                <form
                  onSubmit={handleAddBatchSubmit}
                  className="px-6 py-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Lot Number
                    </label>
                    <input
                      type="text"
                      value={newLot}
                      onChange={(e) => setNewLot(e.target.value)}
                      placeholder="e.g. LOT-9921"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Quantity ({activeForecast.unit})
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Expiry Date
                    </label>
                    <input
                      type="date"
                      value={newExpiry}
                      onChange={(e) => setNewExpiry(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded font-mono"
                    />
                  </div>
                  <div className="sm:col-span-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddBatch(false)}
                      className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-medium bg-teal-700 text-white rounded hover:bg-teal-800"
                    >
                      Add to Inventory
                    </button>
                  </div>
                </form>
              )}

              <div className="p-6 space-y-5">
                {/* Key Stats Strip */}
                <div className="grid grid-cols-3 gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">On Hand</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {activeForecast.totalUnits}{' '}
                      <span className="text-xs font-normal text-slate-500">{activeForecast.unit}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Predicted Stockout</div>
                    <div className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {activeForecast.daysOfSupply}d
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {activeForecast.predictedStockoutDate}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Expiry Wastage Risk</div>
                    <div
                      className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                        activeForecast.expiringBeforeConsumedUnits > 0
                          ? 'text-amber-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {activeForecast.expiringBeforeConsumedUnits}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      ${activeForecast.atRiskValueUsd} at risk
                    </div>
                  </div>
                </div>

                {/* Forecast Chart */}
                <ConsumptionForecastChart
                  forecast={activeForecast}
                  inboundTransferUnits={totalInboundSuggested}
                />

                {/* Quick Transfer Suggestion if Deficit */}
                {matchingInbound.length > 0 && (
                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-teal-800">
                          Recommended Inbound Relief
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Transfer {matchingInbound[0].recommendedQty} {activeForecast.unit} from{' '}
                          {matchingInbound[0].fromFacilityCode} ({matchingInbound[0].estimatedTransitHours}h transit)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCreateProposalFromMatch(matchingInbound[0])}
                        className="px-3 py-1.5 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 whitespace-nowrap shrink-0"
                      >
                        Propose Transfer
                      </button>
                    </div>
                  </div>
                )}

                {/* FEFO Batch Table */}
                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-semibold text-slate-800 mb-2.5">
                    FEFO Batch Lots (Live Stock Adjustments)
                  </h4>
                  <div className="divide-y divide-slate-100">
                    {activeForecast.batches.length === 0 ? (
                      <div className="py-3 text-xs text-slate-500">
                        Zero active batches on hand at this facility.
                      </div>
                    ) : (
                      activeForecast.batches.map((batch) => (
                        <div
                          key={batch.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <div className="font-mono font-medium text-slate-900">
                              {batch.lotNumber}
                            </div>
                            <div className="text-slate-500 font-mono tabular-nums">
                              Exp {batch.expiryDate}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onAdjustBatchQty(batch.id, -5)}
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              title="Dispense 5 units"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-16 text-center font-mono tabular-nums font-semibold text-slate-900">
                              {batch.quantity} {activeForecast.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => onAdjustBatchQty(batch.id, 5)}
                              className="p-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                              title="Add 5 units"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              Select an inventory row to view consumption forecast and batch details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
