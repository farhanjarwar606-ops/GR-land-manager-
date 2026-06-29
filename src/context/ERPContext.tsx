import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { generateId } from '@/lib/utils'

export interface Farmer {
  id: string
  name: string
  phone: string
  village: string
  landAcres: number
  cropType: string
  bankAccount?: string
  ifscCode?: string
  createdAt: string
  isActive: boolean
}

export interface Season {
  id: string
  name: string
  type: 'rabi' | 'kharif' | 'zaid'
  startDate: string
  endDate: string
  year: string
  cropName: string
  description?: string
  farmerId: string
  status: 'planned' | 'active' | 'harvested' | 'closed'
  expectedYield?: number
  actualYield?: number
  yieldUnit?: string
  createdAt: string
}

export interface LedgerEntry {
  id: string
  farmerId: string
  seasonId?: string
  date: string
  type: 'expense' | 'income' | 'advance'
  category: string
  description: string
  amount: number
  cropName?: string
  quantity?: number
  unit?: string
  reference?: string
  createdAt: string
}

export interface ERPContextType {
  farmers: Farmer[]
  seasons: Season[]
  ledgerEntries: LedgerEntry[]
  addFarmer: (farmer: Omit<Farmer, 'id' | 'createdAt'>) => Farmer
  updateFarmer: (id: string, farmer: Partial<Farmer>) => void
  deleteFarmer: (id: string) => void
  addSeason: (season: Omit<Season, 'id' | 'createdAt'>) => Season
  updateSeason: (id: string, season: Partial<Season>) => void
  deleteSeason: (id: string) => void
  getFarmerSeasons: (farmerId: string) => Season[]
  getSeasonBalance: (seasonId: string) => SeasonBalance
  addLedgerEntry: (entry: Omit<LedgerEntry, 'id' | 'createdAt'>) => LedgerEntry
  updateLedgerEntry: (id: string, entry: Partial<LedgerEntry>) => void
  deleteLedgerEntry: (id: string) => void
  getFarmerEntries: (farmerId: string) => LedgerEntry[]
  getFarmerBalance: (farmerId: string) => FarmerBalance
}

export interface FarmerBalance {
  totalExpenses: number
  totalIncome: number
  totalAdvances: number
  netBalance: number
  profitLoss: number
}

export interface SeasonBalance {
  totalExpenses: number
  totalIncome: number
  totalAdvances: number
  netBalance: number
  entryCount: number
}

const ERPContext = createContext<ERPContextType | null>(null)

const SAMPLE_FARMERS: Farmer[] = [
  { id: 'f1', name: 'Ahmad Khan', phone: '03001234567', village: 'Faisalabad', landAcres: 12.5, cropType: 'Wheat', createdAt: '2024-04-01', isActive: true },
  { id: 'f2', name: 'Muhammad Aslam', phone: '03011234567', village: 'Lahore', landAcres: 8, cropType: 'Rice', createdAt: '2024-04-02', isActive: true },
  { id: 'f3', name: 'Ghulam Hussain', phone: '03021234567', village: 'Multan', landAcres: 20, cropType: 'Cotton', createdAt: '2024-04-03', isActive: true },
]

const SAMPLE_SEASONS: Season[] = [
  { id: 's1', name: 'Rabi 2023-24', type: 'rabi', startDate: '2023-10-01', endDate: '2024-04-30', year: '2023-24', cropName: 'Wheat', farmerId: 'f1', status: 'harvested', expectedYield: 50, actualYield: 52, yieldUnit: 'quintal', createdAt: '2023-10-01' },
  { id: 's2', name: 'Kharif 2024', type: 'kharif', startDate: '2024-05-01', endDate: '2024-10-31', year: '2024', cropName: 'Rice', farmerId: 'f2', status: 'active', expectedYield: 40, yieldUnit: 'quintal', createdAt: '2024-05-01' },
  { id: 's3', name: 'Kharif 2024', type: 'kharif', startDate: '2024-05-01', endDate: '2024-10-31', year: '2024', cropName: 'Cotton', farmerId: 'f3', status: 'active', expectedYield: 25, yieldUnit: 'quintal', createdAt: '2024-05-01' },
  { id: 's4', name: 'Rabi 2024-25', type: 'rabi', startDate: '2024-10-01', endDate: '2025-04-30', year: '2024-25', cropName: 'Wheat', farmerId: 'f1', status: 'planned', expectedYield: 55, yieldUnit: 'quintal', createdAt: '2024-10-01' },
]

