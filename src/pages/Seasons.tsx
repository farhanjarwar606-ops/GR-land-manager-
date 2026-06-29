import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useERP, Season } from '@/context/ERPContext'
import { formatCurrency, formatDate, CROP_TYPES, SEASON_TYPES } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import {
  Plus, Search, BookOpen, Edit2, Trash2,
  CalendarRange, Sprout, TrendingUp, TrendingDown, ChevronRight
} from 'lucide-react'

interface SeasonForm {
  farmerId: string
  name: string
  type: 'rabi' | 'kharif' | 'zaid'
  startDate: string
  endDate: string
  year: string
  cropName: string
  description: string
  status: Season['status']
  expectedYield: string
  actualYield: string
  yieldUnit: string
}

const today = new Date().toISOString().split('T')[0]
const emptyForm: SeasonForm = {
  farmerId: '', name: '', type: 'rabi', startDate: today, endDate: today,
  year: new Date().getFullYear().toString(), cropName: 'Wheat',
  description: '', status: 'planned', expectedYield: '', actualYield: '', yieldUnit: 'quintal'
}

const STATUS_CONFIG = {
  planned: { label: 'Planned', variant: 'default' as const, color: 'bg-slate-100 text-slate-600' },
  active: { label: 'Active', variant: 'success' as const, color: 'bg-green-100 text-green-700' },
  harvested: { label: 'Harvested', variant: 'info' as const, color: 'bg-blue-100 text-blue-700' },
  closed: { label: 'Closed', variant: 'warning' as const, color: 'bg-amber-100 text-amber-700' },
}

const SEASON_COLOR = {
  rabi: 'border-l-blue-500',
  kharif: 'border-l-green-500',
  zaid: 'border-l-amber-500',
}

