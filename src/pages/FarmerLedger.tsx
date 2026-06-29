import { useState, useMemo, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useERP, LedgerEntry } from '@/context/ERPContext'
import { formatCurrency, formatDate, EXPENSE_CATEGORIES, CROP_TYPES, SEASON_TYPES } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Plus, Search, Printer, FileDown, ArrowLeft,
  TrendingDown, TrendingUp, Wallet, BarChart3,
  Edit2, Trash2, User, ChevronRight, BookOpen, CalendarRange, Sprout
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const today = new Date().toISOString().split('T')[0]

const SEASON_STATUS_COLOR: Record<string, string> = {
  planned: 'bg-slate-100 text-slate-600',
  active: 'bg-green-100 text-green-700',
  harvested: 'bg-blue-100 text-blue-700',
  closed: 'bg-amber-100 text-amber-700',
}

interface EntryForm {
  farmerId: string
  seasonId: string
  date: string
  type: 'expense' | 'income' | 'advance'
  category: string
  description: string
  amount: string
  cropName: string
  quantity: string
  unit: string
  reference: string
}

const emptyForm: EntryForm = {
  farmerId: '', seasonId: '', date: today, type: 'expense', category: 'seed',
  description: '', amount: '', cropName: 'Wheat', quantity: '', unit: 'quintal', reference: ''
}

