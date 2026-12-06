import React from 'react';
import { CheckCircle2, PackageCheck, ShoppingBag } from 'lucide-react';
import type {
  Facility,
  Medicine,
  ProcurementRecommendation,
  PurchaseOrder,
  PurchaseOrderStatus,
} from '../types/supply';

interface ProcurementViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  recommendations: ProcurementRecommendation[];
  purchaseOrders: PurchaseOrder[];
  onApproveRecommendation: (rec: ProcurementRecommendation) => void;
  onUpdateOrderStatus: (orderId: string, status: PurchaseOrderStatus) => void;
  onReceiveOrderDelivery: (orderId: string) => void;
}

export const ProcurementView: React.FC<ProcurementViewProps> = ({
  facilities,
  medicines,
  recommendations,
  purchaseOrders,
  onApproveRecommendation,
  onUpdateOrderStatus,
  onReceiveOrderDelivery,
}) => {
  const totalRecommendedCost = recommendations.reduce((s, r) => s + r.estimatedCostUsd, 0);
  const immediateCount = recommendations.filter((r) => r.urgency === 'Immediate').length;
  const activeOrdersCount = purchaseOrders.length;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Immediate Reorders Needed</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-red-700">
              {immediateCount}
            </span>
            <span className="text-xs text-slate-600">below lead-time threshold</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Estimated Replenishment Spend</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              ${totalRecommendedCost.toLocaleString()}
            </span>
            <span className="text-xs text-slate-500">net of internal transfers</span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">Purchase Orders in Pipeline</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-teal-700">
              {activeOrdersCount}
            </span>
            <span className="text-xs text-slate-500">approved or awaiting receipt</span>
          </div>
        </div>
      </div>

      {/* Active Purchase Orders */}
      {purchaseOrders.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Active Purchase Orders ({purchaseOrders.length})
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {purchaseOrders.map((po) => {
              const med = medicines.find((m) => m.id === po.medicineId);
              const fac = facilities.find((f) => f.id === po.facilityId);
              return (
                <div
                  key={po.id}
                  className="px-6 py-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <span>{med?.name}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-slate-600">{fac?.code}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-xs text-teal-700">{po.status}</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                      {po.quantity} {med?.unit} · ${po.estimatedCostUsd.toLocaleString()} · {po.supplierName} ({po.leadTimeDays}d lead)
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {po.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(po.id, 'Ordered')}
                        className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Transmit to Supplier
                      </button>
                    )}
                    {po.status === 'Ordered' && (
                      <button
                        type="button"
                        onClick={() => onReceiveOrderDelivery(po.id)}
                        className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded-md hover:bg-emerald-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <PackageCheck className="w-3.5 h-3.5" />
                        Receive Shipment into Stock
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Intelligent Procurement Recommendations */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Intelligent Procurement Plan
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automatically deducts feasible internal transfers before sizing MOQ-aligned vendor purchase orders
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="text-left px-6 py-3">Medicine / Facility</th>
                <th className="text-right px-4 py-3">Current + Transfers</th>
                <th className="text-right px-4 py-3">Post-Transfer Runway</th>
                <th className="text-right px-4 py-3">Lead Time / Order By</th>
                <th className="text-right px-4 py-3">Recommended PO</th>
                <th className="text-right px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recommendations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    All facilities maintain sufficient safety coverage after planned transfers.
                  </td>
                </tr>
              ) : (
                recommendations.map((rec) => {
                  const alreadyOrdered = purchaseOrders.some(
                    (p) => p.facilityId === rec.facilityId && p.medicineId === rec.medicineId,
                  );

                  const urgencyColor =
                    rec.urgency === 'Immediate'
                      ? 'text-red-700 font-semibold'
                      : rec.urgency === 'Scheduled'
                        ? 'text-amber-700 font-medium'
                        : 'text-slate-600';

                  return (
                    <tr key={rec.recKey} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-3.5 max-w-xs">
                        <div className="font-medium text-slate-900">{rec.medicineName}</div>
                        <div className="text-xs text-slate-500">
                          {rec.facilityName} · {rec.supplierName}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1 leading-snug">
                          {rec.rationale}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div className="text-slate-900 font-medium">{rec.currentUnits}</div>
                        {rec.pendingInboundTransferUnits > 0 && (
                          <div className="text-xs text-teal-700">
                            +{rec.pendingInboundTransferUnits} transfer
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {rec.daysOfSupplyWithTransfers}d
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Burn {rec.avgDailyBurn}/d
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div className={`text-xs ${urgencyColor}`}>
                          {rec.urgency} · {rec.orderByDate}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {rec.supplierLeadTimeDays}d supplier lead
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {rec.recommendedOrderQty} units
                        </div>
                        <div className="text-xs text-slate-500">
                          ${rec.estimatedCostUsd.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={alreadyOrdered}
                          onClick={() => onApproveRecommendation(rec)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                            alreadyOrdered
                              ? 'bg-emerald-50 text-emerald-700 cursor-default'
                              : 'bg-teal-700 text-white hover:bg-teal-800'
                          }`}
                        >
                          {alreadyOrdered ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              PO Created
                            </>
                          ) : (
                            'Approve PO'
                          )}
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