export function Seasons() {
  const { farmers, seasons, addSeason, updateSeason, deleteSeason, getSeasonBalance, ledgerEntries } = useERP()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [filterFarmer, setFilterFarmer] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<SeasonForm>(emptyForm)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [viewSeason, setViewSeason] = useState<Season | null>(null)

  const filtered = seasons.filter(s => {
    const farmer = farmers.find(f => f.id === s.farmerId)
    const matchSearch = !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      farmer?.name.toLowerCase().includes(search.toLowerCase()) ||
      s.cropName.toLowerCase().includes(search.toLowerCase())
    const matchFarmer = !filterFarmer || s.farmerId === filterFarmer
    const matchStatus = !filterStatus || s.status === filterStatus
    const matchType = !filterType || s.type === filterType
    return matchSearch && matchFarmer && matchStatus && matchType
  }).sort((a, b) => b.startDate.localeCompare(a.startDate))

  function openAdd() {
    setEditId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(s: Season) {
    setEditId(s.id)
    setForm({
      farmerId: s.farmerId, name: s.name, type: s.type,
      startDate: s.startDate, endDate: s.endDate, year: s.year,
      cropName: s.cropName, description: s.description || '',
      status: s.status, expectedYield: String(s.expectedYield || ''),
      actualYield: String(s.actualYield || ''), yieldUnit: s.yieldUnit || 'quintal'
    })
    setModalOpen(true)
  }

  function handleSubmit() {
    if (!form.farmerId || !form.name || !form.cropName) return
    const seasonType = SEASON_TYPES.find(t => t.value === form.type)
    const data: Omit<Season, 'id' | 'createdAt'> = {
      farmerId: form.farmerId,
      name: form.name || `${seasonType?.label} ${form.year}`,
      type: form.type, startDate: form.startDate, endDate: form.endDate,
      year: form.year, cropName: form.cropName, description: form.description || undefined,
      status: form.status,
      expectedYield: form.expectedYield ? parseFloat(form.expectedYield) : undefined,
      actualYield: form.actualYield ? parseFloat(form.actualYield) : undefined,
      yieldUnit: form.yieldUnit || undefined,
    }
    if (editId) updateSeason(editId, data)
    else addSeason(data)
    setModalOpen(false)
  }

  // Summary stats
  const activeSeasons = seasons.filter(s => s.status === 'active').length
  const totalSeasons = seasons.length
  const totalIncome = seasons.reduce((sum, s) => sum + getSeasonBalance(s.id).totalIncome, 0)
  const totalExpenses = seasons.reduce((sum, s) => sum + getSeasonBalance(s.id).totalExpenses, 0)

  const farmerOptions = [{ value: '', label: 'All Farmers' }, ...farmers.map(f => ({ value: f.id, label: f.name }))]
  const statusOptions = [{ value: '', label: 'All Status' }, ...Object.entries(STATUS_CONFIG).map(([v, c]) => ({ value: v, label: c.label }))]
  const typeOptions = [{ value: '', label: 'All Seasons' }, ...SEASON_TYPES.map(t => ({ value: t.value, label: t.label }))]

  return (
    <div className="p-6">
      <PageHeader
        title="Crop Seasons"
        subtitle="Manage Rabi, Kharif & Zaid crop seasons per farmer"
        actions={<Button onClick={openAdd}><Plus size={16} /> Add Season</Button>}
      />

      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <p className="text-xs text-slate-500">Total Seasons</p>
          <p className="text-2xl font-bold text-slate-800">{totalSeasons}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-500">Active Seasons</p>
          <p className="text-2xl font-bold text-green-600">{activeSeasons}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-500">Total Income</p>
          <p className="text-xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
        </div>
        <div className="stat-card">
          <p className="text-xs text-slate-500">Total Expenses</p>
          <p className="text-xl font-bold text-red-500">{formatCurrency(totalExpenses)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input placeholder="Search seasons..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-8 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 w-48" />
        </div>
        <select value={filterFarmer} onChange={e => setFilterFarmer(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {farmerOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {typeOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {statusOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <div className="ml-auto text-sm text-slate-500 flex items-center">{filtered.length} seasons</div>
      </div>

      {/* Season Cards */}
      <div className="space-y-3">
        {filtered.map(season => {
          const farmer = farmers.find(f => f.id === season.farmerId)
          const balance = getSeasonBalance(season.id)
          const statusCfg = STATUS_CONFIG[season.status]
          const seasonType = SEASON_TYPES.find(t => t.value === season.type)
          return (
            <div
              key={season.id}
              className={`bg-white border border-slate-200 border-l-4 ${SEASON_COLOR[season.type]} rounded-xl p-5 shadow-sm hover:shadow-md transition-all`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    season.type === 'rabi' ? 'bg-blue-50' : season.type === 'kharif' ? 'bg-green-50' : 'bg-amber-50'
                  }`}>
                    <Sprout size={20} className={
                      season.type === 'rabi' ? 'text-blue-600' : season.type === 'kharif' ? 'text-green-600' : 'text-amber-600'
                    } />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-slate-800">{season.name}</h3>
                      <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{seasonType?.label}</span>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {farmer?.name} · <span className="font-medium text-slate-700">{season.cropName}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      <CalendarRange size={11} className="inline mr-1" />
                      {formatDate(season.startDate)} – {formatDate(season.endDate)}
                    </p>
                    {(season.expectedYield || season.actualYield) && (
                      <p className="text-xs text-slate-500 mt-1">
                        Expected: {season.expectedYield} {season.yieldUnit}
                        {season.actualYield ? ` · Actual: ${season.actualYield} ${season.yieldUnit}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="text-center hidden sm:block">
                    <p className="text-xs text-slate-400">Income</p>
                    <p className="font-semibold text-green-600 text-sm">{formatCurrency(balance.totalIncome)}</p>
                  </div>
                  <div className="text-center hidden sm:block">
                    <p className="text-xs text-slate-400">Expenses</p>
                    <p className="font-semibold text-red-500 text-sm">{formatCurrency(balance.totalExpenses + balance.totalAdvances)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Net</p>
                    <p className={`font-bold ${balance.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(balance.netBalance)}
                    </p>
                    <p className="text-xs text-slate-400">{balance.entryCount} entries</p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Button size="sm" variant="outline" onClick={() => setViewSeason(season)}>
                      <BookOpen size={13} /> View
                    </Button>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(season)}><Edit2 size={13} /></Button>
                      <Button size="icon" variant="ghost" onClick={() => setDeleteConfirm(season.id)}><Trash2 size={13} className="text-red-500" /></Button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <Sprout size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">No seasons found</p>
            <p className="text-sm">Add a crop season to start tracking per-season P&L</p>
            <Button onClick={openAdd} className="mt-4"><Plus size={15} /> Add First Season</Button>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Season' : 'Add Crop Season'} size="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Farmer *"
              value={form.farmerId}
              onChange={e => setForm(p => ({ ...p, farmerId: e.target.value }))}
              options={farmers.map(f => ({ value: f.id, label: f.name }))}
              placeholder="Select farmer"
            />
            <Select
              label="Season Type *"
              value={form.type}
              onChange={e => {
                const t = e.target.value as any
                const seasonType = SEASON_TYPES.find(s => s.value === t)
                setForm(p => ({ ...p, type: t, name: `${seasonType?.label.split(' ')[0]} ${p.year}` }))
              }}
              options={SEASON_TYPES.map(t => ({ value: t.value, label: `${t.label} (${t.months})` }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Season Name *"
              value={form.name}
              onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Rabi 2024-25"
            />
            <Input
              label="Year"
              value={form.year}
              onChange={e => setForm(p => ({ ...p, year: e.target.value }))}
              placeholder="e.g. 2024-25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input label="Start Date *" type="date" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))} />
            <Input label="End Date *" type="date" value={form.endDate} onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Crop *"
              value={form.cropName}
              onChange={e => setForm(p => ({ ...p, cropName: e.target.value }))}
              options={CROP_TYPES.map(c => ({ value: c, label: c }))}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={e => setForm(p => ({ ...p, status: e.target.value as any }))}
              options={Object.entries(STATUS_CONFIG).map(([v, c]) => ({ value: v, label: c.label }))}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input label="Expected Yield" type="number" value={form.expectedYield} onChange={e => setForm(p => ({ ...p, expectedYield: e.target.value }))} placeholder="0" />
            <Input label="Actual Yield" type="number" value={form.actualYield} onChange={e => setForm(p => ({ ...p, actualYield: e.target.value }))} placeholder="0" />
            <Select label="Unit" value={form.yieldUnit} onChange={e => setForm(p => ({ ...p, yieldUnit: e.target.value }))}
              options={['quintal', 'kg', 'tonne', 'maund', 'bag'].map(u => ({ value: u, label: u }))} />
          </div>

          <Input label="Description (optional)" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Notes about this season" />

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={!form.farmerId || !form.name || !form.cropName}>
              {editId ? 'Update Season' : 'Add Season'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Season Detail Modal */}
      {viewSeason && (() => {
        const farmer = farmers.find(f => f.id === viewSeason.farmerId)
        const balance = getSeasonBalance(viewSeason.id)
        const entries = ledgerEntries.filter(e => e.seasonId === viewSeason.id).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
        const statusCfg = STATUS_CONFIG[viewSeason.status]
        const seasonType = SEASON_TYPES.find(t => t.value === viewSeason.type)
        return (
          <Modal isOpen={!!viewSeason} onClose={() => setViewSeason(null)} title={`Season Detail — ${viewSeason.name}`} size="xl">
            <div className="space-y-5">
              {/* Header Info */}
              <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl ${
                viewSeason.type === 'rabi' ? 'bg-blue-50' : viewSeason.type === 'kharif' ? 'bg-green-50' : 'bg-amber-50'
              }`}>
                <div>
                  <p className="text-xs text-slate-500">Farmer</p>
                  <p className="font-semibold text-slate-800">{farmer?.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Season</p>
                  <p className="font-semibold">{seasonType?.label}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Crop</p>
                  <p className="font-semibold">{viewSeason.cropName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Status</p>
                  <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Period</p>
                  <p className="font-medium text-sm">{formatDate(viewSeason.startDate)} – {formatDate(viewSeason.endDate)}</p>
                </div>
                {viewSeason.expectedYield && (
                  <div>
                    <p className="text-xs text-slate-500">Expected Yield</p>
                    <p className="font-medium">{viewSeason.expectedYield} {viewSeason.yieldUnit}</p>
                  </div>
                )}
                {viewSeason.actualYield && (
                  <div>
                    <p className="text-xs text-slate-500">Actual Yield</p>
                    <p className="font-semibold text-green-700">{viewSeason.actualYield} {viewSeason.yieldUnit}</p>
                  </div>
                )}
              </div>

              {/* P&L Summary */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="bg-green-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500">Income</p>
                  <p className="font-bold text-green-600">{formatCurrency(balance.totalIncome)}</p>
                </div>
                <div className="bg-red-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500">Expenses</p>
                  <p className="font-bold text-red-500">{formatCurrency(balance.totalExpenses)}</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3">
                  <p className="text-xs text-slate-500">Advances</p>
                  <p className="font-bold text-amber-600">{formatCurrency(balance.totalAdvances)}</p>
                </div>
                <div className={`rounded-lg p-3 ${balance.netBalance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
                  <p className="text-xs text-slate-500">Net P&L</p>
                  <p className={`font-bold ${balance.netBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {formatCurrency(balance.netBalance)}
                  </p>
                </div>
              </div>

              {/* Transactions Table */}
              <div>
                <h4 className="font-semibold text-slate-700 mb-2 text-sm">Transactions ({entries.length})</h4>
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                  <table className="w-full data-table">
                    <thead>
                      <tr><th>Date</th><th>Description</th><th>Type</th><th className="text-right">Amount</th></tr>
                    </thead>
                    <tbody>
                      {entries.map(e => (
                        <tr key={e.id}>
                          <td>{formatDate(e.date)}</td>
                          <td>{e.description}</td>
                          <td>
                            <Badge variant={e.type === 'income' ? 'success' : e.type === 'advance' ? 'warning' : 'info'}>
                              {e.type}
                            </Badge>
                          </td>
                          <td className={`text-right font-medium ${e.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                            {e.type === 'income' ? '+' : '-'}{formatCurrency(e.amount)}
                          </td>
                        </tr>
                      ))}
                      {entries.length === 0 && <tr><td colSpan={4} className="text-center py-6 text-slate-400">No transactions linked to this season</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setViewSeason(null)} className="flex-1">Close</Button>
                <Button onClick={() => { openEdit(viewSeason); setViewSeason(null) }} className="flex-1">
                  <Edit2 size={14} /> Edit Season
                </Button>
                <Button variant="secondary" onClick={() => { navigate(`/ledger/${viewSeason.farmerId}`); setViewSeason(null) }} className="flex-1">
                  <BookOpen size={14} /> Open Ledger
                </Button>
              </div>
            </div>
          </Modal>
        )
      })()}

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Season" size="sm">
        <p className="text-slate-600 mb-4">Delete this season? Linked ledger entries will be kept but unlinked from the season.</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="flex-1">Cancel</Button>
          <Button variant="danger" onClick={() => { if (deleteConfirm) { deleteSeason(deleteConfirm); setDeleteConfirm(null) } }} className="flex-1">Delete</Button>
        </div>
      </Modal>
    </div>
  )
}
