export type MaintenanceTask = {
  id: string;
  title: string;
  description: string;
  intervalKm: number;
  intervalMonths: number;
};

export type MaintenanceRecord = {
  id: string;
  vehicleId: string;
  taskId: string;
  date: string;
  mileage: number;
  cost?: number;
  notes?: string;
  customTitle?: string;
};

export type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  currentMileage: number;
  annualMileage: number;
  lastUpdated: string;
  lastFrontTireChangeDate?: string;
  lastFrontTireChangeMileage?: number;
  lastRearTireChangeDate?: string;
  lastRearTireChangeMileage?: number;
  lastBatteryChangeDate?: string;
  lastInspectionDate?: string;
  nextInspectionDate?: string;
  inspectionFaults?: string;
};

export type MaintenanceForecast = {
  taskId: string;
  title: string;
  dueDate: string;
  dueMileage: number;
  isOverdue: boolean;
  remainingKm: number;
  remainingDays: number;
};
