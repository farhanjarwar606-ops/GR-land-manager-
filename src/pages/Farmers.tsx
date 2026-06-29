import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useERP, Farmer } from '@/context/ERPContext'
import { formatCurrency, formatDate, CROP_TYPES, generateId } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Modal } from '@/components/ui/modal'
import { Badge } from '@/components/ui/badge'
import { Plus, Search, BookOpen, Edit2, Trash2, Phone, MapPin, Users } from 'lucide-react'

interface FarmerForm {
  name: string
  phone: string
  village: string
  landAcres: string
  cropType: string
  bankAccount: string
  ifscCode: string
}

const emptyForm: FarmerForm = {
  name: '', phone: '', village: '', landAcres: '', cropType: 'Wheat', bankAccount: '', ifscCode: ''
}

export function Farmers() {
  const { farmers, addFarmer, updateFarmer, deleteFarmer, getFarmerBalance } = useERP()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)
  const [form, setForm] = useState<FarmerForm>(emptyForm)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const filtered = farmers.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.village.toLowerCase().includes(search.toLowerCase()) ||
    f.phone.includes(search)
  )

  function openAdd() {
    setEditId(null)
    setForm(emptyForm)
    setModalOpen(true)
  }

  function openEdit(f: Farmer) {
    setEditId(f.id)
    setForm({
      name: f.name, phone: f.phone, village: f.village,
      landAcres: String(f.landAcres), cropType: f.cropType,
      bankAccount: f.bankAccount || '', ifscCode: f.ifscCode || ''
    })
    setModalOpen(true)
  }

  function handleSubmit() {
    if (!form.name || !form.phone || !form.village) return
    const data = {
      name: form.name, phone: form.phone, village: form.village,
      landAcres: parseFloat(form.landAcres) || 0,
      cropType: form.cropType,
      bankAccount: form.bankAccount || undefined,
      ifscCode: form.ifscCode || undefined,
      isActive: true,
    }
    if (editId) {
      updateFarmer(editId, data)
    } else {
      addFarmer(data)
    }
    setModalOpen(false)
  }

  return (
    <div className="p-6">
      <PageHeader
        title="Farmers"
        subtitle="Manage registered farmers"
        actions={
          <Button onClick={openAdd}>
            <Plus size={16} /> Add Farmer
          </Button>
        }
      />

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Search by name, village or phone..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <div className="text-sm text-slate-500 flex items-center">
          {filtered.length} farmers found
        </div>
      </div>

      {/* Farmers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(farmer => {
          const balance = getFarmerBalance(farmer.id)
          return (
            <div key={farmer.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-800 text-base">{farmer.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-slate-500 mt-1">
                    <Phone size={13} /> {farmer.phone}
                  </div>
                </div>
                <Badge variant={farmer.isActive ? 'success' : 'default'}>
                  {farmer.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>

              <div className="space-y-1.5 mb-4">
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <MapPin size={13} className="text-slate-400" />
                  {farmer.village}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <span className="text-slate-400 text-xs">🌾</span>
                  {farmer.cropType} · {farmer.landAcres} acres
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 py-3 border-t border-slate-100 mb-3">
                <div>
                  <p className="text-xs text-slate-400">Income</p>
                  <p className="text-sm font-semibold text-green-600">{formatCurrency(balance.totalIncome)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Expenses</p>
                  <p className="text-sm font-semibold text-red-500">{formatCurrency(balance.totalExpenses + balance.totalAdvances)}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Net Balance</p>
                  <p className={`text-base font-bold ${balance.netBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {formatCurrency(balance.netBalance)}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => navigate(`/ledger/${farmer.id}`)}
                  className="flex-1"
                >
                  <BookOpen size={13} /> Ledger
                </Button>
                <Button size="sm" variant="outline" onClick={() => openEdit(farmer)}>
                  <Edit2 size={13} />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDeleteConfirm(farmer.id)}>
                  <Trash2 size={13} className="text-red-500" />
                </Button>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <Users size={40} className="mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No farmers found</p>
          <p className="text-sm">Add your first farmer to get started</p>
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editId ? 'Edit Farmer' : 'Add New Farmer'} size="md">
        <div className="space-y-4">
          <Input label="Full Name *" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Farmer's full name" />
          <Input label="Phone Number *" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="10-digit mobile number" />
          <Input label="Village/Town *" value={form.village} onChange={e => setForm(p => ({ ...p, village: e.target.value }))} placeholder="Village or town name" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Land (Acres)" type="number" value={form.landAcres} onChange={e => setForm(p => ({ ...p, landAcres: e.target.value }))} placeholder="0.0" />
            <Select
              label="Primary Crop"
              value={form.cropType}
              onChange={e => setForm(p => ({ ...p, cropType: e.target.value }))}
              options={CROP_TYPES.map(c => ({ value: c, label: c }))}
            />
          </div>
          <Input label="Bank Account (optional)" value={form.bankAccount} onChange={e => setForm(p => ({ ...p, bankAccount: e.target.value }))} placeholder="Account number" />
          <Input label="IFSC Code (optional)" value={form.ifscCode} onChange={e => setForm(p => ({ ...p, ifscCode: e.target.value }))} placeholder="IFSC code" />
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleSubmit} className="flex-1" disabled={!form.name || !form.phone || !form.village}>
              {editId ? 'Update Farmer' : 'Add Farmer'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirm */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Farmer" size="sm">
        <p className="text-slate-600 mb-4">Are you sure? This will delete all ledger entries for this farmer.</p>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setDeleteConfirm(null)} className="flex-1">Cancel</Button>
          <Button variant="danger" onClick={() => { if (deleteConfirm) { deleteFarmer(deleteConfirm); setDeleteConfirm(null) } }} className="flex-1">
            Delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}

