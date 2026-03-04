import React, { useState, useEffect, useMemo } from 'react';
import { 
  Car, 
  Plus, 
  Wrench, 
  Calendar, 
  History, 
  Printer, 
  Trash2, 
  ChevronRight, 
  AlertCircle,
  CheckCircle2,
  Clock,
  LayoutDashboard,
  Settings,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Vehicle, MaintenanceTask, MaintenanceRecord, MaintenanceForecast } from './types';
import { getMaintenanceSchedule } from './services/geminiService';
import { calculateForecasts } from './utils';

export default function App() {
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => {
    const saved = localStorage.getItem('autolog_vehicles');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [records, setRecords] = useState<MaintenanceRecord[]>(() => {
    const saved = localStorage.getItem('autolog_records');
    return saved ? JSON.parse(saved) : [];
  });

  const [tasks, setTasks] = useState<Record<string, MaintenanceTask[]>>(() => {
    const saved = localStorage.getItem('autolog_tasks');
    return saved ? JSON.parse(saved) : {};
  });

  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [isAddingVehicle, setIsAddingVehicle] = useState(false);
  const [isEditingVehicle, setIsEditingVehicle] = useState(false);
  const [isAddingRecord, setIsAddingRecord] = useState(false);
  const [isLoadingSchedule, setIsLoadingSchedule] = useState(false);

  // Persistence
  useEffect(() => {
    localStorage.setItem('autolog_vehicles', JSON.stringify(vehicles));
    localStorage.setItem('autolog_records', JSON.stringify(records));
    localStorage.setItem('autolog_tasks', JSON.stringify(tasks));
  }, [vehicles, records, tasks]);

  const selectedVehicle = useMemo(() => 
    vehicles.find(v => v.id === selectedVehicleId), 
    [vehicles, selectedVehicleId]
  );

  const allForecasts = useMemo(() => {
    return vehicles.flatMap(v => {
      const vehicleTasks = tasks[v.id] || [];
      const vehicleRecords = records.filter(r => r.vehicleId === v.id);
      return calculateForecasts(v, vehicleTasks, vehicleRecords).map(f => ({
        ...f,
        vehicleName: `${v.make} ${v.model}`,
        vehicleId: v.id
      }));
    }).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }, [vehicles, tasks, records]);

  const vehicleForecasts = useMemo(() => {
    return allForecasts.filter(f => f.vehicleId === selectedVehicleId);
  }, [allForecasts, selectedVehicleId]);

  const vehicleRecordsByYear = useMemo(() => {
    if (!selectedVehicleId) return {};
    const vehicleRecords = records
      .filter(r => r.vehicleId === selectedVehicleId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const groups: Record<string, MaintenanceRecord[]> = {};
    vehicleRecords.forEach(r => {
      const year = new Date(r.date).getFullYear().toString();
      if (!groups[year]) groups[year] = [];
      groups[year].push(r);
    });
    return groups;
  }, [records, selectedVehicleId]);

  const handleAddVehicle = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const make = formData.get('make') as string;
    const model = formData.get('model') as string;
    const year = parseInt(formData.get('year') as string);
    const mileage = parseInt(formData.get('mileage') as string);
    const annual = parseInt(formData.get('annual') as string);
    const lastFrontTireDate = formData.get('lastFrontTireDate') as string;
    const lastFrontTireMileage = formData.get('lastFrontTireMileage') ? parseInt(formData.get('lastFrontTireMileage') as string) : undefined;
    const lastRearTireDate = formData.get('lastRearTireDate') as string;
    const lastRearTireMileage = formData.get('lastRearTireMileage') ? parseInt(formData.get('lastRearTireMileage') as string) : undefined;
    const lastBatteryDate = formData.get('lastBatteryDate') as string;
    const lastInspectionDate = formData.get('lastInspectionDate') as string;
    const nextInspectionDate = formData.get('nextInspectionDate') as string;
    const inspectionFaults = formData.get('inspectionFaults') as string;

    const newVehicle: Vehicle = {
      id: crypto.randomUUID(),
      make,
      model,
      year,
      currentMileage: mileage,
      annualMileage: annual,
      lastUpdated: new Date().toISOString(),
      lastFrontTireChangeDate: lastFrontTireDate || undefined,
      lastFrontTireChangeMileage: lastFrontTireMileage,
      lastRearTireChangeDate: lastRearTireDate || undefined,
      lastRearTireChangeMileage: lastRearTireMileage,
      lastBatteryChangeDate: lastBatteryDate || undefined,
      lastInspectionDate: lastInspectionDate || undefined,
      nextInspectionDate: nextInspectionDate || undefined,
      inspectionFaults: inspectionFaults || undefined
    };

    setIsLoadingSchedule(true);
    const schedule = await getMaintenanceSchedule(make, model, year);
    const fullSchedule = [
      ...schedule,
      { id: 'other', title: 'Autre entretien', description: 'Interventions diverses', intervalKm: 0, intervalMonths: 0 }
    ];
    
    setVehicles([...vehicles, newVehicle]);
    setTasks({ ...tasks, [newVehicle.id]: fullSchedule });
    setIsLoadingSchedule(false);
    setIsAddingVehicle(false);
    setSelectedVehicleId(newVehicle.id);
  };

  const handleEditVehicle = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedVehicleId) return;

    const formData = new FormData(e.currentTarget);
    const make = formData.get('make') as string;
    const model = formData.get('model') as string;
    const year = parseInt(formData.get('year') as string);
    const mileage = parseInt(formData.get('mileage') as string);
    const annual = parseInt(formData.get('annual') as string);
    const lastFrontTireDate = formData.get('lastFrontTireDate') as string;
    const lastFrontTireMileage = formData.get('lastFrontTireMileage') ? parseInt(formData.get('lastFrontTireMileage') as string) : undefined;
    const lastRearTireDate = formData.get('lastRearTireDate') as string;
    const lastRearTireMileage = formData.get('lastRearTireMileage') ? parseInt(formData.get('lastRearTireMileage') as string) : undefined;
    const lastBatteryDate = formData.get('lastBatteryDate') as string;
    const lastInspectionDate = formData.get('lastInspectionDate') as string;
    const nextInspectionDate = formData.get('nextInspectionDate') as string;
    const inspectionFaults = formData.get('inspectionFaults') as string;

    setVehicles(vehicles.map(v => 
      v.id === selectedVehicleId ? { 
        ...v, 
        make, 
        model, 
        year, 
        currentMileage: mileage, 
        annualMileage: annual,
        lastFrontTireChangeDate: lastFrontTireDate || undefined,
        lastFrontTireChangeMileage: lastFrontTireMileage,
        lastRearTireChangeDate: lastRearTireDate || undefined,
        lastRearTireChangeMileage: lastRearTireMileage,
        lastBatteryChangeDate: lastBatteryDate || undefined,
        lastInspectionDate: lastInspectionDate || undefined,
        nextInspectionDate: nextInspectionDate || undefined,
        inspectionFaults: inspectionFaults || undefined,
        lastUpdated: new Date().toISOString()
      } : v
    ));
    
    setIsEditingVehicle(false);
  };

  const handleAddRecord = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedVehicleId) return;
    
    const formData = new FormData(e.currentTarget);
    const selectedTaskIds = formData.getAll('taskIds') as string[];
    const date = formData.get('date') as string;
    const mileage = parseInt(formData.get('mileage') as string);
    const notes = formData.get('notes') as string;
    const customTitle = formData.get('customTitle') as string;

    if (selectedTaskIds.length === 0) {
      alert('Veuillez sélectionner au moins une intervention.');
      return;
    }

    const newRecords: MaintenanceRecord[] = selectedTaskIds.map(taskId => ({
      id: crypto.randomUUID(),
      vehicleId: selectedVehicleId,
      taskId,
      date,
      mileage,
      notes,
      customTitle: taskId === 'other' ? customTitle : undefined
    }));

    setRecords([...records, ...newRecords]);
    
    // Update vehicle mileage if the record is more recent
    const selectedTasks = tasks[selectedVehicleId]?.filter(t => selectedTaskIds.includes(t.id)) || [];
    const isTireTask = selectedTasks.some(t => t.title.toLowerCase().includes('pneu'));
    const isBatteryTask = selectedTasks.some(t => t.title.toLowerCase().includes('batterie'));
    
    setVehicles(vehicles.map(v => {
      if (v.id === selectedVehicleId) {
        return { 
          ...v, 
          currentMileage: Math.max(v.currentMileage, mileage), 
          lastUpdated: new Date().toISOString(),
          ...(isTireTask ? { 
            lastFrontTireChangeDate: date, 
            lastFrontTireChangeMileage: mileage,
            lastRearTireChangeDate: date,
            lastRearTireChangeMileage: mileage 
          } : {}),
          ...(isBatteryTask ? { lastBatteryChangeDate: date } : {})
        };
      }
      return v;
    }));
    
    setIsAddingRecord(false);
  };

  const deleteVehicle = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce véhicule ?')) {
      setVehicles(vehicles.filter(v => v.id !== id));
      setRecords(records.filter(r => r.vehicleId !== id));
      const newTasks = { ...tasks };
      delete newTasks[id];
      setTasks(newTasks);
      setSelectedVehicleId(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-zinc-200 px-6 py-4 flex items-center justify-between no-print sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-zinc-900 p-2 rounded-lg">
            <Car className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-xl tracking-tight">AutoLog</h1>
            <p className="text-xs text-zinc-500 font-medium uppercase tracking-wider">Suivi d'Entretien</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {selectedVehicleId && (
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimer
            </button>
          )}
          <button 
            onClick={() => setIsAddingVehicle(true)}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Ajouter un véhicule
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-8">
        {!selectedVehicleId ? (
          <div className="space-y-12">
            <div className="flex flex-col gap-2">
              <h2 className="text-3xl font-bold text-zinc-900">Tableau de Bord</h2>
              <p className="text-zinc-500">Vue d'ensemble de l'état de votre parc automobile.</p>
            </div>

            {/* Priority Alerts */}
            {allForecasts.some(f => f.isOverdue || f.remainingDays < 30) && (
              <section className="space-y-4">
                <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Échéances Prioritaires
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {allForecasts
                    .filter(f => f.isOverdue || f.remainingDays < 60)
                    .slice(0, 4)
                    .map(f => (
                    <div 
                      key={`${f.vehicleId}-${f.taskId}`}
                      onClick={() => setSelectedVehicleId(f.vehicleId)}
                      className={`cursor-pointer group bg-white border rounded-2xl p-4 flex items-center justify-between hover:shadow-lg transition-all ${f.isOverdue ? 'border-red-200 bg-red-50/50' : 'border-amber-100 bg-amber-50/30'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${f.isOverdue ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                          <Wrench className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">{f.vehicleName}</div>
                          <h4 className="font-bold text-sm text-zinc-900">{f.title}</h4>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-[10px] font-bold uppercase ${f.isOverdue ? 'text-red-600' : 'text-amber-600'}`}>
                          {f.isOverdue ? 'RETARD' : 'BIENTÔT'}
                        </div>
                        <div className="text-xs font-mono font-bold text-zinc-500">
                          {new Date(f.dueDate).toLocaleDateString('fr-FR')}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest">Mes Véhicules</h3>
              {vehicles.length === 0 ? (
              <div className="bg-white border-2 border-dashed border-zinc-200 rounded-3xl p-12 flex flex-col items-center justify-center text-center space-y-4">
                <div className="bg-zinc-100 p-4 rounded-full">
                  <Car className="w-12 h-12 text-zinc-400" />
                </div>
                <div className="max-w-xs">
                  <h3 className="text-lg font-semibold">Aucun véhicule enregistré</h3>
                  <p className="text-zinc-500 text-sm mt-1">Commencez par ajouter votre premier véhicule pour générer son carnet d'entretien.</p>
                </div>
                <button 
                  onClick={() => setIsAddingVehicle(true)}
                  className="mt-4 px-6 py-2.5 bg-zinc-900 text-white font-medium rounded-xl hover:bg-zinc-800 transition-all"
                >
                  Ajouter maintenant
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {vehicles.map(v => (
                  <motion.div 
                    layoutId={v.id}
                    key={v.id}
                    onClick={() => setSelectedVehicleId(v.id)}
                    className="group bg-white border border-zinc-200 rounded-3xl p-6 cursor-pointer hover:border-zinc-900 hover:shadow-xl hover:shadow-zinc-200/50 transition-all"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="bg-zinc-50 p-3 rounded-2xl group-hover:bg-zinc-900 group-hover:text-white transition-colors">
                        <Car className="w-6 h-6" />
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{v.year}</span>
                        {allForecasts.some(f => f.vehicleId === v.id && f.isOverdue) && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full uppercase">Urgent</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">{v.make}</h3>
                      <p className="text-zinc-500 font-medium">{v.model}</p>
                    </div>
                    <div className="mt-8 pt-6 border-t border-zinc-100 flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Kilométrage</span>
                        <span className="text-lg font-mono font-semibold">{v.currentMileage.toLocaleString()} km</span>
                      </div>
                      <ChevronRight className="w-5 h-5 text-zinc-300 group-hover:text-zinc-900 transition-colors" />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            </section>
          </div>
        ) : (
          <div className="space-y-8">
            <button 
              onClick={() => setSelectedVehicleId(null)}
              className="flex items-center gap-2 text-zinc-500 hover:text-zinc-900 transition-colors no-print"
            >
              <ArrowLeft className="w-4 h-4" />
              Retour au tableau de bord
            </button>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-4xl font-bold tracking-tight">{selectedVehicle.make} {selectedVehicle.model}</h2>
                  <span className="px-3 py-1 bg-zinc-100 text-zinc-600 rounded-full text-sm font-bold">{selectedVehicle.year}</span>
                </div>
                <p className="text-zinc-500 font-medium">
                  Kilométrage actuel : <span className="text-zinc-900 font-mono">{selectedVehicle.currentMileage.toLocaleString()} km</span>
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {selectedVehicle.lastFrontTireChangeDate && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-lg text-xs font-medium text-zinc-600">
                      <div className="w-2 h-2 rounded-full bg-zinc-400" />
                      Pneus Avant : {new Date(selectedVehicle.lastFrontTireChangeDate).toLocaleDateString('fr-FR')} ({selectedVehicle.lastFrontTireChangeMileage?.toLocaleString()} km)
                    </div>
                  )}
                  {selectedVehicle.lastRearTireChangeDate && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-lg text-xs font-medium text-zinc-600">
                      <div className="w-2 h-2 rounded-full bg-zinc-400" />
                      Pneus Arrière : {new Date(selectedVehicle.lastRearTireChangeDate).toLocaleDateString('fr-FR')} ({selectedVehicle.lastRearTireChangeMileage?.toLocaleString()} km)
                    </div>
                  )}
                  {selectedVehicle.lastBatteryChangeDate && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-lg text-xs font-medium text-zinc-600">
                      <div className="w-2 h-2 rounded-full bg-zinc-400" />
                      Dernière batterie : {new Date(selectedVehicle.lastBatteryChangeDate).toLocaleDateString('fr-FR')}
                    </div>
                  )}
                  {(selectedVehicle.lastInspectionDate || selectedVehicle.nextInspectionDate) && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-zinc-100 rounded-lg text-xs font-medium text-zinc-600">
                      <div className="w-2 h-2 rounded-full bg-zinc-400" />
                      Contrôle Technique : {selectedVehicle.nextInspectionDate ? `Prochain le ${new Date(selectedVehicle.nextInspectionDate).toLocaleDateString('fr-FR')}` : `Dernier le ${new Date(selectedVehicle.lastInspectionDate!).toLocaleDateString('fr-FR')}`}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex gap-3 no-print">
                <button 
                  onClick={() => setIsEditingVehicle(true)}
                  className="p-2.5 text-zinc-500 hover:bg-zinc-100 rounded-xl transition-all"
                  title="Modifier le véhicule"
                >
                  <Settings className="w-5 h-5" />
                </button>
                <button 
                  onClick={() => setIsAddingRecord(true)}
                  className="flex items-center gap-2 px-5 py-2.5 bg-zinc-900 text-white font-medium rounded-xl hover:bg-zinc-800 transition-all"
                >
                  <Wrench className="w-4 h-4" />
                  Enregistrer un entretien
                </button>
                <button 
                  onClick={() => deleteVehicle(selectedVehicle.id)}
                  className="p-2.5 text-red-500 hover:bg-red-50 rounded-xl transition-all"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Forecasts */}
              <div className="lg:col-span-2 space-y-8">
                {selectedVehicle.inspectionFaults && (
                  <section className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
                    <h3 className="text-amber-800 font-bold flex items-center gap-2 mb-3">
                      <AlertCircle className="w-5 h-5" />
                      Défauts du dernier Contrôle Technique
                    </h3>
                    <p className="text-amber-700 text-sm whitespace-pre-wrap">{selectedVehicle.inspectionFaults}</p>
                  </section>
                )}

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <Clock className="w-5 h-5 text-zinc-400" />
                      Prochains Entretiens
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                  {vehicleForecasts.map(f => (
                    <div 
                      key={f.taskId}
                      className={`bg-white border rounded-2xl p-5 flex items-center justify-between transition-all ${f.isOverdue ? 'border-red-200 bg-red-50/30' : 'border-zinc-200'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl ${f.isOverdue ? 'bg-red-100 text-red-600' : 'bg-zinc-100 text-zinc-600'}`}>
                          {f.isOverdue ? <AlertCircle className="w-5 h-5" /> : <Calendar className="w-5 h-5" />}
                        </div>
                        <div>
                          <h4 className="font-bold text-zinc-900">{f.title}</h4>
                          <p className="text-sm text-zinc-500">
                            Prévu pour le <span className="font-semibold text-zinc-700">{new Date(f.dueDate).toLocaleDateString('fr-FR')}</span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-sm font-bold uppercase tracking-wider ${f.isOverdue ? 'text-red-600' : 'text-zinc-400'}`}>
                          {f.isOverdue ? 'En retard' : 'Dans'}
                        </div>
                        <div className={`text-xl font-mono font-bold ${f.isOverdue ? 'text-red-700' : 'text-zinc-900'}`}>
                          {Math.abs(f.remainingKm).toLocaleString()} km
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* History */}
              <div className="space-y-6">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-zinc-400" />
                  Historique
                </h3>
                <div className="space-y-8">
                  {Object.keys(vehicleRecordsByYear).length === 0 ? (
                    <div className="bg-white border border-zinc-200 rounded-3xl p-8 text-center">
                      <p className="text-sm text-zinc-400">Aucun historique disponible.</p>
                    </div>
                  ) : (
                    Object.keys(vehicleRecordsByYear)
                      .sort((a, b) => parseInt(b) - parseInt(a))
                      .map(year => (
                        <div key={year} className="space-y-4">
                          <div className="flex items-center gap-4">
                            <div className="h-px flex-1 bg-zinc-200" />
                            <span className="text-sm font-bold text-zinc-400 px-4 py-1 bg-zinc-100 rounded-full">{year}</span>
                            <div className="h-px flex-1 bg-zinc-200" />
                          </div>
                          <div className="bg-white border border-zinc-200 rounded-3xl overflow-hidden divide-y divide-zinc-100">
                            {vehicleRecordsByYear[year].map(r => {
                              const task = tasks[selectedVehicleId!]?.find(t => t.id === r.taskId) || (r.taskId === 'other' ? { title: 'Autre entretien' } : null);
                              return (
                                <div key={r.id} className="p-5 hover:bg-zinc-50 transition-colors group">
                                  <div className="flex justify-between items-start mb-2">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-xl bg-zinc-100 flex items-center justify-center text-zinc-600 group-hover:bg-zinc-900 group-hover:text-white transition-all">
                                        <Wrench className="w-5 h-5" />
                                      </div>
                                      <div>
                                        <h4 className="font-bold text-zinc-900">{r.customTitle || task?.title || 'Entretien'}</h4>
                                        <p className="text-xs text-zinc-500 font-mono">{r.mileage.toLocaleString()} km</p>
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-sm font-bold text-zinc-900">{new Date(r.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</div>
                                      {r.cost && <div className="text-xs font-bold text-zinc-400">{r.cost} €</div>}
                                    </div>
                                  </div>
                                  {r.notes && (
                                    <div className="mt-3 pl-13 text-sm text-zinc-600 italic border-l-2 border-zinc-100 ml-5">
                                      "{r.notes}"
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Vehicle Modal */}
      <AnimatePresence>
        {isAddingVehicle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold">Nouveau Véhicule</h3>
                  <button onClick={() => setIsAddingVehicle(false)} className="text-zinc-400 hover:text-zinc-900">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleAddVehicle} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Section Générale */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Général</h4>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Marque</label>
                        <input required name="make" placeholder="ex: Peugeot" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Modèle</label>
                        <input required name="model" placeholder="ex: 3008" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Année</label>
                          <input required name="year" type="number" defaultValue={new Date().getFullYear()} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Kilométrage</label>
                          <input required name="mileage" type="number" placeholder="0" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Kilométrage Annuel</label>
                        <input required name="annual" type="number" defaultValue={15000} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                    </div>

                    {/* Section Pneus */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Pneus</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pneus AV (Date)</label>
                          <input name="lastFrontTireDate" type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">km pneus AV</label>
                          <input name="lastFrontTireMileage" type="number" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pneus AR (Date)</label>
                          <input name="lastRearTireDate" type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">km pneus AR</label>
                          <input name="lastRearTireMileage" type="number" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                    </div>

                    {/* Section Batterie & CT */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Batterie & CT</h4>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Batterie (Date)</label>
                        <input name="lastBatteryDate" type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Dernier CT</label>
                          <input name="lastInspectionDate" type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Prochain CT</label>
                          <input name="nextInspectionDate" type="date" className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Défauts CT</label>
                        <textarea name="inspectionFaults" rows={2} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" placeholder="Défauts relevés..."></textarea>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-100">
                    <button 
                      disabled={isLoadingSchedule}
                      type="submit" 
                      className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 disabled:bg-zinc-400 transition-all flex items-center justify-center gap-2"
                    >
                      {isLoadingSchedule ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          Génération du carnet...
                        </>
                      ) : 'Enregistrer le véhicule'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Vehicle Modal */}
      <AnimatePresence>
        {isEditingVehicle && selectedVehicle && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-4xl shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold">Modifier le Véhicule</h3>
                  <button onClick={() => setIsEditingVehicle(false)} className="text-zinc-400 hover:text-zinc-900">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleEditVehicle} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Section Générale */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Général</h4>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Marque</label>
                        <input required name="make" defaultValue={selectedVehicle.make} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Modèle</label>
                        <input required name="model" defaultValue={selectedVehicle.model} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Année</label>
                          <input required name="year" type="number" defaultValue={selectedVehicle.year} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Kilométrage</label>
                          <input required name="mileage" type="number" defaultValue={selectedVehicle.currentMileage} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Kilométrage Annuel</label>
                        <input required name="annual" type="number" defaultValue={selectedVehicle.annualMileage} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                    </div>

                    {/* Section Pneus */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Pneus</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pneus AV (Date)</label>
                          <input name="lastFrontTireDate" type="date" defaultValue={selectedVehicle.lastFrontTireChangeDate} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">km pneus AV</label>
                          <input name="lastFrontTireMileage" type="number" defaultValue={selectedVehicle.lastFrontTireChangeMileage} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Pneus AR (Date)</label>
                          <input name="lastRearTireDate" type="date" defaultValue={selectedVehicle.lastRearTireChangeDate} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">km pneus AR</label>
                          <input name="lastRearTireMileage" type="number" defaultValue={selectedVehicle.lastRearTireChangeMileage} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                    </div>

                    {/* Section Batterie & CT */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-bold text-zinc-900 uppercase tracking-widest border-b border-zinc-100 pb-2">Batterie & CT</h4>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Batterie (Date)</label>
                        <input name="lastBatteryDate" type="date" defaultValue={selectedVehicle.lastBatteryChangeDate} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Dernier CT</label>
                          <input name="lastInspectionDate" type="date" defaultValue={selectedVehicle.lastInspectionDate} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Prochain CT</label>
                          <input name="nextInspectionDate" type="date" defaultValue={selectedVehicle.nextInspectionDate} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Défauts CT</label>
                        <textarea name="inspectionFaults" rows={2} defaultValue={selectedVehicle.inspectionFaults} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" placeholder="Défauts relevés..."></textarea>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-100">
                    <button type="submit" className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all">
                      Enregistrer les modifications
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Record Modal */}
      <AnimatePresence>
        {isAddingRecord && selectedVehicleId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-bold">Enregistrer un Entretien</h3>
                  <button onClick={() => setIsAddingRecord(false)} className="text-zinc-400 hover:text-zinc-900">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleAddRecord} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Interventions réalisées</label>
                    <div className="max-h-48 overflow-y-auto border border-zinc-200 rounded-xl p-3 space-y-2 bg-zinc-50">
                      {[
                        ...(tasks[selectedVehicleId!] || []),
                        ...(!(tasks[selectedVehicleId!] || []).some(t => t.id === 'other') ? [{ id: 'other', title: 'Autre entretien', description: 'Interventions diverses', intervalKm: 0, intervalMonths: 0 }] : [])
                      ].map(t => (
                        <label key={t.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg cursor-pointer transition-colors group">
                          <input 
                            type="checkbox" 
                            name="taskIds" 
                            value={t.id} 
                            className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
                          />
                          <div className="flex-1">
                            <span className="text-sm font-medium text-zinc-700 group-hover:text-zinc-900">{t.title}</span>
                            {t.id === 'other' && (
                              <input 
                                name="customTitle" 
                                type="text" 
                                placeholder="Précisez l'intervention..." 
                                className="mt-2 w-full px-3 py-1.5 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all"
                                onClick={(e) => e.stopPropagation()}
                              />
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Date</label>
                      <input required name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Kilométrage</label>
                      <input required name="mileage" type="number" defaultValue={selectedVehicle?.currentMileage} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Notes (optionnel)</label>
                    <textarea name="notes" rows={3} className="w-full px-4 py-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-900 transition-all" placeholder="Détails sur l'intervention..."></textarea>
                  </div>
                  <button type="submit" className="w-full mt-6 py-4 bg-zinc-900 text-white font-bold rounded-2xl hover:bg-zinc-800 transition-all">
                    Valider l'intervention
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Print View (Hidden on screen) */}
      {selectedVehicle && (
        <div className="print-only p-12 space-y-12">
          <div className="flex justify-between items-start border-b-2 border-zinc-900 pb-8">
            <div>
              <h1 className="text-4xl font-bold">{selectedVehicle.make} {selectedVehicle.model}</h1>
              <p className="text-xl text-zinc-500">Carnet d'Entretien Numérique</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-2xl">{selectedVehicle.year}</p>
              <p className="font-mono">{selectedVehicle.currentMileage.toLocaleString()} km</p>
              {selectedVehicle.lastFrontTireChangeDate && (
                <p className="text-xs text-zinc-500 mt-1">
                  Pneus AV : {new Date(selectedVehicle.lastFrontTireChangeDate).toLocaleDateString('fr-FR')} ({selectedVehicle.lastFrontTireChangeMileage?.toLocaleString()} km)
                </p>
              )}
              {selectedVehicle.lastRearTireChangeDate && (
                <p className="text-xs text-zinc-500 mt-1">
                  Pneus AR : {new Date(selectedVehicle.lastRearTireChangeDate).toLocaleDateString('fr-FR')} ({selectedVehicle.lastRearTireChangeMileage?.toLocaleString()} km)
                </p>
              )}
              {selectedVehicle.lastBatteryChangeDate && (
                <p className="text-xs text-zinc-500 mt-1">
                  Batterie : {new Date(selectedVehicle.lastBatteryChangeDate).toLocaleDateString('fr-FR')}
                </p>
              )}
              {selectedVehicle.nextInspectionDate && (
                <p className="text-xs text-zinc-500 mt-1 font-bold">
                  Prochain Contrôle Technique : {new Date(selectedVehicle.nextInspectionDate).toLocaleDateString('fr-FR')}
                </p>
              )}
            </div>
          </div>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold border-b border-zinc-200 pb-2">Prévisions d'Entretien</h2>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-sm uppercase tracking-wider text-zinc-500">
                  <th className="py-3">Tâche</th>
                  <th className="py-3">Échéance (Date)</th>
                  <th className="py-3">Échéance (Km)</th>
                  <th className="py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {vehicleForecasts.map(f => (
                  <tr key={f.taskId}>
                    <td className="py-4 font-bold">{f.title}</td>
                    <td className="py-4">{new Date(f.dueDate).toLocaleDateString('fr-FR')}</td>
                    <td className="py-4 font-mono">{f.dueMileage.toLocaleString()} km</td>
                    <td className="py-4">
                      <span className={f.isOverdue ? 'text-red-600 font-bold' : 'text-zinc-500'}>
                        {f.isOverdue ? 'À FAIRE' : 'Prévu'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold border-b border-zinc-200 pb-2">Historique des Interventions</h2>
            <div className="space-y-10">
              {Object.keys(vehicleRecordsByYear)
                .sort((a, b) => parseInt(b) - parseInt(a))
                .map(year => (
                  <div key={year} className="space-y-4">
                    <h3 className="text-lg font-bold text-zinc-400 border-l-4 border-zinc-200 pl-3">{year}</h3>
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-zinc-200 text-sm uppercase tracking-wider text-zinc-500">
                          <th className="py-3 w-32">Date</th>
                          <th className="py-3 w-32">Kilométrage</th>
                          <th className="py-3">Intervention</th>
                          <th className="py-3">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {vehicleRecordsByYear[year].map(r => {
                          const task = tasks[selectedVehicleId!]?.find(t => t.id === r.taskId) || (r.taskId === 'other' ? { title: 'Autre entretien' } : null);
                          return (
                            <tr key={r.id}>
                              <td className="py-4">{new Date(r.date).toLocaleDateString('fr-FR')}</td>
                              <td className="py-4 font-mono">{r.mileage.toLocaleString()} km</td>
                              <td className="py-4 font-bold">{r.customTitle || task?.title || 'Entretien'}</td>
                              <td className="py-4 text-sm text-zinc-600 italic">{r.notes || '-'}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}
            </div>
          </section>

          <footer className="pt-12 text-center text-zinc-400 text-xs">
            Généré par AutoLog le {new Date().toLocaleDateString('fr-FR')}
          </footer>
        </div>
      )}
    </div>
  );
}
