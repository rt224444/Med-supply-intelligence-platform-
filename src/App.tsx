import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BrainCircuit,
  CalendarClock,
  LayoutDashboard,
  Menu,
  PackageSearch,
  RotateCcw,
  ShoppingCart,
  Sparkles,
  X,
} from 'lucide-react';
import { addDaysIso, createSeedData, getTodayIso } from './data/seedData';
import { computeNetworkIntelligence, estimateTransitHours, haversineKm } from './utils/supplyEngine';
import { OverviewView } from './components/OverviewView';
import { InventoryForecastView } from './components/InventoryForecastView';
import { ExpiryWatchView } from './components/ExpiryWatchView';
import { RedistributionView } from './components/RedistributionView';
import { ProcurementView } from './components/ProcurementView';
import { AiDecisionLabView } from './components/AiDecisionLabView';
import type {
  AiDecisionBrief,
  ChatMessage,
  ConsumptionRecord,
  DemandSimulation,
  Facility,
  InventoryBatch,
  Medicine,
  ProcurementRecommendation,
  PurchaseOrder,
  PurchaseOrderStatus,
  RedistributionMatch,
  TransferProposal,
  TransferStatus,
} from './types/supply';

type NavTab =
  | 'overview'
  | 'inventory'
  | 'expiry'
  | 'redistribution'
  | 'procurement'
  | 'ailab';

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory & Forecast', icon: PackageSearch },
  { id: 'expiry', label: 'Expiry Watch', icon: CalendarClock },
  { id: 'redistribution', label: 'Redistribution', icon: ArrowLeftRight },
  { id: 'procurement', label: 'Procurement', icon: ShoppingCart },
  { id: 'ailab', label: 'AI Decision Lab', icon: BrainCircuit },
];

const STORAGE_KEY = 'medaxis_supply_state_v1';