const SAMPLE_ENTRIES: LedgerEntry[] = [
  { id: 'e1', farmerId: 'f1', seasonId: 's1', date: '2024-04-05', type: 'expense', category: 'seed', description: 'Wheat seeds purchase', amount: 12000, createdAt: '2024-04-05' },
  { id: 'e2', farmerId: 'f1', seasonId: 's1', date: '2024-04-10', type: 'advance', category: 'advance', description: 'Cash advance to farmer', amount: 25000, createdAt: '2024-04-10' },
  { id: 'e3', farmerId: 'f1', seasonId: 's1', date: '2024-04-15', type: 'expense', category: 'fertilizer', description: 'Urea & DAP fertilizer', amount: 18500, createdAt: '2024-04-15' },
  { id: 'e4', farmerId: 'f1', seasonId: 's1', date: '2024-05-01', type: 'expense', category: 'labor', description: 'Sowing labor charges', amount: 9000, createdAt: '2024-05-01' },
  { id: 'e5', farmerId: 'f1', seasonId: 's1', date: '2024-05-10', type: 'expense', category: 'pesticide', description: 'Pesticide spray', amount: 4500, createdAt: '2024-05-10' },
  { id: 'e6', farmerId: 'f1', seasonId: 's1', date: '2024-05-20', type: 'expense', category: 'diesel', description: 'Diesel for pump', amount: 3200, createdAt: '2024-05-20' },
  { id: 'e7', farmerId: 'f1', seasonId: 's1', date: '2024-09-15', type: 'expense', category: 'machinery', description: 'Combine harvester charges', amount: 22000, createdAt: '2024-09-15' },
  { id: 'e8', farmerId: 'f1', seasonId: 's1', date: '2024-09-20', type: 'expense', category: 'transport', description: 'Transport to mandi', amount: 5500, createdAt: '2024-09-20' },
  { id: 'e9', farmerId: 'f1', seasonId: 's1', date: '2024-09-25', type: 'income', category: 'crop_sale', description: 'Wheat sale at market', amount: 185000, cropName: 'Wheat', quantity: 50, unit: 'quintal', createdAt: '2024-09-25' },

  { id: 'e10', farmerId: 'f2', seasonId: 's2', date: '2024-06-01', type: 'expense', category: 'seed', description: 'Paddy seeds', amount: 8000, createdAt: '2024-06-01' },
  { id: 'e11', farmerId: 'f2', seasonId: 's2', date: '2024-06-05', type: 'advance', category: 'advance', description: 'Cash advance', amount: 15000, createdAt: '2024-06-05' },
  { id: 'e12', farmerId: 'f2', seasonId: 's2', date: '2024-06-15', type: 'expense', category: 'fertilizer', description: 'Fertilizer for rice', amount: 12000, createdAt: '2024-06-15' },
  { id: 'e13', farmerId: 'f2', seasonId: 's2', date: '2024-07-10', type: 'expense', category: 'labor', description: 'Transplanting labor', amount: 14000, createdAt: '2024-07-10' },
  { id: 'e14', farmerId: 'f2', seasonId: 's2', date: '2024-11-05', type: 'income', category: 'crop_sale', description: 'Rice sale', amount: 120000, cropName: 'Rice', quantity: 40, unit: 'quintal', createdAt: '2024-11-05' },

  { id: 'e15', farmerId: 'f3', seasonId: 's3', date: '2024-05-01', type: 'expense', category: 'seed', description: 'Cotton seeds (Bt)', amount: 25000, createdAt: '2024-05-01' },
  { id: 'e16', farmerId: 'f3', seasonId: 's3', date: '2024-05-10', type: 'advance', category: 'advance', description: 'Advance payment', amount: 40000, createdAt: '2024-05-10' },
  { id: 'e17', farmerId: 'f3', seasonId: 's3', date: '2024-06-01', type: 'expense', category: 'pesticide', description: 'Bollworm spray', amount: 18000, createdAt: '2024-06-01' },
  { id: 'e18', farmerId: 'f3', seasonId: 's3', date: '2024-08-15', type: 'income', category: 'crop_sale', description: 'Cotton first picking', amount: 95000, cropName: 'Cotton', quantity: 20, unit: 'quintal', createdAt: '2024-08-15' },
]

