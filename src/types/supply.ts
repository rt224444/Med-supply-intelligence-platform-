export type FacilityType =
  | 'Level-1 Trauma'
  | 'Specialty Hub'
  | 'Regional Medical'
  | 'Outpatient Clinic'
  | 'Surgical Center';

export interface Facility {
  id: string;
  code: string;
  name: string;
  shortName: string;
  type: FacilityType;
  city: string;
  coldChainCapable: boolean;
  storageCapacityUnits: number;
  lat: number;
  lng: number;
}

export type MedicineCategory =
  | 'Emergency Critical'
  | 'Antibiotic'
  | 'Endocrine'
  | 'Anesthesia'
  | 'Anticoagulant'
  | 'Respiratory'
  | 'Supportive Care';

export type MedicineCriticality = 'Essential' | 'Vital' | 'Standard';

export interface Medicine {
  id: string;
  code: string;
  name: string;
  genericName: string;
  category: MedicineCategory;
  unit: string;
  coldChainRequired: boolean;
  unitCostUsd: number;
  supplierLeadTimeDays: number;
  minOrderQty: number;
  criticality: MedicineCriticality;
  supplierName: string;
}

export type BatchStatus = 'Available' | 'Quarantined' | 'Depleted';

export interface InventoryBatch {
  id: string;
  facilityId: string;
  medicineId: string;
  lotNumber: string;
  quantity: number;
  expiryDate: string; // YYYY-MM-DD
  receivedDate: string; // YYYY-MM-DD
  status: BatchStatus;
}

export interface ConsumptionRecord {
  facilityId: string;
  medicineId: string;
  dailyHistory14d: number[];
}

export type TransferStatus =
  | 'Proposed'
  | 'Approved'
  | 'In Transit'
  | 'Completed'
  | 'Dismissed';

export interface TransferProposal {
  id: string;
  medicineId: string;
  fromFacilityId: string;
  toFacilityId: string;
  batchId: string;
  lotNumber: string;
  quantity: number;
  estimatedTransitHours: number;
  distanceKm: number;
  coldChainVerified: boolean;
  reason: string;
  expirySavingsUnits: number;
  stockoutDaysAdded: number;
  status: TransferStatus;
  createdAt: string;
  updatedAt: string;
  authorizedBy?: string;
}

export type PurchaseOrderStatus = 'Recommended' | 'Approved' | 'Ordered';

export interface PurchaseOrder {
  id: string;
  medicineId: string;
  facilityId: string;
  quantity: number;
  estimatedCostUsd: number;
  supplierName: string;
  leadTimeDays: number;
  rationale: string;
  urgency: 'Immediate' | 'Scheduled' | 'Monitor';
  status: PurchaseOrderStatus;
  createdAt: string;
}

export interface DemandSimulation {
  facilityId: string; // 'ALL' or specific facility id
  medicineId: string; // 'ALL' or specific medicine id
  surgeMultiplier: number; // e.g., 1.0 baseline, 1.5 = +50% surge
  leadTimeDeltaDays: number; // e.g., 0 baseline, +5 = supplier delay
}

export type StockoutRiskLevel = 'Critical' | 'Warning' | 'Adequate' | 'Surplus';

export interface FacilityMedicineForecast {
  facilityId: string;
  facilityCode: string;
  facilityName: string;
  facilityShortName: string;
  medicineId: string;
  medicineCode: string;
  medicineName: string;
  category: MedicineCategory;
  unit: string;
  totalUnits: number;
  avgDailyBurn: number;
  baselineBurn: number;
  trendPct: number;
  daysOfSupply: number;
  predictedStockoutDate: string;
  riskLevel: StockoutRiskLevel;
  nearestExpiryDate: string | null;
  nearestExpiryDays: number | null;
  expiringBeforeConsumedUnits: number;
  atRiskValueUsd: number;
  surplusTransferableUnits: number;
  dailyHistory14d: number[];
  batches: InventoryBatch[];
}

export interface RedistributionMatch {
  matchKey: string;
  medicineId: string;
  medicineCode: string;
  medicineName: string;
  unit: string;
  fromFacilityId: string;
  fromFacilityCode: string;
  fromFacilityName: string;
  toFacilityId: string;
  toFacilityCode: string;
  toFacilityName: string;
  batchId: string;
  lotNumber: string;
  batchExpiryDate: string;
  daysToExpiry: number;
  recommendedQty: number;
  distanceKm: number;
  estimatedTransitHours: number;
  coldChainRequired: boolean;
  coldChainVerified: boolean;
  constraintNote: string;
  destinationCurrentDays: number;
  destinationNewDays: number;
  expirySavingsUnits: number;
  valueSavedUsd: number;
  priorityScore: number;
  reason: string;
}

export interface ProcurementRecommendation {
  recKey: string;
  medicineId: string;
  medicineCode: string;
  medicineName: string;
  facilityId: string;
  facilityCode: string;
  facilityName: string;
  currentUnits: number;
  pendingInboundTransferUnits: number;
  avgDailyBurn: number;
  daysOfSupplyCurrent: number;
  daysOfSupplyWithTransfers: number;
  supplierLeadTimeDays: number;
  recommendedOrderQty: number;
  estimatedCostUsd: number;
  orderByDate: string;
  urgency: 'Immediate' | 'Scheduled' | 'Monitor';
  supplierName: string;
  rationale: string;
}

export interface AiShortageInsight {
  medicineName: string;
  facilityName: string;
  severity: 'Critical' | 'Elevated' | 'Preventative';
  rootCause: string;
  clinicalImpact: string;
  recommendedAction: string;
  expectedOutcome: string;
}

export interface AiDecisionBrief {
  generatedAt: string;
  executiveSummary: string;
  networkRiskPosture: string;
  shortageInsights: AiShortageInsight[];
  expiryMitigationSummary: string;
  procurementDirective: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
