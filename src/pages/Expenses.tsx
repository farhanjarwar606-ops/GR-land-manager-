import { useState } from 'react'
import { useERP } from '@/context/ERPContext'
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, Trash2, Edit2 } from 'lucide-react'

interface ExpenseForm {
  farmerId: string
  date: string
  category: string
  description: string
  amount: string
  reference: string
}

const today = new Date().toISOString().split('T')[0]
const emptyForm: ExpenseForm = {
  farmerId: '', date: today, category: 'seed', description: '', amount: '', reference: ''
}

export function Expenses() {
  const { farmers, ledgerEntries, addLedgerEntry, deleteLedgerEntry, updateLedgerEntry } = useERP()
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterFarmer, setFilterFarmer] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<ExpenseForm>(emptyForm)

  const expenses = ledgerEntries.filter(e => e.type === 'expense')

  const filtered = expenses.filter(e => {
    const farmer = farmers.find(f => f.id === e.farmerId)
    const matchSearch = !search || e.description.toLowerCase().includes(search.toLowerCase()) || farmer?.name.toLowerCase().includes(search.toLowerCase())
    const matchCat = !filterCategory || e.category === filterCategory
    const matchFarmer = !filterFarmer || e.farmerId === filterFarmer
    return matchSearch && matchCat && matchFarmer
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const totalAmount = filtered.reduce((s, e) => s + e.amount, 0)

  function openAdd() {
    setEditId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(e: typeof expenses[0]) {
    setEditId(e.id)
    setForm({
      farmerId: e.farmerId, date: e.date, category: e.category,
      description: e.description, amount: String(e.amount), reference: e.reference || ''
    })
    setModalOpen(true)
  }

  function handleSubmit() {
    if (!form.farmerId || !form.description || !form.amount) return
    const data = {
      farmerId: form.farmerId, date: form.date, type: 'expense' as const,
      category: form.category, description: form.description,
      amount: parseFloat(form.amount), reference: form.reference || undefined
    }
    if (editId) updateLedgerEntry(editId, data)
    else addLedgerEntry(data)
    setModalOpen(false)
  }

  const catOptions = [{ value: '', label: 'All Categories' }, ...EXPENSE_CATEGORIES.filter(c => c.value !== 'advance')]
  const farmerOptions = [{ value: '', label: 'All Farmers' }, ...farmers.map(f => ({ value: f.id, label: f.name }))]

  return (
    <div className="p-6">
      <PageHeader
        title="Expenses"
        subtitle="Record and manage all farm expenses"
        actions={<Button onClick={openAdd}><Plus size={16} /> Add Expense</Button>}
      />

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-5">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 w-48" />
        </div>
        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {catOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <select value={filterFarmer} onChange={e => setFilterFarmer(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {farmerOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <div className="ml-auto flex items-center gap-2 text-sm text-slate-600">
          <span className="font-medium">{filtered.length} records</span> ·
          <span className="font-bold text-red-600">{formatCurrency(totalAmount)}</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Farmer</th>
              <th>Category</th>
              <th>Description</th>
              <th className="text-right">Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(entry => {
              const farmer = farmers.find(f => f.id === entry.farmerId)
              const cat = EXPENSE_CATEGORIES.find(c => c.value === entry.category)
              return (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap">{formatDate(entry.date)}</td>
                  <td className="font-medium">{farmer?.name || '—'}</td>
                  <td><Badge variant="info">{cat?.label}</Badge></td>
                  <td>{entry.description}</td>
                  <td className="text-right font-semibold text-red-600">{formatCurrency(entry.amount)}</td>
                  <td>
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(entry)}><Edit2 size={14} /></Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteLedgerEntry(entry.id)}><Trash2 size={14} className="text-red-500" /></Button>
                    </div>
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-slate-400">No expenses recorded</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Expense' : 'Add Expense'}>
        <div className="space-y-4">
          <Select
            label="Farmer *"
            value={form.farmerId}
            onChange={e => setForm(p => ({ ...p, farmerId: e.target.value }))}
            options={farmers.map(f => ({ value: f.id, label: f.name }))}
            placeholder="Select farmer"
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Date *" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
            <Select
              label="Category *"
              value={form.category}
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              options={EXPENSE_CATEGORIES.filter(c => c.value !== 'advance')}
            />
          </div>
          <Input label="Description *" value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="What was this expense for?" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Amount (₹) *" type="number" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="0" />
            <Input label="Reference No." value={form.reference} onChange={e => setForm(p => ({ ...p, reference: e.target.value }))} placeholder="Bill/voucher no." />
          </div>
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={!form.farmerId || !form.description || !form.amount}>
              {editId ? 'Update' : 'Add Expense'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
