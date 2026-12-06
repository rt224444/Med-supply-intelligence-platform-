import { addDaysIso, getTodayIso } from '../data/seedData';
import type {
  ConsumptionRecord,
  DemandSimulation,
  Facility,
  FacilityMedicineForecast,
  InventoryBatch,
  Medicine,
  ProcurementRecommendation,
  RedistributionMatch,
  StockoutRiskLevel,
  TransferProposal,
} from '../types/supply';

export function daysBetweenIso(fromIso: string, toIso: string): number {
  const [y1, m1, d1] = fromIso.split('-').map(Number);
  const [y2, m2, d2] = toIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((t2 - t1) / 86400000);
}

export function haversineKm(f1: Facility, f2: Facility): number {
  const R = 6371;
  const dLat = ((f2.lat - f1.lat) * Math.PI) / 180;
  const dLng = ((f2.lng - f1.lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((f1.lat * Math.PI) / 180) *
      Math.cos((f2.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(4, Math.round(R * c * 10) / 10);
}

export function estimateTransitHours(distanceKm: number, coldChain: boolean): number {
  // Base dispatch & courier handoff + urban road speed (~32 km/h)
  const prepHours = coldChain ? 1.5 : 0.8;
  return Math.round((prepHours + distanceKm / 32) * 10) / 10;
}

export function computeConsumptionMetrics(history14d: number[]): {
  baselineBurn: number;
  trendPct: number;
} {
  if (!history14d || history14d.length === 0) {
    return { baselineBurn: 0.5, trendPct: 0 };
  }
  const prior7 = history14d.slice(0, 7);
  const recent7 = history14d.slice(7);
  const avgPrior = prior7.reduce((s, v) => s + v, 0) / Math.max(1, prior7.length);
  const avgRecent = recent7.reduce((s, v) => s + v, 0) / Math.max(1, recent7.length);

  // Weighted forecast: 65% recent 7d + 35% prior 7d
  const weighted = Math.max(0.25, avgRecent * 0.65 + avgPrior * 0.35);
  const trendPct =
    avgPrior > 0 ? Math.round(((avgRecent - avgPrior) / avgPrior) * 100) : 0;

  return {
    baselineBurn: Math.round(weighted * 100) / 100,
    trendPct,
  };
}

/**
 * Simulates FEFO consumption across batches to compute how many units
 * will remain unconsumed when each batch reaches its expiry date.
 */
export function computeExpiringBeforeConsumed(
  batches: InventoryBatch[],
  dailyBurn: number,
  todayIso: string,
): {
  nearestExpiryDate: string | null;
  nearestExpiryDays: number | null;
  expiringBeforeConsumedUnits: number;
} {
  const active = batches
    .filter((b) => b.status === 'Available' && b.quantity > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  if (active.length === 0) {
    return {
      nearestExpiryDate: null,
      nearestExpiryDays: null,
      expiringBeforeConsumedUnits: 0,
    };
  }

  const nearestExpiryDate = active[0].expiryDate;
  const nearestExpiryDays = daysBetweenIso(todayIso, nearestExpiryDate);

  if (dailyBurn <= 0) {
    const totalQty = active.reduce((s, b) => s + b.quantity, 0);
    return {
      nearestExpiryDate,
      nearestExpiryDays,
      expiringBeforeConsumedUnits: totalQty,
    };
  }

  let dayCursor = 0;
  let expiringWaste = 0;

  for (const batch of active) {
    const daysUntilExp = Math.max(0, daysBetweenIso(todayIso, batch.expiryDate));
    const remainingWindowDays = Math.max(0, daysUntilExp - dayCursor);
    const maxConsumableFromBatch = Math.floor(remainingWindowDays * dailyBurn);

    if (batch.quantity > maxConsumableFromBatch) {
      expiringWaste += batch.quantity - maxConsumableFromBatch;
      dayCursor += maxConsumableFromBatch / dailyBurn;
    } else {
      dayCursor += batch.quantity / dailyBurn;
    }
  }

  return {
    nearestExpiryDate,
    nearestExpiryDays,
    expiringBeforeConsumedUnits: Math.max(0, Math.round(expiringWaste)),
  };
}

export function classifyRisk(daysOfSupply: number): StockoutRiskLevel {
  if (daysOfSupply < 7) return 'Critical';
  if (daysOfSupply < 14) return 'Warning';
  if (daysOfSupply <= 35) return 'Adequate';
  return 'Surplus';
}

export function computeNetworkIntelligence(params: {
  facilities: Facility[];
  medicines: Medicine[];
  batches: InventoryBatch[];
  consumption: ConsumptionRecord[];
  activeTransfers: TransferProposal[];
  simulation: DemandSimulation;
  todayIso?: string;
}): {
  forecasts: FacilityMedicineForecast[];
  redistributionMatches: RedistributionMatch[];
  procurementRecommendations: ProcurementRecommendation[];
} {
  const todayIso = params.todayIso ?? getTodayIso();
  const { facilities, medicines, batches, consumption, activeTransfers, simulation } = params;

  const forecasts: FacilityMedicineForecast[] = [];

  for (const med of medicines) {
    for (const fac of facilities) {
      const facBatches = batches.filter(
        (b) =>
          b.facilityId === fac.id &&
          b.medicineId === med.id &&
          b.status === 'Available' &&
          b.quantity > 0,
      );

      // Only track pairs that exist in consumption records or have active inventory
      const consRec = consumption.find(
        (c) => c.facilityId === fac.id && c.medicineId === med.id,
      );
      if (!consRec && facBatches.length === 0) continue;

      const totalUnits = facBatches.reduce((s, b) => s + b.quantity, 0);
      const history14d = consRec?.dailyHistory14d ?? [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
      const { baselineBurn, trendPct } = computeConsumptionMetrics(history14d);

      const appliesSurge =
        (simulation.facilityId === 'ALL' || simulation.facilityId === fac.id) &&
        (simulation.medicineId === 'ALL' || simulation.medicineId === med.id);

      const avgDailyBurn = Math.round(
        baselineBurn * (appliesSurge ? simulation.surgeMultiplier : 1) * 100,
      ) / 100;

      const daysOfSupply =
        avgDailyBurn > 0
          ? Math.round((totalUnits / avgDailyBurn) * 10) / 10
          : 999;

      const predictedStockoutDate = addDaysIso(
        todayIso,
        Math.min(365, Math.max(0, Math.floor(daysOfSupply))),
      );

      const {
        nearestExpiryDate,
        nearestExpiryDays,
        expiringBeforeConsumedUnits,
      } = computeExpiringBeforeConsumed(facBatches, avgDailyBurn, todayIso);

      // Safety stock target at source before allowing surplus outflow: 14 days
      const safetyFloor = Math.ceil(avgDailyBurn * 14);
      const excessAboveSafety = Math.max(0, totalUnits - safetyFloor);
      const surplusTransferableUnits = Math.max(
        excessAboveSafety,
        Math.min(totalUnits - Math.ceil(avgDailyBurn * 7), expiringBeforeConsumedUnits),
      );

      forecasts.push({
        facilityId: fac.id,
        facilityCode: fac.code,
        facilityName: fac.name,
        facilityShortName: fac.shortName,
        medicineId: med.id,
        medicineCode: med.code,
        medicineName: med.name,
        category: med.category,
        unit: med.unit,
        totalUnits,
        avgDailyBurn,
        baselineBurn,
        trendPct,
        daysOfSupply,
        predictedStockoutDate,
        riskLevel: classifyRisk(daysOfSupply),
        nearestExpiryDate,
        nearestExpiryDays,
        expiringBeforeConsumedUnits,
        atRiskValueUsd: Math.round(expiringBeforeConsumedUnits * med.unitCostUsd),
        surplusTransferableUnits: Math.max(0, surplusTransferableUnits),
        dailyHistory14d: history14d,
        batches: facBatches.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)),
      });
    }
  }

  // Smart Resource Redistribution Matching
  const redistributionMatches: RedistributionMatch[] = [];
  const pendingOutByBatch = new Map<string, number>();
  const pendingInByPair = new Map<string, number>();

  for (const t of activeTransfers) {
    if (t.status === 'Proposed' || t.status === 'Approved' || t.status === 'In Transit') {
      pendingOutByBatch.set(t.batchId, (pendingOutByBatch.get(t.batchId) ?? 0) + t.quantity);
      const key = `${t.toFacilityId}::${t.medicineId}`;
      pendingInByPair.set(key, (pendingInByPair.get(key) ?? 0) + t.quantity);
    }
  }

  for (const med of medicines) {
    const medForecasts = forecasts.filter((f) => f.medicineId === med.id);
    const deficits = medForecasts
      .filter((f) => f.daysOfSupply < 14)
      .sort((a, b) => a.daysOfSupply - b.daysOfSupply);

    const sources = medForecasts
      .filter((f) => f.surplusTransferableUnits >= 4)
      .sort((a, b) => b.expiringBeforeConsumedUnits - a.expiringBeforeConsumedUnits || b.surplusTransferableUnits - a.surplusTransferableUnits);

    // Track remaining available surplus per source during matching
    const remainingSurplus = new Map<string, number>();
    for (const s of sources) {
      const committed = s.batches.reduce(
        (acc, b) => acc + (pendingOutByBatch.get(b.id) ?? 0),
        0,
      );
      remainingSurplus.set(s.facilityId, Math.max(0, s.surplusTransferableUnits - committed));
    }

    for (const dest of deficits) {
      const destFac = facilities.find((f) => f.id === dest.facilityId)!;
      const alreadyInbound = pendingInByPair.get(`${dest.facilityId}::${med.id}`) ?? 0;
      const targetUnits = Math.ceil(dest.avgDailyBurn * 21); // 21-day safe target
      let needed = Math.max(0, targetUnits - (dest.totalUnits + alreadyInbound));
      if (needed < 3) continue;

      // Sort sources by: cold-chain compatibility, expiry rescue priority, then shortest distance
      const rankedSources = [...sources]
        .filter((s) => s.facilityId !== dest.facilityId && (remainingSurplus.get(s.facilityId) ?? 0) >= 3)
        .sort((a, b) => {
          const fa = facilities.find((f) => f.id === a.facilityId)!;
          const fb = facilities.find((f) => f.id === b.facilityId)!;
          const compatA = !med.coldChainRequired || (fa.coldChainCapable && destFac.coldChainCapable) ? 1 : 0;
          const compatB = !med.coldChainRequired || (fb.coldChainCapable && destFac.coldChainCapable) ? 1 : 0;
          if (compatA !== compatB) return compatB - compatA;
          if (b.expiringBeforeConsumedUnits !== a.expiringBeforeConsumedUnits) {
            return b.expiringBeforeConsumedUnits - a.expiringBeforeConsumedUnits;
          }
          return haversineKm(fa, destFac) - haversineKm(fb, destFac);
        });

      for (const src of rankedSources) {
        if (needed < 3) break;
        const avail = remainingSurplus.get(src.facilityId) ?? 0;
        if (avail < 3) continue;

        const srcFac = facilities.find((f) => f.id === src.facilityId)!;
        const distanceKm = haversineKm(srcFac, destFac);
        const estimatedTransitHours = estimateTransitHours(distanceKm, med.coldChainRequired);
        const coldChainVerified =
          !med.coldChainRequired || (srcFac.coldChainCapable && destFac.coldChainCapable);

        // Pick FEFO batch from source
        const batch = src.batches.find(
          (b) => b.quantity - (pendingOutByBatch.get(b.id) ?? 0) >= 3,
        );
        if (!batch) continue;

        const batchAvail = Math.min(avail, batch.quantity - (pendingOutByBatch.get(batch.id) ?? 0));
        const recommendedQty = Math.min(needed, batchAvail);
        if (recommendedQty < 3) continue;

        const daysToExpiry = daysBetweenIso(todayIso, batch.expiryDate);
        const expirySavingsUnits = Math.min(recommendedQty, src.expiringBeforeConsumedUnits);
        const stockoutDaysAdded =
          dest.avgDailyBurn > 0
            ? Math.round((recommendedQty / dest.avgDailyBurn) * 10) / 10
            : 14;
        const destinationNewDays =
          Math.round((dest.daysOfSupply + stockoutDaysAdded) * 10) / 10;

        const constraintNote = coldChainVerified
          ? med.coldChainRequired
            ? `2–8°C validated courier (${estimatedTransitHours}h)`
            : `Standard courier (${estimatedTransitHours}h)`
          : `Cold-chain equipment missing at ${destFac.code} — insulated thermal tote required`;

        const reason =
          expirySavingsUnits > 0
            ? `${destFac.code} faces stockout in ${dest.daysOfSupply}d while ${srcFac.code} has ${src.expiringBeforeConsumedUnits} ${med.unit} expiring before local consumption.`
            : `${destFac.code} faces stockout in ${dest.daysOfSupply}d; ${srcFac.code} holds ${src.daysOfSupply}d of supply above 14d safety floor.`;

        const priorityScore =
          (dest.riskLevel === 'Critical' ? 50 : 25) +
          (expirySavingsUnits > 0 ? 30 : 0) +
          (coldChainVerified ? 15 : -15) -
          Math.round(estimatedTransitHours);

        redistributionMatches.push({
          matchKey: `${src.facilityId}-${dest.facilityId}-${batch.id}`,
          medicineId: med.id,
          medicineCode: med.code,
          medicineName: med.name,
          unit: med.unit,
          fromFacilityId: src.facilityId,
          fromFacilityCode: src.facilityCode,
          fromFacilityName: src.facilityShortName,
          toFacilityId: dest.facilityId,
          toFacilityCode: dest.facilityCode,
          toFacilityName: dest.facilityShortName,
          batchId: batch.id,
          lotNumber: batch.lotNumber,
          batchExpiryDate: batch.expiryDate,
          daysToExpiry,
          recommendedQty,
          distanceKm,
          estimatedTransitHours,
          coldChainRequired: med.coldChainRequired,
          coldChainVerified,
          constraintNote,
          destinationCurrentDays: dest.daysOfSupply,
          destinationNewDays,
          expirySavingsUnits,
          valueSavedUsd: Math.round(expirySavingsUnits * med.unitCostUsd),
          priorityScore,
          reason,
        });

        remainingSurplus.set(src.facilityId, avail - recommendedQty);
        needed -= recommendedQty;
      }
    }
  }

  redistributionMatches.sort((a, b) => b.priorityScore - a.priorityScore);

  // Intelligent Procurement Planning (after factoring feasible + active internal transfers)
  const procurementRecommendations: ProcurementRecommendation[] = [];

  for (const forecast of forecasts) {
    const med = medicines.find((m) => m.id === forecast.medicineId)!;
    const effectiveLeadTime = Math.max(1, med.supplierLeadTimeDays + simulation.leadTimeDeltaDays);

    const inboundFromMatches = redistributionMatches
      .filter((m) => m.toFacilityId === forecast.facilityId && m.medicineId === forecast.medicineId && m.coldChainVerified)
      .reduce((s, m) => s + m.recommendedQty, 0);

    const inboundActive = activeTransfers
      .filter(
        (t) =>
          t.toFacilityId === forecast.facilityId &&
          t.medicineId === forecast.medicineId &&
          (t.status === 'Approved' || t.status === 'In Transit'),
      )
      .reduce((s, t) => s + t.quantity, 0);

    const totalInbound = inboundFromMatches + inboundActive;
    const projectedUnits = forecast.totalUnits + totalInbound;
    const daysWithTransfers =
      forecast.avgDailyBurn > 0
        ? Math.round((projectedUnits / forecast.avgDailyBurn) * 10) / 10
        : 999;

    // Trigger procurement if post-transfer runway is below (lead time + 16d safety buffer)
    const reorderThresholdDays = effectiveLeadTime + 16;
    if (daysWithTransfers < reorderThresholdDays) {
      const targetDays = effectiveLeadTime + 30;
      const targetUnits = Math.ceil(forecast.avgDailyBurn * targetDays);
      const rawDeficit = Math.max(med.minOrderQty, targetUnits - projectedUnits);
      const recommendedOrderQty =
        Math.ceil(rawDeficit / med.minOrderQty) * med.minOrderQty;

      const daysUntilReorderDeadline = Math.max(
        0,
        Math.floor(daysWithTransfers - effectiveLeadTime),
      );
      const orderByDate = addDaysIso(todayIso, daysUntilReorderDeadline);
      const urgency: 'Immediate' | 'Scheduled' | 'Monitor' =
        daysUntilReorderDeadline <= 2
          ? 'Immediate'
          : daysUntilReorderDeadline <= 8
            ? 'Scheduled'
            : 'Monitor';

      const rationale =
        totalInbound > 0
          ? `Even after ${totalInbound} ${med.unit} internal transfer, runway (${daysWithTransfers}d) falls short of ${effectiveLeadTime}d supplier lead time + safety buffer.`
          : `No compatible internal surplus available; current runway (${forecast.daysOfSupply}d) requires vendor replenishment within ${daysUntilReorderDeadline}d.`;

      procurementRecommendations.push({
        recKey: `po-${forecast.facilityId}-${forecast.medicineId}`,
        medicineId: med.id,
        medicineCode: med.code,
        medicineName: med.name,
        facilityId: forecast.facilityId,
        facilityCode: forecast.facilityCode,
        facilityName: forecast.facilityShortName,
        currentUnits: forecast.totalUnits,
        pendingInboundTransferUnits: totalInbound,
        avgDailyBurn: forecast.avgDailyBurn,
        daysOfSupplyCurrent: forecast.daysOfSupply,
        daysOfSupplyWithTransfers: daysWithTransfers,
        supplierLeadTimeDays: effectiveLeadTime,
        recommendedOrderQty,
        estimatedCostUsd: Math.round(recommendedOrderQty * med.unitCostUsd),
        orderByDate,
        urgency,
        supplierName: med.supplierName,
        rationale,
      });
    }
  }

  procurementRecommendations.sort((a, b) => {
    const rank = { Immediate: 0, Scheduled: 1, Monitor: 2 };
    return rank[a.urgency] - rank[b.urgency] || a.daysOfSupplyWithTransfers - b.daysOfSupplyWithTransfers;
  });

  return {
    forecasts,
    redistributionMatches,
    procurementRecommendations,
  };
}