export function ERPProvider({ children }: { children: React.ReactNode }) {
  const [farmers, setFarmers] = useState<Farmer[]>(() => {
    const stored = localStorage.getItem('erp_farmers')
    return stored ? JSON.parse(stored) : SAMPLE_FARMERS
  })

  const [seasons, setSeasons] = useState<Season[]>(() => {
    const stored = localStorage.getItem('erp_seasons')
    return stored ? JSON.parse(stored) : SAMPLE_SEASONS
  })

  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>(() => {
    const stored = localStorage.getItem('erp_ledger')
    return stored ? JSON.parse(stored) : SAMPLE_ENTRIES
  })

  useEffect(() => { localStorage.setItem('erp_farmers', JSON.stringify(farmers)) }, [farmers])
  useEffect(() => { localStorage.setItem('erp_seasons', JSON.stringify(seasons)) }, [seasons])
  useEffect(() => { localStorage.setItem('erp_ledger', JSON.stringify(ledgerEntries)) }, [ledgerEntries])

  const addFarmer = useCallback((data: Omit<Farmer, 'id' | 'createdAt'>): Farmer => {
    const farmer: Farmer = { ...data, id: generateId(), createdAt: new Date().toISOString().split('T')[0] }
    setFarmers(prev => [...prev, farmer])
    return farmer
  }, [])

  const updateFarmer = useCallback((id: string, data: Partial<Farmer>) => {
    setFarmers(prev => prev.map(f => f.id === id ? { ...f, ...data } : f))
  }, [])

  const deleteFarmer = useCallback((id: string) => {
    setFarmers(prev => prev.filter(f => f.id !== id))
    setSeasons(prev => prev.filter(s => s.farmerId !== id))
    setLedgerEntries(prev => prev.filter(e => e.farmerId !== id))
  }, [])

  const addSeason = useCallback((data: Omit<Season, 'id' | 'createdAt'>): Season => {
    const season: Season = { ...data, id: generateId(), createdAt: new Date().toISOString() }
    setSeasons(prev => [...prev, season])
    return season
  }, [])

  const updateSeason = useCallback((id: string, data: Partial<Season>) => {
    setSeasons(prev => prev.map(s => s.id === id ? { ...s, ...data } : s))
  }, [])

  const deleteSeason = useCallback((id: string) => {
    setSeasons(prev => prev.filter(s => s.id !== id))
    setLedgerEntries(prev => prev.map(e => e.seasonId === id ? { ...e, seasonId: undefined } : e))
  }, [])

  const getFarmerSeasons = useCallback((farmerId: string) => {
    return seasons.filter(s => s.farmerId === farmerId).sort((a, b) => b.startDate.localeCompare(a.startDate))
  }, [seasons])

  const getSeasonBalance = useCallback((seasonId: string): SeasonBalance => {
    const entries = ledgerEntries.filter(e => e.seasonId === seasonId)
    const totalExpenses = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
    const totalIncome = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
    const totalAdvances = entries.filter(e => e.type === 'advance').reduce((s, e) => s + e.amount, 0)
    return { totalExpenses, totalIncome, totalAdvances, netBalance: totalIncome - totalExpenses - totalAdvances, entryCount: entries.length }
  }, [ledgerEntries])

  const addLedgerEntry = useCallback((data: Omit<LedgerEntry, 'id' | 'createdAt'>): LedgerEntry => {
    const entry: LedgerEntry = { ...data, id: generateId(), createdAt: new Date().toISOString() }
    setLedgerEntries(prev => [...prev, entry].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()))
    return entry
  }, [])

  const updateLedgerEntry = useCallback((id: string, data: Partial<LedgerEntry>) => {
    setLedgerEntries(prev => prev.map(e => e.id === id ? { ...e, ...data } : e))
  }, [])

  const deleteLedgerEntry = useCallback((id: string) => {
    setLedgerEntries(prev => prev.filter(e => e.id !== id))
  }, [])

  const getFarmerEntries = useCallback((farmerId: string) => {
    return ledgerEntries
      .filter(e => e.farmerId === farmerId)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [ledgerEntries])

  const getFarmerBalance = useCallback((farmerId: string): FarmerBalance => {
    const entries = ledgerEntries.filter(e => e.farmerId === farmerId)
    const totalExpenses = entries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
    const totalIncome = entries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
    const totalAdvances = entries.filter(e => e.type === 'advance').reduce((s, e) => s + e.amount, 0)
    const netBalance = totalIncome - totalExpenses - totalAdvances
    return { totalExpenses, totalIncome, totalAdvances, netBalance, profitLoss: netBalance }
  }, [ledgerEntries])

  return (
    <ERPContext.Provider value={{
      farmers, seasons, ledgerEntries,
      addFarmer, updateFarmer, deleteFarmer,
      addSeason, updateSeason, deleteSeason,
      getFarmerSeasons, getSeasonBalance,
      addLedgerEntry, updateLedgerEntry, deleteLedgerEntry,
      getFarmerEntries, getFarmerBalance,
    }}>
      {children}
    </ERPContext.Provider>
  )
}

export function useERP() {
  const ctx = useContext(ERPContext)
  if (!ctx) throw new Error('useERP must be used within ERPProvider')
  return ctx
}