interface PersistedState {
  facilities: Facility[];
  medicines: Medicine[];
  batches: InventoryBatch[];
  consumption: ConsumptionRecord[];
  transfers: TransferProposal[];
  purchaseOrders: PurchaseOrder[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.batches) && Array.isArray(parsed.facilities)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh seed data
  }
  const seed = createSeedData();
  return {
    ...seed,
    transfers: [],
    purchaseOrders: [],
  };
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPair, setSelectedPair] = useState<{ facilityId: string; medicineId: string } | null>({
    facilityId: 'fac-a',
    medicineId: 'med-x',
  });
  const [simulation, setSimulation] = useState<DemandSimulation>({
    facilityId: 'ALL',
    medicineId: 'ALL',
    surgeMultiplier: 1,
    leadTimeDeltaDays: 0,
  });
  const [toast, setToast] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [aiBrief, setAiBrief] = useState<AiDecisionBrief | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const intelligence = useMemo(() => {
    return computeNetworkIntelligence({
      facilities: state.facilities,
      medicines: state.medicines,
      batches: state.batches,
      consumption: state.consumption,
      activeTransfers: state.transfers,
      simulation,
    });
  }, [state, simulation]);

  const buildNetworkSnapshot = () => {
    return {
      generatedAt: new Date().toISOString(),
      activeSimulation: simulation,
      facilities: state.facilities.map((f) => ({
        code: f.code,
        name: f.name,
        type: f.type,
        coldChainCapable: f.coldChainCapable,
      })),
      criticalAndWarningLines: intelligence.forecasts
        .filter((f) => f.riskLevel === 'Critical' || f.riskLevel === 'Warning')
        .map((f) => ({
          facility: f.facilityCode,
          medicine: f.medicineName,
          unitsOnHand: f.totalUnits,
          unit: f.unit,
          avgDailyBurn: f.avgDailyBurn,
          trend7dPct: f.trendPct,
          daysOfSupply: f.daysOfSupply,
          predictedStockoutDate: f.predictedStockoutDate,
        })),
      expiringSurplusLines: intelligence.forecasts
        .filter((f) => f.expiringBeforeConsumedUnits > 0)
        .map((f) => ({
          facility: f.facilityCode,
          medicine: f.medicineName,
          unitsOnHand: f.totalUnits,
          expiringUnusedUnits: f.expiringBeforeConsumedUnits,
          nearestExpiryDays: f.nearestExpiryDays,
          atRiskUsd: f.atRiskValueUsd,
        })),
      topRedistributionMatches: intelligence.redistributionMatches.slice(0, 8).map((m) => ({
        medicine: m.medicineName,
        from: m.fromFacilityCode,
        to: m.toFacilityCode,
        qty: m.recommendedQty,
        transitHours: m.estimatedTransitHours,
        coldChainVerified: m.coldChainVerified,
        constraintNote: m.constraintNote,
        destDaysBefore: m.destinationCurrentDays,
        destDaysAfter: m.destinationNewDays,
        expiryUnitsSaved: m.expirySavingsUnits,
      })),
      topProcurementNeeds: intelligence.procurementRecommendations.slice(0, 6).map((p) => ({
        facility: p.facilityCode,
        medicine: p.medicineName,
        urgency: p.urgency,
        postTransferRunwayDays: p.daysOfSupplyWithTransfers,
        supplierLeadTimeDays: p.supplierLeadTimeDays,
        recommendedOrderQty: p.recommendedOrderQty,
        estimatedCostUsd: p.estimatedCostUsd,
      })),
    };
  };

  const handleRunAiAnalysis = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ networkSnapshot: buildNetworkSnapshot() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI analysis.');
      }
      setAiBrief(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI decision service.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendChatQuestion = async (question: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          networkSnapshot: buildNetworkSnapshot(),
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get AI advisor response.');
      }
      setChatMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.answer,
          timestamp: data.timestamp || new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI advisor.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleAdjustBatchQty = (batchId: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) =>
        b.id === batchId ? { ...b, quantity: Math.max(0, b.quantity + delta) } : b,
      ),
    }));
    setToast(`Batch inventory adjusted (${delta > 0 ? `+${delta}` : delta} units).`);
  };

  const handleAddBatch = (params: {
    facilityId: string;
    medicineId: string;
    lotNumber: string;
    quantity: number;
    expiryDate: string;
  }) => {
    const newBatch: InventoryBatch = {
      id: `bat-${Date.now()}`,
      facilityId: params.facilityId,
      medicineId: params.medicineId,
      lotNumber: params.lotNumber,
      quantity: params.quantity,
      expiryDate: params.expiryDate,
      receivedDate: getTodayIso(),
      status: 'Available',
    };
    setState((prev) => ({
      ...prev,
      batches: [...prev.batches, newBatch],
    }));
    setToast(`Added batch ${params.lotNumber} (${params.quantity} units) to inventory.`);
  };

  const handleQuarantineBatch = (batchId: string) => {
    setState((prev) => ({
      ...prev,
      batches: prev.batches.map((b) =>
        b.id === batchId ? { ...b, status: 'Quarantined' } : b,
      ),
    }));
    setToast('Expired lot moved to quarantine.');
  };

  const handleCreateProposalFromMatch = (match: RedistributionMatch) => {
    const exists = state.transfers.some(
      (t) =>
        t.batchId === match.batchId &&
        t.toFacilityId === match.toFacilityId &&
        t.status !== 'Dismissed' &&
        t.status !== 'Completed',
    );
    if (exists) {
      setToast('Transfer proposal already exists in the active workflow.');
      return;
    }

    const proposal: TransferProposal = {
      id: `trf-${Date.now()}`,
      medicineId: match.medicineId,
      fromFacilityId: match.fromFacilityId,
      toFacilityId: match.toFacilityId,
      batchId: match.batchId,
      lotNumber: match.lotNumber,
      quantity: match.recommendedQty,
      estimatedTransitHours: match.estimatedTransitHours,
      distanceKm: match.distanceKm,
      coldChainVerified: match.coldChainVerified,
      reason: match.reason,
      expirySavingsUnits: match.expirySavingsUnits,
      stockoutDaysAdded: Math.round((match.destinationNewDays - match.destinationCurrentDays) * 10) / 10,
      status: 'Proposed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      transfers: [proposal, ...prev.transfers],
    }));
    setToast(
      `Transfer proposal created: ${match.recommendedQty} ${match.unit} (${match.fromFacilityCode} → ${match.toFacilityCode}).`,
    );
  };

  const handleCreateManualProposal = (params: {
    medicineId: string;
    fromFacilityId: string;
    toFacilityId: string;
    batchId: string;
    quantity: number;
    reason: string;
  }) => {
    const src = state.facilities.find((f) => f.id === params.fromFacilityId);
    const dst = state.facilities.find((f) => f.id === params.toFacilityId);
    const med = state.medicines.find((m) => m.id === params.medicineId);
    const batch = state.batches.find((b) => b.id === params.batchId);
    if (!src || !dst || !med || !batch) return;

    const distanceKm = haversineKm(src, dst);
    const hours = estimateTransitHours(distanceKm, med.coldChainRequired);
    const coldOk = !med.coldChainRequired || (src.coldChainCapable && dst.coldChainCapable);

    const proposal: TransferProposal = {
      id: `trf-${Date.now()}`,
      medicineId: med.id,
      fromFacilityId: src.id,
      toFacilityId: dst.id,
      batchId: batch.id,
      lotNumber: batch.lotNumber,
      quantity: params.quantity,
      estimatedTransitHours: hours,
      distanceKm,
      coldChainVerified: coldOk,
      reason: params.reason,
      expirySavingsUnits: 0,
      stockoutDaysAdded: 0,
      status: 'Proposed',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      transfers: [proposal, ...prev.transfers],
    }));
    setToast(`Custom transfer proposal submitted (${src.code} → ${dst.code}).`);
  };

  const handleUpdateTransferStatus = (transferId: string, nextStatus: TransferStatus) => {
    setState((prev) => {
      const target = prev.transfers.find((t) => t.id === transferId);
      if (!target) return prev;

      let updatedBatches = [...prev.batches];

      // Deduct from source batch when dispatched (In Transit)
      if (nextStatus === 'In Transit' && target.status !== 'In Transit') {
        updatedBatches = updatedBatches.map((b) =>
          b.id === target.batchId
            ? { ...b, quantity: Math.max(0, b.quantity - target.quantity) }
            : b,
        );
      }

      // Credit destination facility when delivery is confirmed (Completed)
      if (nextStatus === 'Completed' && target.status !== 'Completed') {
        const srcBatch = prev.batches.find((b) => b.id === target.batchId);
        const newBatch: InventoryBatch = {
          id: `bat-trf-${Date.now()}`,
          facilityId: target.toFacilityId,
          medicineId: target.medicineId,
          lotNumber: target.lotNumber,
          quantity: target.quantity,
          expiryDate: srcBatch?.expiryDate ?? addDaysIso(getTodayIso(), 45),
          receivedDate: getTodayIso(),
          status: 'Available',
        };
        updatedBatches.push(newBatch);
      }

      return {
        ...prev,
        batches: updatedBatches,
        transfers: prev.transfers.map((t) =>
          t.id === transferId
            ? {
                ...t,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
                authorizedBy: nextStatus === 'Approved' ? 'Dr. Elena Vance' : t.authorizedBy,
              }
            : t,
        ),
      };
    });

    if (nextStatus === 'In Transit') {
      setToast('Courier dispatched — source facility lot inventory updated.');
    } else if (nextStatus === 'Completed') {
      setToast('Delivery confirmed — destination facility inventory credited.');
    } else {
      setToast(`Transfer status updated to ${nextStatus}.`);
    }
  };

  const handleApproveRecommendation = (rec: ProcurementRecommendation) => {
    const newPo: PurchaseOrder = {
      id: `po-${Date.now()}`,
      medicineId: rec.medicineId,
      facilityId: rec.facilityId,
      quantity: rec.recommendedOrderQty,
      estimatedCostUsd: rec.estimatedCostUsd,
      supplierName: rec.supplierName,
      leadTimeDays: rec.supplierLeadTimeDays,
      rationale: rec.rationale,
      urgency: rec.urgency,
      status: 'Approved',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPo, ...prev.purchaseOrders],
    }));
    setToast(`Purchase order approved for ${rec.recommendedOrderQty} units (${rec.facilityCode}).`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: PurchaseOrderStatus) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === orderId ? { ...p, status } : p,
      ),
    }));
    setToast(`Purchase order marked as ${status}.`);
  };

  const handleReceiveOrderDelivery = (orderId: string) => {
    setState((prev) => {
      const po = prev.purchaseOrders.find((p) => p.id === orderId);
      if (!po) return prev;
      const newBatch: InventoryBatch = {
        id: `bat-po-${Date.now()}`,
        facilityId: po.facilityId,
        medicineId: po.medicineId,
        lotNumber: `PO-${Math.floor(1000 + Math.random() * 9000)}`,
        quantity: po.quantity,
        expiryDate: addDaysIso(getTodayIso(), 180),
        receivedDate: getTodayIso(),
        status: 'Available',
      };
      return {
        ...prev,
        batches: [...prev.batches, newBatch],
        purchaseOrders: prev.purchaseOrders.filter((p) => p.id !== orderId),
      };
    });
    setToast('Vendor shipment received into facility inventory.');
  };

  const handleResetDemo = () => {
    const fresh = createSeedData();
    setState({
      ...fresh,
      transfers: [],
      purchaseOrders: [],
    });
    setSimulation({
      facilityId: 'ALL',
      medicineId: 'ALL',
      surgeMultiplier: 1,
      leadTimeDeltaDays: 0,
    });
    setAiBrief(null);
    setChatMessages([]);
    setToast('Network inventory reset to initial regional baseline.');
  };

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Overview';
  const isSimActive =
    simulation.surgeMultiplier !== 1 ||
    simulation.leadTimeDeltaDays !== 0 ||
    simulation.facilityId !== 'ALL';

  const toggleQuickSurge = () => {
    if (isSimActive) {
      setSimulation({
        facilityId: 'ALL',
        medicineId: 'ALL',
        surgeMultiplier: 1,
        leadTimeDeltaDays: 0,
      });
      setToast('Returned to 1.0x baseline demand.');
    } else {
      setSimulation({
        facilityId: 'fac-a',
        medicineId: 'ALL',
        surgeMultiplier: 1.5,
        leadTimeDeltaDays: 0,
      });
      setToast('Simulating +50% Trauma Demand Surge at Metro General (Fac A).');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (256px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200">
            <span className="font-display font-bold text-xl tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              MedAxis
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Profile & Reset */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3">
            {!avatarFailed ? (
              <img
                src="/src/assets/images/avatar_pharmacy_director_1796567473668.jpg"
                alt="Dr. Elena Vance"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-teal-700 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                EV
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-900 truncate">
                Dr. Elena Vance
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Pharmacy Operations
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            className="w-full px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Baseline Data
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 px-6 bg-white border-b border-slate-200 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="text-slate-400">Regional Network</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleQuickSurge}
              className={`px-3.5 py-2 text-xs font-medium rounded-md inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                isSimActive
                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              {isSimActive ? `Surge Active (${simulation.surgeMultiplier}x)` : 'Simulate ER Surge'}
            </button>

            <button
              type="button"
              onClick={() => {
                handleRunAiAnalysis();
                if (activeTab !== 'overview' && activeTab !== 'ailab') {
                  setActiveTab('ailab');
                }
              }}
              disabled={aiLoading}
              className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Analyzing…' : 'Analyze Network'}
            </button>
          </div>
        </header>

        {/* Action Toast Banner */}
        {toast && (
          <div className="mx-6 mt-4 px-4 py-2.5 bg-slate-900 text-white text-xs rounded-md flex items-center justify-between gap-4">
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-slate-400 hover:text-white"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 p-6 max-w-[1400px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              facilities={state.facilities}
              medicines={state.medicines}
              forecasts={intelligence.forecasts}
              redistributionMatches={intelligence.redistributionMatches}
              procurementRecommendations={intelligence.procurementRecommendations}
              transfers={state.transfers}
              aiBrief={aiBrief}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAiAnalysis={handleRunAiAnalysis}
              onSelectCell={(facilityId, medicineId) => {
                setSelectedPair({ facilityId, medicineId });
                setActiveTab('inventory');
              }}
              onCreateProposalFromMatch={handleCreateProposalFromMatch}
              onNavigate={(tab) => setActiveTab(tab as NavTab)}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryForecastView
              facilities={state.facilities}
              medicines={state.medicines}
              forecasts={intelligence.forecasts}
              redistributionMatches={intelligence.redistributionMatches}
              selectedPair={selectedPair}
              onSelectPair={setSelectedPair}
              onAdjustBatchQty={handleAdjustBatchQty}
              onAddBatch={handleAddBatch}
              onCreateProposalFromMatch={handleCreateProposalFromMatch}
            />
          )}

          {activeTab === 'expiry' && (
            <ExpiryWatchView
              facilities={state.facilities}
              medicines={state.medicines}
              batches={state.batches}
              forecasts={intelligence.forecasts}
              redistributionMatches={intelligence.redistributionMatches}
              onCreateProposalFromMatch={handleCreateProposalFromMatch}
              onQuarantineBatch={handleQuarantineBatch}
              onNavigateToRedistribution={() => setActiveTab('redistribution')}
            />
          )}

          {activeTab === 'redistribution' && (
            <RedistributionView
              facilities={state.facilities}
              medicines={state.medicines}
              batches={state.batches}
              redistributionMatches={intelligence.redistributionMatches}
              transfers={state.transfers}
              onCreateProposalFromMatch={handleCreateProposalFromMatch}
              onCreateManualProposal={handleCreateManualProposal}
              onUpdateTransferStatus={handleUpdateTransferStatus}
            />
          )}

          {activeTab === 'procurement' && (
            <ProcurementView
              facilities={state.facilities}
              medicines={state.medicines}
              recommendations={intelligence.procurementRecommendations}
              purchaseOrders={state.purchaseOrders}
              onApproveRecommendation={handleApproveRecommendation}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onReceiveOrderDelivery={handleReceiveOrderDelivery}
            />
          )}

          {activeTab === 'ailab' && (
            <AiDecisionLabView
              facilities={state.facilities}
              medicines={state.medicines}
              forecasts={intelligence.forecasts}
              redistributionMatches={intelligence.redistributionMatches}
              procurementRecommendations={intelligence.procurementRecommendations}
              simulation={simulation}
              onUpdateSimulation={setSimulation}
              aiBrief={aiBrief}
              aiLoading={aiLoading}
              aiError={aiError}
              onRunAiAnalysis={handleRunAiAnalysis}
              chatMessages={chatMessages}
              chatLoading={chatLoading}
              chatError={chatError}
              onSendChatQuestion={handleSendChatQuestion}
            />
          )}
        </main>
      </div>
    </div>
  );
}
