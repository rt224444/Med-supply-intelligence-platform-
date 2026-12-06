import type {
  ConsumptionRecord,
  Facility,
  InventoryBatch,
  Medicine,
} from '../types/supply';

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

export function createSeedData(baseDate = getTodayIso()): {
  facilities: Facility[];
  medicines: Medicine[];
  batches: InventoryBatch[];
  consumption: ConsumptionRecord[];
} {
  const facilities: Facility[] = [
    {
      id: 'fac-a',
      code: 'FAC-A',
      name: 'Facility A — Metro General Hospital',
      shortName: 'Metro General (Fac A)',
      type: 'Level-1 Trauma',
      city: 'Central District',
      coldChainCapable: true,
      storageCapacityUnits: 4500,
      lat: 37.7749,
      lng: -122.4194,
    },
    {
      id: 'fac-b',
      code: 'FAC-B',
      name: 'Facility B — Westside Clinical Center',
      shortName: 'Westside Clinical (Fac B)',
      type: 'Specialty Hub',
      city: 'West Corridor',
      coldChainCapable: true,
      storageCapacityUnits: 3800,
      lat: 37.7562,
      lng: -122.4821,
    },
    {
      id: 'fac-c',
      code: 'FAC-C',
      name: 'Facility C — Valley Regional Medical',
      shortName: 'Valley Regional (Fac C)',
      type: 'Regional Medical',
      city: 'East Valley',
      coldChainCapable: true,
      storageCapacityUnits: 5200,
      lat: 37.8044,
      lng: -122.2712,
    },
    {
      id: 'fac-d',
      code: 'FAC-D',
      name: 'Facility D — Harborview Community Clinic',
      shortName: 'Harborview Clinic (Fac D)',
      type: 'Outpatient Clinic',
      city: 'South Bay',
      coldChainCapable: false,
      storageCapacityUnits: 1400,
      lat: 37.6879,
      lng: -122.4702,
    },
    {
      id: 'fac-e',
      code: 'FAC-E',
      name: 'Facility E — Northgate Surgical Institute',
      shortName: 'Northgate Surgical (Fac E)',
      type: 'Surgical Center',
      city: 'North Heights',
      coldChainCapable: true,
      storageCapacityUnits: 2600,
      lat: 37.8715,
      lng: -122.273,
    },
  ];

  const medicines: Medicine[] = [
    {
      id: 'med-x',
      code: 'MED-X',
      name: 'Epinephrine 1mg/mL (Med-X)',
      genericName: 'Epinephrine Injection USP',
      category: 'Emergency Critical',
      unit: 'ampoules',
      coldChainRequired: false,
      unitCostUsd: 18.5,
      supplierLeadTimeDays: 9,
      minOrderQty: 50,
      criticality: 'Vital',
      supplierName: 'Vanguard Pharma Logistics',
    },
    {
      id: 'med-y',
      code: 'MED-Y',
      name: 'Ceftriaxone 1g IV (Med-Y)',
      genericName: 'Ceftriaxone Sodium Powder',
      category: 'Antibiotic',
      unit: 'vials',
      coldChainRequired: false,
      unitCostUsd: 12.0,
      supplierLeadTimeDays: 7,
      minOrderQty: 40,
      criticality: 'Vital',
      supplierName: 'MedCore Biologics',
    },
    {
      id: 'med-z',
      code: 'MED-Z',
      name: 'Insulin Glargine 100U/mL (Med-Z)',
      genericName: 'Insulin Glargine rDNA',
      category: 'Endocrine',
      unit: 'pens',
      coldChainRequired: true,
      unitCostUsd: 42.0,
      supplierLeadTimeDays: 10,
      minOrderQty: 30,
      criticality: 'Essential',
      supplierName: 'Nordic ColdChain Rx',
    },
    {
      id: 'med-nor',
      code: 'MED-NOR',
      name: 'Norepinephrine 4mg/4mL',
      genericName: 'Norepinephrine Bitartrate',
      category: 'Emergency Critical',
      unit: 'vials',
      coldChainRequired: false,
      unitCostUsd: 29.0,
      supplierLeadTimeDays: 11,
      minOrderQty: 40,
      criticality: 'Vital',
      supplierName: 'Vanguard Pharma Logistics',
    },
    {
      id: 'med-van',
      code: 'MED-VAN',
      name: 'Vancomycin 1g IV',
      genericName: 'Vancomycin Hydrochloride',
      category: 'Antibiotic',
      unit: 'vials',
      coldChainRequired: false,
      unitCostUsd: 16.25,
      supplierLeadTimeDays: 8,
      minOrderQty: 60,
      criticality: 'Vital',
      supplierName: 'MedCore Biologics',
    },
    {
      id: 'med-pro',
      code: 'MED-PRO',
      name: 'Propofol 10mg/mL Emulsion',
      genericName: 'Propofol Injectable',
      category: 'Anesthesia',
      unit: 'vials',
      coldChainRequired: true,
      unitCostUsd: 21.0,
      supplierLeadTimeDays: 6,
      minOrderQty: 50,
      criticality: 'Vital',
      supplierName: 'Aegis Surgical Supply',
    },
    {
      id: 'med-hep',
      code: 'MED-HEP',
      name: 'Heparin Sodium 5000U/mL',
      genericName: 'Heparin Injection',
      category: 'Anticoagulant',
      unit: 'vials',
      coldChainRequired: false,
      unitCostUsd: 14.75,
      supplierLeadTimeDays: 7,
      minOrderQty: 50,
      criticality: 'Essential',
      supplierName: 'Vanguard Pharma Logistics',
    },
    {
      id: 'med-sal',
      code: 'MED-SAL',
      name: 'Salbutamol Nebulizer 2.5mg',
      genericName: 'Albuterol Sulfate Solution',
      category: 'Respiratory',
      unit: 'ampoules',
      coldChainRequired: false,
      unitCostUsd: 4.5,
      supplierLeadTimeDays: 5,
      minOrderQty: 100,
      criticality: 'Essential',
      supplierName: 'PulmoCare Distributors',
    },
  ];

  const batches: InventoryBatch[] = [
    // MED-X (Epinephrine) — mirrors prompt's exact realistic example:
    // Fac A: 5 units (4 days left at 1.25/day), Fac B: 100 units (60 expiring in 18d), Fac C: 20 units
    {
      id: 'bat-x-a1',
      facilityId: 'fac-a',
      medicineId: 'med-x',
      lotNumber: 'EPX-8801',
      quantity: 5,
      expiryDate: addDaysIso(baseDate, 62),
      receivedDate: addDaysIso(baseDate, -45),
      status: 'Available',
    },
    {
      id: 'bat-x-b1',
      facilityId: 'fac-b',
      medicineId: 'med-x',
      lotNumber: 'EPX-7410',
      quantity: 62,
      expiryDate: addDaysIso(baseDate, 18),
      receivedDate: addDaysIso(baseDate, -120),
      status: 'Available',
    },
    {
      id: 'bat-x-b2',
      facilityId: 'fac-b',
      medicineId: 'med-x',
      lotNumber: 'EPX-8904',
      quantity: 38,
      expiryDate: addDaysIso(baseDate, 145),
      receivedDate: addDaysIso(baseDate, -14),
      status: 'Available',
    },
    {
      id: 'bat-x-c1',
      facilityId: 'fac-c',
      medicineId: 'med-x',
      lotNumber: 'EPX-8612',
      quantity: 20,
      expiryDate: addDaysIso(baseDate, 78),
      receivedDate: addDaysIso(baseDate, -30),
      status: 'Available',
    },
    {
      id: 'bat-x-d1',
      facilityId: 'fac-d',
      medicineId: 'med-x',
      lotNumber: 'EPX-8520',
      quantity: 9,
      expiryDate: addDaysIso(baseDate, 92),
      receivedDate: addDaysIso(baseDate, -25),
      status: 'Available',
    },
    {
      id: 'bat-x-e1',
      facilityId: 'fac-e',
      medicineId: 'med-x',
      lotNumber: 'EPX-8499',
      quantity: 14,
      expiryDate: addDaysIso(baseDate, 68),
      receivedDate: addDaysIso(baseDate, -32),
      status: 'Available',
    },

    // MED-Y (Ceftriaxone) — Fac A: 80 units, Fac B: 10 units, Fac C: 15 units
    {
      id: 'bat-y-a1',
      facilityId: 'fac-a',
      medicineId: 'med-y',
      lotNumber: 'CEF-3102',
      quantity: 45,
      expiryDate: addDaysIso(baseDate, 26),
      receivedDate: addDaysIso(baseDate, -95),
      status: 'Available',
    },
    {
      id: 'bat-y-a2',
      facilityId: 'fac-a',
      medicineId: 'med-y',
      lotNumber: 'CEF-4018',
      quantity: 35,
      expiryDate: addDaysIso(baseDate, 130),
      receivedDate: addDaysIso(baseDate, -18),
      status: 'Available',
    },
    {
      id: 'bat-y-b1',
      facilityId: 'fac-b',
      medicineId: 'med-y',
      lotNumber: 'CEF-3880',
      quantity: 10,
      expiryDate: addDaysIso(baseDate, 84),
      receivedDate: addDaysIso(baseDate, -22),
      status: 'Available',
    },
    {
      id: 'bat-y-c1',
      facilityId: 'fac-c',
      medicineId: 'med-y',
      lotNumber: 'CEF-3910',
      quantity: 15,
      expiryDate: addDaysIso(baseDate, 72),
      receivedDate: addDaysIso(baseDate, -28),
      status: 'Available',
    },
    {
      id: 'bat-y-d1',
      facilityId: 'fac-d',
      medicineId: 'med-y',
      lotNumber: 'CEF-3795',
      quantity: 22,
      expiryDate: addDaysIso(baseDate, 95),
      receivedDate: addDaysIso(baseDate, -20),
      status: 'Available',
    },
    {
      id: 'bat-y-e1',
      facilityId: 'fac-e',
      medicineId: 'med-y',
      lotNumber: 'CEF-3955',
      quantity: 26,
      expiryDate: addDaysIso(baseDate, 110),
      receivedDate: addDaysIso(baseDate, -12),
      status: 'Available',
    },

    // MED-Z (Insulin Glargine, Cold-Chain) — Fac A: 20, Fac B: 15, Fac C: 120
    {
      id: 'bat-z-a1',
      facilityId: 'fac-a',
      medicineId: 'med-z',
      lotNumber: 'INS-5011',
      quantity: 20,
      expiryDate: addDaysIso(baseDate, 55),
      receivedDate: addDaysIso(baseDate, -35),
      status: 'Available',
    },
    {
      id: 'bat-z-b1',
      facilityId: 'fac-b',
      medicineId: 'med-z',
      lotNumber: 'INS-5040',
      quantity: 15,
      expiryDate: addDaysIso(baseDate, 61),
      receivedDate: addDaysIso(baseDate, -29),
      status: 'Available',
    },
    {
      id: 'bat-z-c1',
      facilityId: 'fac-c',
      medicineId: 'med-z',
      lotNumber: 'INS-4420',
      quantity: 68,
      expiryDate: addDaysIso(baseDate, 22),
      receivedDate: addDaysIso(baseDate, -110),
      status: 'Available',
    },
    {
      id: 'bat-z-c2',
      facilityId: 'fac-c',
      medicineId: 'med-z',
      lotNumber: 'INS-5199',
      quantity: 52,
      expiryDate: addDaysIso(baseDate, 160),
      receivedDate: addDaysIso(baseDate, -10),
      status: 'Available',
    },
    {
      id: 'bat-z-d1',
      facilityId: 'fac-d',
      medicineId: 'med-z',
      lotNumber: 'INS-4980',
      quantity: 4,
      expiryDate: addDaysIso(baseDate, 34),
      receivedDate: addDaysIso(baseDate, -40),
      status: 'Available',
    },
    {
      id: 'bat-z-e1',
      facilityId: 'fac-e',
      medicineId: 'med-z',
      lotNumber: 'INS-5120',
      quantity: 28,
      expiryDate: addDaysIso(baseDate, 90),
      receivedDate: addDaysIso(baseDate, -15),
      status: 'Available',
    },

    // MED-NOR (Norepinephrine) — Network-wide tightening, Fac E critically low, requires Procurement!
    {
      id: 'bat-nor-a1',
      facilityId: 'fac-a',
      medicineId: 'med-nor',
      lotNumber: 'NOR-1102',
      quantity: 12,
      expiryDate: addDaysIso(baseDate, 70),
      receivedDate: addDaysIso(baseDate, -30),
      status: 'Available',
    },
    {
      id: 'bat-nor-b1',
      facilityId: 'fac-b',
      medicineId: 'med-nor',
      lotNumber: 'NOR-1124',
      quantity: 14,
      expiryDate: addDaysIso(baseDate, 64),
      receivedDate: addDaysIso(baseDate, -25),
      status: 'Available',
    },
    {
      id: 'bat-nor-c1',
      facilityId: 'fac-c',
      medicineId: 'med-nor',
      lotNumber: 'NOR-1140',
      quantity: 18,
      expiryDate: addDaysIso(baseDate, 80),
      receivedDate: addDaysIso(baseDate, -20),
      status: 'Available',
    },
    {
      id: 'bat-nor-e1',
      facilityId: 'fac-e',
      medicineId: 'med-nor',
      lotNumber: 'NOR-1089',
      quantity: 6,
      expiryDate: addDaysIso(baseDate, 52),
      receivedDate: addDaysIso(baseDate, -42),
      status: 'Available',
    },

    // MED-VAN (Vancomycin)
    {
      id: 'bat-van-a1',
      facilityId: 'fac-a',
      medicineId: 'med-van',
      lotNumber: 'VAN-6601',
      quantity: 42,
      expiryDate: addDaysIso(baseDate, 85),
      receivedDate: addDaysIso(baseDate, -24),
      status: 'Available',
    },
    {
      id: 'bat-van-b1',
      facilityId: 'fac-b',
      medicineId: 'med-van',
      lotNumber: 'VAN-6510',
      quantity: 95,
      expiryDate: addDaysIso(baseDate, 29),
      receivedDate: addDaysIso(baseDate, -88),
      status: 'Available',
    },
    {
      id: 'bat-van-c1',
      facilityId: 'fac-c',
      medicineId: 'med-van',
      lotNumber: 'VAN-6642',
      quantity: 56,
      expiryDate: addDaysIso(baseDate, 112),
      receivedDate: addDaysIso(baseDate, -19),
      status: 'Available',
    },
    {
      id: 'bat-van-e1',
      facilityId: 'fac-e',
      medicineId: 'med-van',
      lotNumber: 'VAN-6588',
      quantity: 11,
      expiryDate: addDaysIso(baseDate, 48),
      receivedDate: addDaysIso(baseDate, -36),
      status: 'Available',
    },

    // MED-PRO (Propofol, Cold-Chain)
    {
      id: 'bat-pro-a1',
      facilityId: 'fac-a',
      medicineId: 'med-pro',
      lotNumber: 'PRO-9104',
      quantity: 64,
      expiryDate: addDaysIso(baseDate, 75),
      receivedDate: addDaysIso(baseDate, -14),
      status: 'Available',
    },
    {
      id: 'bat-pro-c1',
      facilityId: 'fac-c',
      medicineId: 'med-pro',
      lotNumber: 'PRO-9012',
      quantity: 88,
      expiryDate: addDaysIso(baseDate, 19),
      receivedDate: addDaysIso(baseDate, -92),
      status: 'Available',
    },
    {
      id: 'bat-pro-e1',
      facilityId: 'fac-e',
      medicineId: 'med-pro',
      lotNumber: 'PRO-9188',
      quantity: 16,
      expiryDate: addDaysIso(baseDate, 62),
      receivedDate: addDaysIso(baseDate, -18),
      status: 'Available',
    },

    // MED-HEP (Heparin)
    {
      id: 'bat-hep-a1',
      facilityId: 'fac-a',
      medicineId: 'med-hep',
      lotNumber: 'HEP-2201',
      quantity: 74,
      expiryDate: addDaysIso(baseDate, 115),
      receivedDate: addDaysIso(baseDate, -20),
      status: 'Available',
    },
    {
      id: 'bat-hep-b1',
      facilityId: 'fac-b',
      medicineId: 'med-hep',
      lotNumber: 'HEP-2180',
      quantity: 58,
      expiryDate: addDaysIso(baseDate, 98),
      receivedDate: addDaysIso(baseDate, -30),
      status: 'Available',
    },
    {
      id: 'bat-hep-c1',
      facilityId: 'fac-c',
      medicineId: 'med-hep',
      lotNumber: 'HEP-2195',
      quantity: 62,
      expiryDate: addDaysIso(baseDate, 104),
      receivedDate: addDaysIso(baseDate, -22),
      status: 'Available',
    },
    {
      id: 'bat-hep-d1',
      facilityId: 'fac-d',
      medicineId: 'med-hep',
      lotNumber: 'HEP-2110',
      quantity: 16,
      expiryDate: addDaysIso(baseDate, 66),
      receivedDate: addDaysIso(baseDate, -41),
      status: 'Available',
    },

    // MED-SAL (Salbutamol)
    {
      id: 'bat-sal-a1',
      facilityId: 'fac-a',
      medicineId: 'med-sal',
      lotNumber: 'SAL-3302',
      quantity: 140,
      expiryDate: addDaysIso(baseDate, 140),
      receivedDate: addDaysIso(baseDate, -15),
      status: 'Available',
    },
    {
      id: 'bat-sal-b1',
      facilityId: 'fac-b',
      medicineId: 'med-sal',
      lotNumber: 'SAL-3280',
      quantity: 110,
      expiryDate: addDaysIso(baseDate, 128),
      receivedDate: addDaysIso(baseDate, -25),
      status: 'Available',
    },
    {
      id: 'bat-sal-d1',
      facilityId: 'fac-d',
      medicineId: 'med-sal',
      lotNumber: 'SAL-3190',
      quantity: 18,
      expiryDate: addDaysIso(baseDate, 54),
      receivedDate: addDaysIso(baseDate, -48),
      status: 'Available',
    },
    {
      id: 'bat-sal-d2',
      facilityId: 'fac-e',
      medicineId: 'med-sal',
      lotNumber: 'SAL-3318',
      quantity: 92,
      expiryDate: addDaysIso(baseDate, 132),
      receivedDate: addDaysIso(baseDate, -18),
      status: 'Available',
    },
  ];

  const consumption: ConsumptionRecord[] = [
    // MED-X
    { facilityId: 'fac-a', medicineId: 'med-x', dailyHistory14d: [1, 1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 2, 1] }, // avg ~1.25/d -> 5 units = 4.0 days!
    { facilityId: 'fac-b', medicineId: 'med-x', dailyHistory14d: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 1] }, // avg ~0.79/d -> 62 exp in 18d -> ~48 expiring unused!
    { facilityId: 'fac-c', medicineId: 'med-x', dailyHistory14d: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1] }, // avg ~0.88/d -> ~22.7 days
    { facilityId: 'fac-d', medicineId: 'med-x', dailyHistory14d: [0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 1] }, // avg ~0.43/d -> ~21 days
    { facilityId: 'fac-e', medicineId: 'med-x', dailyHistory14d: [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1] }, // avg ~0.71/d -> ~19.7 days

    // MED-Y
    { facilityId: 'fac-a', medicineId: 'med-y', dailyHistory14d: [2, 1, 2, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 1] }, // avg ~1.36/d -> 80 units = 58.8 days
    { facilityId: 'fac-b', medicineId: 'med-y', dailyHistory14d: [2, 2, 1, 2, 2, 2, 2, 2, 2, 3, 2, 2, 2, 2] }, // avg ~2.04/d -> 10 units = 4.9 days!
    { facilityId: 'fac-c', medicineId: 'med-y', dailyHistory14d: [2, 3, 2, 2, 3, 2, 2, 2, 3, 3, 2, 3, 2, 3] }, // avg ~2.45/d -> 15 units = 6.1 days!
    { facilityId: 'fac-d', medicineId: 'med-y', dailyHistory14d: [1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    { facilityId: 'fac-e', medicineId: 'med-y', dailyHistory14d: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1] },

    // MED-Z
    { facilityId: 'fac-a', medicineId: 'med-z', dailyHistory14d: [2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 2, 1, 2, 2] }, // avg ~1.8/d -> 20 units = 11.1 days
    { facilityId: 'fac-b', medicineId: 'med-z', dailyHistory14d: [1, 2, 2, 1, 2, 1, 2, 2, 1, 2, 2, 1, 2, 2] }, // avg ~1.65/d -> 15 units = 9.1 days
    { facilityId: 'fac-c', medicineId: 'med-z', dailyHistory14d: [1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1] }, // avg ~1.19/d -> 120 units = 100.8 days (68 exp in 22d!)
    { facilityId: 'fac-d', medicineId: 'med-z', dailyHistory14d: [1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0] }, // avg ~0.57/d -> 4 units = 7.0 days (cold-chain issue!)
    { facilityId: 'fac-e', medicineId: 'med-z', dailyHistory14d: [1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1] },

    // MED-NOR
    { facilityId: 'fac-a', medicineId: 'med-nor', dailyHistory14d: [1, 2, 1, 2, 1, 2, 2, 2, 1, 2, 2, 2, 2, 2] }, // ~1.78/d -> 6.7 days
    { facilityId: 'fac-b', medicineId: 'med-nor', dailyHistory14d: [1, 1, 1, 2, 1, 1, 1, 1, 2, 1, 1, 1, 2, 1] }, // ~1.24/d -> 11.3 days
    { facilityId: 'fac-c', medicineId: 'med-nor', dailyHistory14d: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] }, // 1.0/d -> 18 days
    { facilityId: 'fac-e', medicineId: 'med-nor', dailyHistory14d: [1, 2, 1, 1, 2, 1, 2, 2, 2, 1, 2, 2, 2, 2] }, // ~1.69/d -> 6 units = 3.5 days!

    // MED-VAN
    { facilityId: 'fac-a', medicineId: 'med-van', dailyHistory14d: [2, 2, 3, 2, 2, 2, 2, 2, 3, 2, 2, 3, 2, 2] },
    { facilityId: 'fac-b', medicineId: 'med-van', dailyHistory14d: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1] }, // 95 units, ~1.24/d, exp 29d -> ~59 expiring unused!
    { facilityId: 'fac-c', medicineId: 'med-van', dailyHistory14d: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
    { facilityId: 'fac-e', medicineId: 'med-van', dailyHistory14d: [2, 2, 2, 2, 2, 3, 2, 2, 3, 2, 3, 2, 3, 3] }, // ~2.43/d -> 11 units = 4.5 days!

    // MED-PRO
    { facilityId: 'fac-a', medicineId: 'med-pro', dailyHistory14d: [3, 3, 2, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 3] },
    { facilityId: 'fac-c', medicineId: 'med-pro', dailyHistory14d: [2, 1, 2, 1, 2, 2, 1, 2, 1, 2, 1, 2, 1, 2] }, // 88 units exp in 19d -> ~58 expiring!
    { facilityId: 'fac-e', medicineId: 'med-pro', dailyHistory14d: [3, 4, 3, 3, 4, 3, 3, 4, 4, 3, 4, 4, 4, 4] }, // ~3.67/d -> 16 units = 4.4 days!

    // MED-HEP
    { facilityId: 'fac-a', medicineId: 'med-hep', dailyHistory14d: [2, 2, 2, 3, 2, 2, 2, 2, 3, 2, 2, 2, 2, 2] },
    { facilityId: 'fac-b', medicineId: 'med-hep', dailyHistory14d: [2, 1, 2, 2, 1, 2, 2, 2, 1, 2, 2, 2, 1, 2] },
    { facilityId: 'fac-c', medicineId: 'med-hep', dailyHistory14d: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
    { facilityId: 'fac-d', medicineId: 'med-hep', dailyHistory14d: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },

    // MED-SAL
    { facilityId: 'fac-a', medicineId: 'med-sal', dailyHistory14d: [3, 4, 3, 4, 3, 3, 4, 4, 3, 4, 4, 3, 4, 4] },
    { facilityId: 'fac-b', medicineId: 'med-sal', dailyHistory14d: [3, 3, 3, 2, 3, 3, 3, 3, 3, 2, 3, 3, 3, 3] },
    { facilityId: 'fac-d', medicineId: 'med-sal', dailyHistory14d: [3, 3, 3, 4, 3, 3, 3, 4, 3, 4, 4, 3, 4, 4] }, // ~3.55/d -> 18 units = 5.1 days!
    { facilityId: 'fac-e', medicineId: 'med-sal', dailyHistory14d: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2] },
  ];

  return { facilities, medicines, batches, consumption };
}
