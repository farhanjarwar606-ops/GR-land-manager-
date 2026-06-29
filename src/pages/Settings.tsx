import { useState } from 'react'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useERP } from '@/context/ERPContext'
import { formatDate, formatCurrency } from '@/lib/utils'
import { CheckCircle } from 'lucide-react'

export function Settings() {
  const { farmers, ledgerEntries } = useERP()
  const [orgName, setOrgName] = useState(() => localStorage.getItem('erp_org_name') || 'Agriculture ERP')
  const [saved, setSaved] = useState(false)

  function saveOrg() {
    localStorage.setItem('erp_org_name', orgName)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function clearData() {
    if (confirm('Are you sure? This will remove ALL data including farmers and ledger entries.')) {
      localStorage.removeItem('erp_farmers')
      localStorage.removeItem('erp_ledger')
      window.location.reload()
    }
  }

  const stats = {
    totalFarmers: farmers.length,
    totalEntries: ledgerEntries.length,
    totalIncome: ledgerEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0),
    totalExpenses: ledgerEntries.filter(e => e.type !== 'income').reduce((s, e) => s + e.amount, 0),
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <PageHeader title="Settings" subtitle="Configure your ERP preferences" />

      <Card>
        <CardHeader><h3 className="font-semibold text-slate-700">Organization</h3></CardHeader>
        <CardContent className="space-y-4">
          <Input
            label="Organization Name"
            value={orgName}
            onChange={e => setOrgName(e.target.value)}
            placeholder="Your farm/company name"
          />
          <Button onClick={saveOrg} className="w-full">
            {saved ? <><CheckCircle size={15} /> Saved!</> : 'Save Settings'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h3 className="font-semibold text-slate-700">Data Summary</h3></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Total Farmers', value: stats.totalFarmers },
              { label: 'Total Transactions', value: stats.totalEntries },
              { label: 'Total Income', value: formatCurrency(stats.totalIncome) },
              { label: 'Total Expenses', value: formatCurrency(stats.totalExpenses) },
            ].map(s => (
              <div key={s.label} className="bg-slate-50 rounded-lg p-3">
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="font-bold text-slate-700 text-lg">{s.value}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h3 className="font-semibold text-slate-700">Data Management</h3></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-500">All data is stored locally in your browser. Export your data regularly for backup.</p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                const data = {
                  farmers: JSON.parse(localStorage.getItem('erp_farmers') || '[]'),
                  ledger: JSON.parse(localStorage.getItem('erp_ledger') || '[]'),
                  exportDate: new Date().toISOString()
                }
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url; a.download = `agri_erp_backup_${new Date().toISOString().split('T')[0]}.json`
                a.click(); URL.revokeObjectURL(url)
              }}
              className="flex-1"
            >
              Export Backup
            </Button>
            <Button variant="danger" onClick={clearData} className="flex-1">
              Clear All Data
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h3 className="font-semibold text-slate-700">About</h3></CardHeader>
        <CardContent>
          <div className="space-y-1.5 text-sm text-slate-600">
            <p><span className="font-medium">Agriculture ERP</span> v1.0.0</p>
            <p>Farmer Ledger & Farm Management System</p>
            <p className="text-slate-400">All transactions entered anywhere automatically update the farmer ledger without duplicate entry.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
