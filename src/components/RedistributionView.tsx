import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, Send, Truck, X, Plus } from 'lucide-react';
import { estimateTransitHours, haversineKm } from '../utils/supplyEngine';
import type {
  Facility,
  InventoryBatch,
  Medicine,
  RedistributionMatch,
  TransferProposal,
  TransferStatus,
} from '../types/supply';

interface RedistributionViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  batches: InventoryBatch[];
  redistributionMatches: RedistributionMatch[];
  transfers: TransferProposal[];
  onCreateProposalFromMatch: (match: RedistributionMatch) => void;
  onCreateManualProposal: (params: {
    medicineId: string;
    fromFacilityId: string;
    toFacilityId: string;
    batchId: string;
    quantity: number;
    reason: string;
  }) => void;
  onUpdateTransferStatus: (transferId: string, status: TransferStatus) => void;
}

export const RedistributionView: React.FC<RedistributionViewProps> = ({
  facilities,
  medicines,
  batches,
  redistributionMatches,
  transfers,
  onCreateProposalFromMatch,
  onCreateManualProposal,
  onUpdateTransferStatus,
}) => {
  const [showManualBuilder, setShowManualBuilder] = useState(false);
  const [manualMedId, setManualMedId] = useState(medicines[0]?.id ?? '');
  const [manualFromId, setManualFromId] = useState('fac-b');
  const [manualToId, setManualToId] = useState('fac-a');
  const [manualBatchId, setManualBatchId] = useState('');
  const [manualQty, setManualQty] = useState('25');
  const [manualReason, setManualReason] = useState('Proactive regional stock rebalancing');

  const availableSourceBatches = useMemo(() => {
    return batches.filter(
      (b) =>
        b.facilityId === manualFromId &&
        b.medicineId === manualMedId &&
        b.status === 'Available' &&
        b.quantity > 0,
    );
  }, [batches, manualFromId, manualMedId]);

  const effectiveBatch =
    availableSourceBatches.find((b) => b.id === manualBatchId) ?? availableSourceBatches[0] ?? null;

  const manualPreview = useMemo(() => {
    const src = facilities.find((f) => f.id === manualFromId);
    const dst = facilities.find((f) => f.id === manualToId);
    const med = medicines.find((m) => m.id === manualMedId);
    if (!src || !dst || !med) return null;
    const distanceKm = haversineKm(src, dst);
    const hours = estimateTransitHours(distanceKm, med.coldChainRequired);
    const coldOk = !med.coldChainRequired || (src.coldChainCapable && dst.coldChainCapable);
    return { distanceKm, hours, coldOk, med };
  }, [facilities, medicines, manualFromId, manualToId, manualMedId]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveBatch || manualFromId === manualToId) return;
    const qty = Math.min(effectiveBatch.quantity, Math.max(1, parseInt(manualQty, 10) || 1));
    onCreateManualProposal({
      medicineId: manualMedId,
      fromFacilityId: manualFromId,
      toFacilityId: manualToId,
      batchId: effectiveBatch.id,
      quantity: qty,
      reason: manualReason.trim() || 'Authorized inter-facility transfer',
    });
    setShowManualBuilder(false);
  };

  const activeTransfers = transfers.filter((t) => t.status !== 'Dismissed');

  return (
    <div className="space-y-6">
      {/* Transfer Authorization Queue */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Transfer Proposals &amp; Dispatch Workflow ({activeTransfers.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Authorized approvals deduct source lot stock upon dispatch and credit receiving facility on delivery
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowManualBuilder((v) => !v)}
            className="px-3.5 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Custom Transfer Proposal
          </button>
        </div>

        {showManualBuilder && (
          <form
            onSubmit={handleManualSubmit}
            className="px-6 py-5 bg-slate-50 border-b border-slate-200 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Medicine</label>
                <select
                  value={manualMedId}
                  onChange={(e) => setManualMedId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">From Facility</label>
                <select
                  value={manualFromId}
                  onChange={(e) => setManualFromId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                >
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">To Facility</label>
                <select
                  value={manualToId}
                  onChange={(e) => setManualToId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded"
                >
                  {facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Source Batch</label>
                <select
                  value={effectiveBatch?.id ?? ''}
                  onChange={(e) => setManualBatchId(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded font-mono"
                >
                  {availableSourceBatches.length === 0 ? (
                    <option value="">No stock at source</option>
                  ) : (
                    availableSourceBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.lotNumber} ({b.quantity} avail · Exp {b.expiryDate})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  max={effectiveBatch?.quantity ?? 1}
                  value={manualQty}
                  onChange={(e) => setManualQty(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded font-mono"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                {manualFromId === manualToId ? (
                  <span className="text-red-700 font-medium">
                    Source and destination facilities must be different.
                  </span>
                ) : manualPreview ? (
                  <span className="font-mono tabular-nums">
                    {manualPreview.distanceKm} km · {manualPreview.hours}h transit ·{' '}
                    {manualPreview.coldOk ? (
                      <span className="text-emerald-700">Constraints verified</span>
                    ) : (
                      <span className="text-amber-700 font-medium">
                        Destination lacks fixed cold-chain storage — insulated transport required
                      </span>
                    )}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualBuilder(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!effectiveBatch || manualFromId === manualToId}
                  className="px-3.5 py-1.5 text-xs font-medium bg-teal-700 text-white rounded hover:bg-teal-800 disabled:opacity-40"
                >
                  Submit Proposal
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {activeTransfers.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No active transfer proposals yet. Generate a proposal from the AI recommendations below or create a custom transfer.
            </div>
          ) : (
            activeTransfers.map((t) => {
              const med = medicines.find((m) => m.id === t.medicineId);
              const fromFac = facilities.find((f) => f.id === t.fromFacilityId);
              const toFac = facilities.find((f) => f.id === t.toFacilityId);

              const statusColor =
                t.status === 'Completed'
                  ? 'text-emerald-700'
                  : t.status === 'In Transit'
                    ? 'text-teal-700'
                    : t.status === 'Approved'
                      ? 'text-slate-900'
                      : 'text-amber-700';

              return (
                <div
                  key={t.id}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-[260px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-slate-900">
                        {med?.name ?? t.medicineId}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-slate-600">{t.lotNumber}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className={`text-xs font-semibold ${statusColor}`}>{t.status}</span>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                      <span className="text-slate-800 font-medium">{fromFac?.code}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      <span className="text-slate-800 font-medium">{toFac?.code}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-semibold text-teal-800">
                        {t.quantity} {med?.unit}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span>
                        {t.distanceKm} km ({t.estimatedTransitHours}h)
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">{t.reason}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {t.status === 'Proposed' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateTransferStatus(t.id, 'Approved')}
                          className="px-3 py-1.5 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateTransferStatus(t.id, 'Dismissed')}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100"
                          title="Dismiss proposal"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    {t.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTransferStatus(t.id, 'In Transit')}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Dispatch Courier
                      </button>
                    )}
                    {t.status === 'In Transit' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTransferStatus(t.id, 'Completed')}
                        className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        Confirm Delivery
                      </button>
                    )}
                    {t.status === 'Completed' && (
                      <span className="text-xs text-emerald-700 font-medium">
                        Inventory Updated
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Optimal Matching Engine Recommendations */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Smart Redistribution Engine Matches ({redistributionMatches.length})
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pairs surplus/expiring lots against predicted shortage sites while verifying transit time and cold-chain compliance
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-6 py-3">Medicine &amp; Batch</th>
                <th className="text-left px-4 py-3">Route</th>
                <th className="text-right px-4 py-3">Transfer Qty</th>
                <th className="text-right px-4 py-3">Runway Impact</th>
                <th className="text-left px-4 py-3">Transport &amp; Constraints</th>
                <th className="text-right px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {redistributionMatches.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    No unmet inter-facility redistribution opportunities detected.
                  </td>
                </tr>
              ) : (
                redistributionMatches.map((m) => {
                  const alreadyProposed = transfers.some(
                    (t) =>
                      t.batchId === m.batchId &&
                      t.toFacilityId === m.toFacilityId &&
                      t.status !== 'Dismissed' &&
                      t.status !== 'Completed',
                  );
                  return (
                    <tr key={m.matchKey} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="font-medium text-slate-900">{m.medicineName}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {m.lotNumber} · Exp in {m.daysToExpiry}d
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono text-xs font-semibold text-slate-800">
                          {m.fromFacilityCode} → {m.toFacilityCode}
                        </div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {m.distanceKm} km · {m.estimatedTransitHours}h
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-semibold text-teal-800">
                        {m.recommendedQty} {m.unit}
                        {m.expirySavingsUnits > 0 && (
                          <div className="text-[11px] font-normal text-emerald-700">
                            Rescues {m.expirySavingsUnits} exp
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-xs">
                        <span className="text-red-700 font-medium">{m.destinationCurrentDays}d</span>
                        {' → '}
                        <span className="text-emerald-700 font-semibold">{m.destinationNewDays}d</span>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div
                          className={
                            m.coldChainVerified
                              ? 'text-slate-700'
                              : 'text-amber-700 font-medium'
                          }
                        >
                          {m.constraintNote}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={alreadyProposed}
                          onClick={() => onCreateProposalFromMatch(m)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                            alreadyProposed
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-teal-700 text-white hover:bg-teal-800'
                          }`}
                        >
                          {alreadyProposed ? 'In Queue' : 'Generate Proposal'}
                        </button>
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
