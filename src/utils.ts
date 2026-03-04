import { MaintenanceRecord, MaintenanceTask, Vehicle, MaintenanceForecast } from "./types";

export function calculateForecasts(
  vehicle: Vehicle,
  tasks: MaintenanceTask[],
  records: MaintenanceRecord[]
): MaintenanceForecast[] {
  const now = new Date();
  
  return tasks.map(task => {
    // Find the last time this task was done
    const taskRecords = records
      .filter(r => r.taskId === task.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const lastRecord = taskRecords[0];
    
    let dueMileage: number;
    let dueDate: Date;
    
    if (lastRecord) {
      dueMileage = lastRecord.mileage + task.intervalKm;
      dueDate = new Date(lastRecord.date);
      dueDate.setMonth(dueDate.getMonth() + task.intervalMonths);
    } else {
      // If never done, assume it's due from 0km/purchase date (simplified)
      dueMileage = task.intervalKm;
      dueDate = new Date(vehicle.year, 0, 1);
      dueDate.setMonth(dueDate.getMonth() + task.intervalMonths);
    }
    
    const remainingKm = dueMileage - vehicle.currentMileage;
    const remainingDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    
    // Prediction based on annual mileage
    const dailyMileage = vehicle.annualMileage / 365;
    const daysUntilMileageDue = dailyMileage > 0 ? remainingKm / dailyMileage : Infinity;
    
    // The actual due date is the sooner of the two
    const predictedDueDate = new Date(now.getTime() + Math.min(daysUntilMileageDue, remainingDays) * 24 * 60 * 60 * 1000);

    return {
      taskId: task.id,
      title: task.title,
      dueMileage,
      dueDate: predictedDueDate.toISOString().split('T')[0],
      isOverdue: remainingKm < 0 || remainingDays < 0,
      remainingKm,
      remainingDays
    };
  }).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
}
