import React, { useState } from 'react';
import { RotateCcw, Send, Sparkles } from 'lucide-react';
import type {
  AiDecisionBrief,
  ChatMessage,
  DemandSimulation,
  Facility,
  FacilityMedicineForecast,
  Medicine,
  ProcurementRecommendation,
  RedistributionMatch,
} from '../types/supply';

interface AiDecisionLabViewProps {
  facilities: Facility[];
  medicines: Medicine[];
  forecasts: FacilityMedicineForecast[];
  redistributionMatches: RedistributionMatch[];
  procurementRecommendations: ProcurementRecommendation[];
  simulation: DemandSimulation;
  onUpdateSimulation: (sim: DemandSimulation) => void;
  aiBrief: AiDecisionBrief | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiAnalysis: () => void;
  chatMessages: ChatMessage[];
  chatLoading: boolean;
  chatError: string | null;
  onSendChatQuestion: (question: string) => void;
}

const STARTER_QUESTIONS = [
  'Why is Facility A running out of Epinephrine (Med-X) and how do we prevent it?',
  'Which expiring batches can be rescued via inter-facility redistribution today?',
  'What cold-chain or transit constraints limit Insulin Glargine transfers?',
  'Summarize today’s top 3 prioritized actions across transfers and vendor orders.',
];