/* ─── Ledger List (all farmers) ─────────────────────────────── */
function LedgerList() {
  const { farmers, ledgerEntries, getFarmerBalance } = useERP()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const filtered = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.village.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6">
      <PageHeader title="Farmer Ledger" subtitle="Individual ledger accounts for all farmers" />

      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input placeholder="Search farmer..." value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        <div className="text-sm text-slate-500 flex items-center">{filtered.length} farmers</div>
      </div>

      <div className="space-y-3">
        {filtered.map(farmer => {
          const balance = getFarmerBalance(farmer.id)
          const entryCount = ledgerEntries.filter(e => e.farmerId === farmer.id).length
          return (
            <div key={farmer.id} onClick={() => navigate(`/ledger/${farmer.id}`)}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-green-300 transition-all cursor-pointer group">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 bg-green-100 rounded-xl flex items-center justify-center">
                    <User size={20} className="text-green-700" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-slate-800">{farmer.name}</h3>
                      <Badge variant={farmer.isActive ? 'success' : 'default'}>{farmer.isActive ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="text-sm text-slate-500">{farmer.village} · {farmer.cropType} · {farmer.landAcres} acres · {entryCount} transactions</p>
                  </div>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-center hidden sm:block">
                    <p className="text-xs text-slate-400">Income</p>
                    <p className="font-semibold text-green-600">{formatCurrency(balance.totalIncome)}</p>
                  </div>
                  <div className="text-center hidden sm:block">
                    <p className="text-xs text-slate-400">Expenses + Advances</p>
                    <p className="font-semibold text-red-500">{formatCurrency(balance.totalExpenses + balance.totalAdvances)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Balance</p>
                    <p className={`text-lg font-bold ${balance.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(balance.netBalance)}
                    </p>
                    <Badge variant={balance.netBalance >= 0 ? 'success' : 'danger'} className="text-[10px]">
                      {balance.netBalance >= 0 ? 'Profit' : 'Loss'}
                    </Badge>
                  </div>
                  <ChevronRight size={18} className="text-slate-400 group-hover:text-green-600 transition-colors" />
                </div>
              </div>
            </div>
          )
        })}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <BookOpen size={40} className="mx-auto mb-3 opacity-40" />
            <p>No farmers found</p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Farmer Ledger Detail ───────────────────────────────────── */
function FarmerLedgerDetail() {
  const { farmerId } = useParams<{ farmerId: string }>()
  const navigate = useNavigate()
  const {
    farmers, seasons, addLedgerEntry, updateLedgerEntry, deleteLedgerEntry,
    getFarmerEntries, getFarmerBalance, getFarmerSeasons, getSeasonBalance
  } = useERP()

  const farmer = farmers.find(f => f.id === farmerId)
  const entries = getFarmerEntries(farmerId!)
  const balance = getFarmerBalance(farmerId!)
  const farmerSeasons = getFarmerSeasons(farmerId!)

  // Filters
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterYear, setFilterYear] = useState('')
  const [filterMonth, setFilterMonth] = useState('')
  const [filterSeason, setFilterSeason] = useState('')
  const [activeTab, setActiveTab] = useState<'ledger' | 'statement' | 'yearwise' | 'monthwise' | 'seasonwise'>('ledger')

  // Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<EntryForm>({ ...emptyForm, farmerId: farmerId! })
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const years = [...new Set(entries.map(e => e.date.substring(0, 4)))].sort()
  const months = filterYear
    ? [...new Set(entries.filter(e => e.date.startsWith(filterYear)).map(e => e.date.substring(0, 7)))].sort()
    : []

  const filtered = entries.filter(e => {
    const matchSearch = !search || e.description.toLowerCase().includes(search.toLowerCase())
    const matchType = !filterType || e.type === filterType
    const matchYear = !filterYear || e.date.startsWith(filterYear)
    const matchMonth = !filterMonth || e.date.startsWith(filterMonth)
    const matchSeason = !filterSeason || e.seasonId === filterSeason
    return matchSearch && matchType && matchYear && matchMonth && matchSeason
  })

  const withBalance = useMemo(() => {
    let running = 0
    return filtered.map(e => {
      if (e.type === 'income') running += e.amount
      else running -= e.amount
      return { ...e, runningBalance: running }
    })
  }, [filtered])

  const yearSummary = useMemo(() => {
    const map: Record<string, { year: string; income: number; expenses: number; advances: number }> = {}
    entries.forEach(e => {
      const y = e.date.substring(0, 4)
      if (!map[y]) map[y] = { year: y, income: 0, expenses: 0, advances: 0 }
      if (e.type === 'income') map[y].income += e.amount
      else if (e.type === 'expense') map[y].expenses += e.amount
      else map[y].advances += e.amount
    })
    return Object.values(map).sort((a, b) => a.year.localeCompare(b.year))
  }, [entries])

  const monthSummary = useMemo(() => {
    const map: Record<string, { month: string; income: number; expenses: number; advances: number }> = {}
    entries.filter(e => !filterYear || e.date.startsWith(filterYear)).forEach(e => {
      const m = e.date.substring(0, 7)
      if (!map[m]) map[m] = { month: m, income: 0, expenses: 0, advances: 0 }
      if (e.type === 'income') map[m].income += e.amount
      else if (e.type === 'expense') map[m].expenses += e.amount
      else map[m].advances += e.amount
    })
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month))
  }, [entries, filterYear])

  const categorySummary = useMemo(() => {
    const src = filterSeason ? entries.filter(e => e.seasonId === filterSeason) : entries
    const map: Record<string, number> = {}
    src.filter(e => e.type === 'expense').forEach(e => {
      const cat = EXPENSE_CATEGORIES.find(c => c.value === e.category)?.label || e.category
      map[cat] = (map[cat] || 0) + e.amount
    })
    return Object.entries(map).map(([cat, amount]) => ({ cat, amount })).sort((a, b) => b.amount - a.amount)
  }, [entries, filterSeason])

  // Season-wise summary
  const seasonSummary = useMemo(() => {
    return farmerSeasons.map(season => {
      const b = getSeasonBalance(season.id)
      const seasonType = SEASON_TYPES.find(t => t.value === season.type)
      return { season, balance: b, seasonType }
    })
  }, [farmerSeasons, getSeasonBalance])

  function openAdd() {
    setEditId(null)
    setForm({ ...emptyForm, farmerId: farmerId!, seasonId: filterSeason || '' })
    setModalOpen(true)
  }

  function openEdit(e: LedgerEntry) {
    setEditId(e.id)
    setForm({
      farmerId: e.farmerId, seasonId: e.seasonId || '',
      date: e.date, type: e.type, category: e.category,
      description: e.description, amount: String(e.amount),
      cropName: e.cropName || 'Wheat', quantity: String(e.quantity || ''),
      unit: e.unit || 'quintal', reference: e.reference || ''
    })
    setModalOpen(true)
  }

  function handleSubmit() {
    if (!form.description || !form.amount) return
    const data: Omit<LedgerEntry, 'id' | 'createdAt'> = {
      farmerId: farmerId!, seasonId: form.seasonId || undefined,
      date: form.date, type: form.type,
      category: form.type === 'income' ? 'crop_sale' : form.type === 'advance' ? 'advance' : form.category,
      description: form.description, amount: parseFloat(form.amount),
      cropName: form.type === 'income' ? form.cropName : undefined,
      quantity: form.type === 'income' && form.quantity ? parseFloat(form.quantity) : undefined,
      unit: form.type === 'income' ? form.unit : undefined,
      reference: form.reference || undefined
    }
    if (editId) updateLedgerEntry(editId, data)
    else addLedgerEntry(data)
    setModalOpen(false)
  }

  if (!farmer) return (
    <div className="p-6 text-center text-slate-400">
      <p>Farmer not found.</p>
      <Button variant="outline" onClick={() => navigate('/ledger')} className="mt-4">Back to Ledger</Button>
    </div>
  )

  const typeOptions = [
    { value: '', label: 'All Types' },
    { value: 'expense', label: 'Expenses' },
    { value: 'income', label: 'Income' },
    { value: 'advance', label: 'Advances' },
  ]

  const seasonOptions = [
    { value: '', label: 'All Seasons' },
    ...farmerSeasons.map(s => ({ value: s.id, label: `${s.name} (${s.cropName})` }))
  ]

  const monthNames: Record<string, string> = {
    '01': 'January', '02': 'February', '03': 'March', '04': 'April',
    '05': 'May', '06': 'June', '07': 'July', '08': 'August',
    '09': 'September', '10': 'October', '11': 'November', '12': 'December'
  }

  // For P&L in statement — use season filter if active, else all
  const stmtEntries = filterSeason ? entries.filter(e => e.seasonId === filterSeason) : entries
  const stmtIncome = stmtEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
  const stmtExpenses = stmtEntries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
  const stmtAdvances = stmtEntries.filter(e => e.type === 'advance').reduce((s, e) => s + e.amount, 0)
  const stmtNet = stmtIncome - stmtExpenses - stmtAdvances

  const SEASON_BORDER: Record<string, string> = {
    rabi: 'border-l-blue-500',
    kharif: 'border-l-green-500',
    zaid: 'border-l-amber-500',
  }

  return (
    <div className="p-6" id="ledger-print-area">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6 no-print">
        <Button variant="ghost" size="icon" onClick={() => navigate('/ledger')}>
          <ArrowLeft size={18} />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-slate-800">{farmer.name}</h1>
          <p className="text-sm text-slate-500">{farmer.village} · {farmer.cropType} · {farmer.landAcres} acres · {farmer.phone}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer size={15} /> Print
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <FileDown size={15} /> PDF
          </Button>
          <Button size="sm" onClick={openAdd}>
            <Plus size={15} /> Add Entry
          </Button>
        </div>
      </div>

      {/* Print Header */}
      <div className="print-only mb-6">
        <h1 className="text-2xl font-bold text-green-800">Agriculture ERP — Farmer Ledger</h1>
        <h2 className="text-xl font-semibold mt-1">{farmer.name}</h2>
        <p className="text-sm text-gray-600">{farmer.village} · {farmer.cropType} · {farmer.landAcres} acres · Ph: {farmer.phone}</p>
        <p className="text-sm text-gray-500 mt-1">Generated: {formatDate(new Date())}</p>
        <hr className="my-3" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
              <TrendingUp size={20} className="text-green-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Income</p>
              <p className="font-bold text-green-600">{formatCurrency(balance.totalIncome)}</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
              <TrendingDown size={20} className="text-red-500" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Expenses</p>
              <p className="font-bold text-red-500">{formatCurrency(balance.totalExpenses)}</p>
            </div>
          </div>
        </div>
        <div className="stat-card">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <Wallet size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Cash Advances</p>
              <p className="font-bold text-amber-600">{formatCurrency(balance.totalAdvances)}</p>
            </div>
          </div>
        </div>
        <div className={`stat-card border-2 ${balance.netBalance >= 0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${balance.netBalance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              <BarChart3 size={20} className={balance.netBalance >= 0 ? 'text-green-700' : 'text-red-600'} />
            </div>
            <div>
              <p className="text-xs text-slate-500">Net Balance</p>
              <p className={`font-bold text-lg ${balance.netBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                {formatCurrency(balance.netBalance)}
              </p>
              <Badge variant={balance.netBalance >= 0 ? 'success' : 'danger'} className="text-[10px]">
                {balance.netBalance >= 0 ? '✓ Profit' : '✗ Loss'}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Active Season Banner */}
      {farmerSeasons.filter(s => s.status === 'active').length > 0 && (
        <div className="mb-5 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center gap-3 no-print">
          <Sprout size={18} className="text-green-600 flex-shrink-0" />
          <div className="flex-1 text-sm text-green-700">
            <span className="font-semibold">Active seasons: </span>
            {farmerSeasons.filter(s => s.status === 'active').map(s => (
              <button key={s.id} onClick={() => { setFilterSeason(s.id); setActiveTab('ledger') }}
                className="underline mr-2 hover:text-green-900">{s.name} ({s.cropName})</button>
            ))}
          </div>
          {filterSeason && (
            <button onClick={() => setFilterSeason('')} className="text-xs text-green-600 hover:underline">Clear filter</button>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-slate-100 p-1 rounded-lg w-fit no-print flex-wrap">
        {[
          { key: 'ledger', label: 'Ledger' },
          { key: 'statement', label: 'Statement' },
          { key: 'seasonwise', label: 'Season-wise' },
          { key: 'yearwise', label: 'Year-wise' },
          { key: 'monthwise', label: 'Month-wise' },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as any)}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === tab.key ? 'bg-white text-green-700 shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── LEDGER TAB ── */}
      {activeTab === 'ledger' && (
        <div>
          <div className="flex flex-wrap gap-3 mb-4 no-print">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input placeholder="Search entries..." value={search} onChange={e => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 w-40" />
            </div>
            <select value={filterType} onChange={e => setFilterType(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
              {typeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {farmerSeasons.length > 0 && (
              <select value={filterSeason} onChange={e => setFilterSeason(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
                {seasonOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            )}
            <select value={filterYear} onChange={e => { setFilterYear(e.target.value); setFilterMonth('') }}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
              <option value="">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            {filterYear && months.length > 0 && (
              <select value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
                <option value="">All Months</option>
                {months.map(m => <option key={m} value={m}>{monthNames[m.split('-')[1]]} {m.split('-')[0]}</option>)}
              </select>
            )}
            {(search || filterType || filterYear || filterMonth || filterSeason) && (
              <button onClick={() => { setSearch(''); setFilterType(''); setFilterYear(''); setFilterMonth(''); setFilterSeason('') }}
                className="text-sm text-red-500 hover:underline">Clear Filters</button>
            )}
          </div>

          {filterSeason && (() => {
            const s = farmerSeasons.find(s => s.id === filterSeason)
            if (!s) return null
            return (
              <div className={`mb-4 p-3 rounded-lg border-l-4 ${SEASON_BORDER[s.type] || 'border-l-slate-400'} bg-slate-50 flex items-center gap-3`}>
                <CalendarRange size={16} className="text-slate-500" />
                <div className="text-sm">
                  <span className="font-semibold text-slate-700">{s.name}</span>
                  <span className="text-slate-500 ml-2">{s.cropName} · {formatDate(s.startDate)} – {formatDate(s.endDate)}</span>
                </div>
                <span className={`ml-auto text-xs px-2 py-0.5 rounded-full ${SEASON_STATUS_COLOR[s.status]}`}>{s.status}</span>
              </div>
            )
          })()}

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th>Season</th>
                  <th className="text-right text-green-700">Income (Rs.)</th>
                  <th className="text-right text-red-600">Expense / Adv (Rs.)</th>
                  <th className="text-right">Balance (Rs.)</th>
                  <th className="no-print">Actions</th>
                </tr>
              </thead>
              <tbody>
                {withBalance.map((entry, idx) => {
                  const season = seasons.find(s => s.id === entry.seasonId)
                  return (
                    <tr key={entry.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                      <td className="text-slate-400 text-xs">{idx + 1}</td>
                      <td className="whitespace-nowrap text-slate-600">{formatDate(entry.date)}</td>
                      <td>
                        <div>
                          <p className="text-sm text-slate-800 font-medium">{entry.description}</p>
                          {entry.quantity && <p className="text-xs text-slate-400">{entry.quantity} {entry.unit}</p>}
                          {entry.reference && <p className="text-xs text-slate-400">Ref: {entry.reference}</p>}
                        </div>
                      </td>
                      <td>
                        {entry.type === 'income' && <Badge variant="success">Income</Badge>}
                        {entry.type === 'advance' && <Badge variant="warning">Advance</Badge>}
                        {entry.type === 'expense' && (
                          <Badge variant="info">{EXPENSE_CATEGORIES.find(c => c.value === entry.category)?.label || 'Expense'}</Badge>
                        )}
                      </td>
                      <td>
                        {season ? (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${SEASON_STATUS_COLOR[season.status]}`}>
                            {season.name}
                          </span>
                        ) : <span className="text-slate-300 text-xs">—</span>}
                      </td>
                      <td className="text-right font-semibold text-green-600">
                        {entry.type === 'income' ? formatCurrency(entry.amount) : '—'}
                      </td>
                      <td className="text-right font-semibold text-red-500">
                        {entry.type !== 'income' ? formatCurrency(entry.amount) : '—'}
                      </td>
                      <td className={`text-right font-bold ${entry.runningBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                        {formatCurrency(entry.runningBalance)}
                      </td>
                      <td className="no-print">
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(entry)}><Edit2 size={13} /></Button>
                          <Button size="icon" variant="ghost" onClick={() => setDeleteConfirm(entry.id)}><Trash2 size={13} className="text-red-500" /></Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {withBalance.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-10 text-slate-400">No transactions found</td></tr>
                )}
                {withBalance.length > 0 && (
                  <tr className="bg-green-50 font-bold border-t-2 border-green-200">
                    <td colSpan={5} className="text-right text-slate-700 pr-4">TOTALS</td>
                    <td className="text-right text-green-700">{formatCurrency(filtered.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0))}</td>
                    <td className="text-right text-red-600">{formatCurrency(filtered.filter(e => e.type !== 'income').reduce((s, e) => s + e.amount, 0))}</td>
                    <td className={`text-right ${(withBalance[withBalance.length - 1]?.runningBalance ?? 0) >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {formatCurrency(withBalance[withBalance.length - 1]?.runningBalance || 0)}
                    </td>
                    <td className="no-print" />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── STATEMENT TAB ── */}
      {activeTab === 'statement' && (
        <div className="space-y-5">
          {farmerSeasons.length > 0 && (
            <div className="flex items-center gap-3 no-print">
              <label className="text-sm font-medium text-slate-600">Filter by Season:</label>
              <select value={filterSeason} onChange={e => setFilterSeason(e.target.value)}
                className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
                {seasonOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              {filterSeason && <span className="text-xs text-slate-400">Showing season-specific P&L</span>}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Card>
              <CardHeader><h3 className="font-semibold text-slate-700">Expense Breakdown</h3></CardHeader>
              <CardContent className="p-0">
                <table className="w-full">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="text-left px-4 py-2 text-xs font-semibold text-slate-500 uppercase">Category</th>
                      <th className="text-right px-4 py-2 text-xs font-semibold text-slate-500 uppercase">Amount</th>
                      <th className="text-right px-4 py-2 text-xs font-semibold text-slate-500 uppercase">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categorySummary.map(({ cat, amount }) => (
                      <tr key={cat} className="border-t border-slate-100">
                        <td className="px-4 py-2.5 text-sm text-slate-700">{cat}</td>
                        <td className="px-4 py-2.5 text-sm font-medium text-right text-red-600">{formatCurrency(amount)}</td>
                        <td className="px-4 py-2.5 text-xs text-right text-slate-400">
                          {stmtExpenses > 0 ? ((amount / stmtExpenses) * 100).toFixed(1) : 0}%
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                      <td className="px-4 py-2.5 text-sm">Total Expenses</td>
                      <td className="px-4 py-2.5 text-sm text-right text-red-700">{formatCurrency(stmtExpenses)}</td>
                      <td className="px-4 py-2.5 text-xs text-right">100%</td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="font-semibold text-slate-700">
                  Profit & Loss Statement
                  {filterSeason && (() => {
                    const s = farmerSeasons.find(s => s.id === filterSeason)
                    return s ? <span className="text-sm font-normal text-slate-400 ml-2">({s.name})</span> : null
                  })()}
                </h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-dashed border-slate-200">
                    <span className="text-slate-600">Gross Income (Crop Sales)</span>
                    <span className="font-semibold text-green-600">{formatCurrency(stmtIncome)}</span>
                  </div>
                  <div className="pl-4 space-y-1.5">
                    {categorySummary.map(({ cat, amount }) => (
                      <div key={cat} className="flex justify-between text-sm">
                        <span className="text-slate-500">Less: {cat}</span>
                        <span className="text-red-500">({formatCurrency(amount)})</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Less: Cash Advances</span>
                      <span className="text-amber-600">({formatCurrency(stmtAdvances)})</span>
                    </div>
                  </div>
                  <div className="flex justify-between py-3 border-t-2 border-slate-300">
                    <span className="font-bold text-slate-800">Net {stmtNet >= 0 ? 'Profit' : 'Loss'}</span>
                    <span className={`font-bold text-xl ${stmtNet >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {formatCurrency(Math.abs(stmtNet))}
                    </span>
                  </div>
                  <div className={`p-3 rounded-lg ${stmtNet >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                    <p className={`text-center font-semibold ${stmtNet >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {stmtNet >= 0
                        ? `✓ Farmer is in profit by ${formatCurrency(stmtNet)}`
                        : `✗ Outstanding balance: ${formatCurrency(Math.abs(stmtNet))}`}
                    </p>
                  </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 space-y-1.5">
                  <h4 className="text-sm font-semibold text-slate-600 mb-2">Farmer Details</h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                    <span className="text-slate-500">Name:</span> <span>{farmer.name}</span>
                    <span className="text-slate-500">Phone:</span> <span>{farmer.phone}</span>
                    <span className="text-slate-500">Village:</span> <span>{farmer.village}</span>
                    <span className="text-slate-500">Land:</span> <span>{farmer.landAcres} acres</span>
                    <span className="text-slate-500">Crop:</span> <span>{farmer.cropType}</span>
                    {farmer.bankAccount && <><span className="text-slate-500">Bank A/C:</span><span>{farmer.bankAccount}</span></>}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ── SEASON-WISE TAB ── */}
      {activeTab === 'seasonwise' && (
        <div className="space-y-5">
          {seasonSummary.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <CalendarRange size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">No seasons found for this farmer</p>
              <p className="text-sm mt-1">Go to Crop Seasons to add a season</p>
              <Button variant="outline" onClick={() => navigate('/seasons')} className="mt-4">
                <CalendarRange size={14} /> Manage Seasons
              </Button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {seasonSummary.map(({ season, balance: sb, seasonType }) => {
                  const seasonEntries = entries.filter(e => e.seasonId === season.id)
                  return (
                    <div key={season.id}
                      className={`bg-white border border-slate-200 border-l-4 ${SEASON_BORDER[season.type]} rounded-xl p-5 shadow-sm`}>
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-semibold text-slate-800">{season.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${SEASON_STATUS_COLOR[season.status]}`}>{season.status}</span>
                            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{seasonType?.label}</span>
                          </div>
                          <p className="text-sm text-slate-500 mt-0.5">
                            {season.cropName} · {formatDate(season.startDate)} – {formatDate(season.endDate)}
                          </p>
                          {(season.expectedYield || season.actualYield) && (
                            <p className="text-xs text-slate-400 mt-0.5">
                              Expected: {season.expectedYield} {season.yieldUnit}
                              {season.actualYield ? ` · Actual: ${season.actualYield} ${season.yieldUnit}` : ''}
                            </p>
                          )}
                        </div>
                        <Button size="sm" variant="outline" onClick={() => { setFilterSeason(season.id); setActiveTab('ledger') }}>
                          View Entries ({sb.entryCount})
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <div className="bg-green-50 rounded-lg p-3">
                          <p className="text-xs text-slate-500">Income</p>
                          <p className="font-bold text-green-600">{formatCurrency(sb.totalIncome)}</p>
                        </div>
                        <div className="bg-red-50 rounded-lg p-3">
                          <p className="text-xs text-slate-500">Expenses</p>
                          <p className="font-bold text-red-500">{formatCurrency(sb.totalExpenses)}</p>
                        </div>
                        <div className="bg-amber-50 rounded-lg p-3">
                          <p className="text-xs text-slate-500">Advances</p>
                          <p className="font-bold text-amber-600">{formatCurrency(sb.totalAdvances)}</p>
                        </div>
                        <div className={`rounded-lg p-3 ${sb.netBalance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                          <p className="text-xs text-slate-500">Net P&L</p>
                          <p className={`font-bold text-lg ${sb.netBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                            {formatCurrency(sb.netBalance)}
                          </p>
                          <Badge variant={sb.netBalance >= 0 ? 'success' : 'danger'} className="text-[10px]">
                            {sb.netBalance >= 0 ? 'Profit' : 'Loss'}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Season comparison chart */}
              {seasonSummary.length > 1 && (
                <Card>
                  <CardHeader><h3 className="font-semibold text-slate-700">Season-wise Comparison</h3></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={seasonSummary.map(({ season, balance: sb }) => ({
                        name: season.name, income: sb.totalIncome,
                        expenses: sb.totalExpenses + sb.totalAdvances,
                        net: sb.netBalance
                      }))}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `Rs.${(v / 1000).toFixed(0)}K`} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Bar dataKey="income" name="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="net" name="Net" fill="#2563eb" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* ── YEAR-WISE TAB ── */}
      {activeTab === 'yearwise' && (
        <div className="space-y-5">
          <Card>
            <CardHeader><h3 className="font-semibold text-slate-700">Year-wise Summary</h3></CardHeader>
            <CardContent className="p-0">
              <table className="w-full data-table">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th className="text-right">Income (Rs.)</th>
                    <th className="text-right">Expenses (Rs.)</th>
                    <th className="text-right">Advances (Rs.)</th>
                    <th className="text-right">Net Balance (Rs.)</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {yearSummary.map(row => {
                    const net = row.income - row.expenses - row.advances
                    return (
                      <tr key={row.year}>
                        <td className="font-semibold text-slate-700">{row.year}</td>
                        <td className="text-right text-green-600 font-medium">{formatCurrency(row.income)}</td>
                        <td className="text-right text-red-500 font-medium">{formatCurrency(row.expenses)}</td>
                        <td className="text-right text-amber-600 font-medium">{formatCurrency(row.advances)}</td>
                        <td className={`text-right font-bold ${net >= 0 ? 'text-green-700' : 'text-red-600'}`}>{formatCurrency(net)}</td>
                        <td><Badge variant={net >= 0 ? 'success' : 'danger'}>{net >= 0 ? 'Profit' : 'Loss'}</Badge></td>
                      </tr>
                    )
                  })}
                  {yearSummary.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-slate-400">No data</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
          {yearSummary.length > 0 && (
            <Card>
              <CardHeader><h3 className="font-semibold text-slate-700">Year-wise Chart</h3></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={yearSummary.map(r => ({ ...r, net: r.income - r.expenses - r.advances }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `Rs.${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="income" name="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="net" name="Net" fill="#2563eb" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ── MONTH-WISE TAB ── */}
      {activeTab === 'monthwise' && (
        <div className="space-y-5">
          <div className="flex gap-3 items-center no-print">
            <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
              <option value="">All Years</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <Card>
            <CardHeader><h3 className="font-semibold text-slate-700">Month-wise Summary {filterYear ? `— ${filterYear}` : ''}</h3></CardHeader>
            <CardContent className="p-0">
              <table className="w-full data-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th className="text-right">Income (Rs.)</th>
                    <th className="text-right">Expenses (Rs.)</th>
                    <th className="text-right">Advances (Rs.)</th>
                    <th className="text-right">Net (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {monthSummary.map(row => {
                    const net = row.income - row.expenses - row.advances
                    const [yr, mo] = row.month.split('-')
                    return (
                      <tr key={row.month}>
                        <td className="font-medium">{monthNames[mo]} {yr}</td>
                        <td className="text-right text-green-600">{formatCurrency(row.income)}</td>
                        <td className="text-right text-red-500">{formatCurrency(row.expenses)}</td>
                        <td className="text-right text-amber-600">{formatCurrency(row.advances)}</td>
                        <td className={`text-right font-bold ${net >= 0 ? 'text-green-700' : 'text-red-600'}`}>{formatCurrency(net)}</td>
                      </tr>
                    )
                  })}
                  {monthSummary.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-slate-400">No data</td></tr>}
                </tbody>
              </table>
            </CardContent>
          </Card>
          {monthSummary.length > 0 && (
            <Card>
              <CardHeader><h3 className="font-semibold text-slate-700">Monthly Chart</h3></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={monthSummary.map(r => ({
                    month: (() => { const [, mo] = r.month.split('-'); return monthNames[mo]?.slice(0, 3) || mo })(),
                    income: r.income, expenses: r.expenses + r.advances
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `Rs.${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="income" name="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ── ADD/EDIT MODAL ── */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Entry' : 'Add Ledger Entry'} size="md">
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-2">Transaction Type *</label>
            <div className="grid grid-cols-3 gap-2">
              {(['expense', 'income', 'advance'] as const).map(t => (
                <button key={t} onClick={() => setForm(p => ({ ...p, type: t }))}
                  className={`py-2 px-3 text-sm font-medium rounded-lg border-2 transition-all capitalize ${
                    form.type === t
                      ? t === 'income' ? 'border-green-500 bg-green-50 text-green-700'
                        : t === 'advance' ? 'border-amber-500 bg-amber-50 text-amber-700'
                        : 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}>
                  {t === 'expense' ? '💰 Expense' : t === 'income' ? '📈 Income' : '💵 Advance'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Date *" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
            {form.type === 'expense' && (
              <Select label="Category *" value={form.category}
                onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
                options={EXPENSE_CATEGORIES.filter(c => c.value !== 'advance')} />
            )}
            {form.type === 'income' && (
              <Select label="Crop" value={form.cropName}
                onChange={e => setForm(p => ({ ...p, cropName: e.target.value }))}
                options={CROP_TYPES.map(c => ({ value: c, label: c }))} />
            )}
            {form.type === 'advance' && (
              <Input label="Reference" value={form.reference}
                onChange={e => setForm(p => ({ ...p, reference: e.target.value }))} placeholder="Voucher no." />
            )}
          </div>

          {farmerSeasons.length > 0 && (
            <Select
              label="Link to Season (optional)"
              value={form.seasonId}
              onChange={e => setForm(p => ({ ...p, seasonId: e.target.value }))}
              options={farmerSeasons.map(s => ({ value: s.id, label: `${s.name} — ${s.cropName}` }))}
              placeholder="No season"
            />
          )}

          <Input label="Description *" value={form.description}
            onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
            placeholder={form.type === 'income' ? 'e.g. Wheat sale at market' : form.type === 'advance' ? 'Cash advance' : 'Description of expense'} />

          {form.type === 'income' ? (
            <div className="grid grid-cols-3 gap-3">
              <Input label="Quantity" type="number" value={form.quantity}
                onChange={e => setForm(p => ({ ...p, quantity: e.target.value }))} placeholder="0" />
              <Select label="Unit" value={form.unit}
                onChange={e => setForm(p => ({ ...p, unit: e.target.value }))}
                options={['quintal', 'kg', 'tonne', 'maund', 'bag'].map(u => ({ value: u, label: u }))} />
              <Input label="Amount (Rs.) *" type="number" value={form.amount}
                onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <Input label="Amount (Rs.) *" type="number" value={form.amount}
                onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" />
              {form.type === 'expense' && (
                <Input label="Reference / Bill No." value={form.reference}
                  onChange={e => setForm(p => ({ ...p, reference: e.target.value }))} placeholder="Bill/voucher no." />
              )}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={!form.description || !form.amount}>
              {editId ? 'Update Entry' : 'Add Entry'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Entry" size="sm">
        <p className="text-slate-600 mb-4">Are you sure you want to delete this entry? This cannot be undone.</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="flex-1">Cancel</Button>
          <Button variant="danger" onClick={() => { if (deleteConfirm) { deleteLedgerEntry(deleteConfirm); setDeleteConfirm(null) } }} className="flex-1">
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}

export function FarmerLedger() {
  const { farmerId } = useParams<{ farmerId?: string }>()
  return farmerId ? <FarmerLedgerDetail /> : <LedgerList />
}