export const AiDecisionLabView: React.FC<AiDecisionLabViewProps> = ({
  facilities,
  medicines,
  forecasts,
  redistributionMatches,
  procurementRecommendations,
  simulation,
  onUpdateSimulation,
  aiBrief,
  aiLoading,
  aiError,
  onRunAiAnalysis,
  chatMessages,
  chatLoading,
  chatError,
  onSendChatQuestion,
}) => {
  const [questionInput, setQuestionInput] = useState('');

  const criticalCount = forecasts.filter((f) => f.riskLevel === 'Critical').length;
  const expiringUnits = forecasts.reduce((s, f) => s + f.expiringBeforeConsumedUnits, 0);
  const immediatePOs = procurementRecommendations.filter((p) => p.urgency === 'Immediate').length;

  const isBaseline =
    simulation.facilityId === 'ALL' &&
    simulation.medicineId === 'ALL' &&
    simulation.surgeMultiplier === 1 &&
    simulation.leadTimeDeltaDays === 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionInput.trim();
    if (!trimmed || chatLoading) return;
    onSendChatQuestion(trimmed);
    setQuestionInput('');
  };

  return (
    <div className="space-y-6">
      {/* Interactive What-If Scenario Simulator */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Supply-Chain Stress &amp; Demand Surge Simulator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stress-test facility demand spikes or supplier delays to preview downstream stockout and redistribution shifts
            </p>
          </div>
          {!isBaseline && (
            <button
              type="button"
              onClick={() =>
                onUpdateSimulation({
                  facilityId: 'ALL',
                  medicineId: 'ALL',
                  surgeMultiplier: 1,
                  leadTimeDeltaDays: 0,
                })
              }
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Baseline
            </button>
          )}
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Target Facility
            </label>
            <select
              value={simulation.facilityId}
              onChange={(e) =>
                onUpdateSimulation({ ...simulation, facilityId: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800"
            >
              <option value="ALL">All Facilities (Network-Wide)</option>
              {facilities.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.shortName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Target Medicine
            </label>
            <select
              value={simulation.medicineId}
              onChange={(e) =>
                onUpdateSimulation({ ...simulation, medicineId: e.target.value })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800"
            >
              <option value="ALL">All Essential Medicines</option>
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Demand Surge Multiplier
            </label>
            <select
              value={String(simulation.surgeMultiplier)}
              onChange={(e) =>
                onUpdateSimulation({
                  ...simulation,
                  surgeMultiplier: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 font-mono"
            >
              <option value="1">1.0x (Baseline Burn)</option>
              <option value="1.25">1.25x (+25% Seasonal)</option>
              <option value="1.5">1.50x (+50% ER Surge)</option>
              <option value="2">2.00x (+100% Mass Casualty)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Supplier Lead-Time Shift
            </label>
            <select
              value={String(simulation.leadTimeDeltaDays)}
              onChange={(e) =>
                onUpdateSimulation({
                  ...simulation,
                  leadTimeDeltaDays: Number(e.target.value),
                })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 font-mono"
            >
              <option value="0">+0d (Normal Logistics)</option>
              <option value="3">+3d (Freight Congestion)</option>
              <option value="7">+7d (Vendor Disruption)</option>
            </select>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-6 text-xs font-mono tabular-nums text-slate-700">
          <span>
            Critical Lines: <strong className="text-red-700">{criticalCount}</strong>
          </span>
          <span>
            Expiry At-Risk: <strong className="text-amber-700">{expiringUnits} units</strong>
          </span>
          <span>
            Transfer Matches: <strong className="text-teal-700">{redistributionMatches.length}</strong>
          </span>
          <span>
            Immediate POs: <strong className="text-slate-900">{immediatePOs}</strong>
          </span>
        </div>
      </section>

      {/* Two-Column Split: Gemini Structured Brief + Interactive Decision Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Structured AI Brief */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Executive Root-Cause Analysis
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Grounded in live inventory, expiry horizons, and current simulation parameters
              </p>
            </div>
            <button
              type="button"
              onClick={onRunAiAnalysis}
              disabled={aiLoading}
              className="px-3.5 py-1.5 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiLoading ? 'Synthesizing…' : aiBrief ? 'Re-Analyze' : 'Generate Analysis'}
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
                <div className="h-4 bg-slate-200 rounded w-2/3" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-3 bg-slate-100 rounded w-5/6" />
                <div className="h-20 bg-slate-100 rounded mt-4" />
                <div className="h-20 bg-slate-100 rounded" />
              </div>
            ) : aiBrief ? (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-semibold text-teal-800">
                    {aiBrief.networkRiskPosture}
                  </div>
                  <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                    {aiBrief.executiveSummary}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-4 space-y-4">
                  {aiBrief.shortageInsights.map((item, i) => (
                    <div key={i} className="pb-4 border-b border-slate-100 last:border-b-0 last:pb-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {item.medicineName} · {item.facilityName}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            item.severity === 'Critical'
                              ? 'text-red-700'
                              : item.severity === 'Elevated'
                                ? 'text-amber-700'
                                : 'text-teal-700'
                          }`}
                        >
                          {item.severity}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong className="text-slate-800">Why it occurs:</strong> {item.rootCause}
                      </p>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        <strong className="text-slate-800">Clinical impact:</strong> {item.clinicalImpact}
                      </p>
                      <p className="text-xs text-teal-800 leading-relaxed">
                        <strong>Recommended action:</strong> {item.recommendedAction} — {item.expectedOutcome}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-10 text-center space-y-3">
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Run a Gemini Decision Intelligence scan to diagnose why shortages are forming under current burn rates and generate an authorized action brief.
                </p>
                <button
                  type="button"
                  onClick={onRunAiAnalysis}
                  className="px-4 py-2 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800"
                >
                  Generate Executive Brief
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Interactive Decision Advisor */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900">
              Interactive Supply Decision Advisor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ask supply-chain, cold-chain constraint, or scenario questions against live facility inventory
            </p>
          </div>

          <div className="p-6 space-y-4 flex-1 max-h-[480px] overflow-y-auto">
            {chatMessages.length === 0 ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-500">
                  Select a prompt below or enter a custom operational question:
                </p>
                <div className="space-y-2">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSendChatQuestion(q)}
                      className="w-full text-left px-3.5 py-2.5 text-xs text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {chatMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={
                      msg.role === 'user'
                        ? 'pl-8 flex justify-end'
                        : 'pr-4 flex justify-start'
                    }
                  >
                    <div
                      className={`px-4 py-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.role === 'user'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-50 border border-slate-200 text-slate-800'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div className="text-xs text-slate-500 animate-pulse">
                    Analyzing network inventory and constraints…
                  </div>
                )}
              </div>
            )}

            {chatError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded text-xs text-red-800">
                {chatError}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Ask about stockouts, expiry risks, or transfer constraints…"
              className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-600/20 focus:border-teal-700"
            />
            <button
              type="submit"
              disabled={!questionInput.trim() || chatLoading}
              className="px-3.5 py-2 text-xs font-medium bg-teal-700 text-white rounded-md hover:bg-teal-800 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Ask
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
