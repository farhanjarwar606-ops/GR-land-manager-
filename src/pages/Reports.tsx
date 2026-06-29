import { useState, useMemo } from 'react'
import { useERP } from '@/context/ERPContext'
import { formatCurrency, formatDate, EXPENSE_CATEGORIES } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FileDown, Printer } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, PieChart, Pie, Cell
} from 'recharts'

const COLORS = ['#16a34a', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#64748b']

export function Reports() {
  const { farmers, ledgerEntries, getFarmerBalance } = useERP()
  const [filterYear, setFilterYear] = useState('')
  const [filterFarmer, setFilterFarmer] = useState('')

  const years = [...new Set(ledgerEntries.map(e => e.date.substring(0, 4)))].sort()

  const filtered = ledgerEntries.filter(e => {
    const matchYear = !filterYear || e.date.startsWith(filterYear)
    const matchFarmer = !filterFarmer || e.farmerId === filterFarmer
    return matchYear && matchFarmer
  })

  // Monthly summary
  const monthly = useMemo(() => {
    const map: Record<string, { month: string; income: number; expenses: number; advances: number }> = {}
    filtered.forEach(e => {
      const m = e.date.substring(0, 7)
      if (!map[m]) map[m] = { month: m, income: 0, expenses: 0, advances: 0 }
      if (e.type === 'income') map[m].income += e.amount
      else if (e.type === 'expense') map[m].expenses += e.amount
      else map[m].advances += e.amount
    })
    return Object.values(map).sort((a, b) => a.month.localeCompare(b.month)).map(r => ({
      ...r,
      label: new Date(r.month + '-01').toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
      net: r.income - r.expenses - r.advances
    }))
  }, [filtered])

  // Category breakdown
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.filter(e => e.type === 'expense').forEach(e => {
      const cat = EXPENSE_CATEGORIES.find(c => c.value === e.category)?.label || e.category
      map[cat] = (map[cat] || 0) + e.amount
    })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }, [filtered])

  // Farmer comparison
  const farmerData = useMemo(() => {
    return farmers.map(f => {
      const fEntries = filtered.filter(e => e.farmerId === f.id)
      const income = fEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
      const expenses = fEntries.filter(e => e.type !== 'income').reduce((s, e) => s + e.amount, 0)
      return { name: f.name, income, expenses, net: income - expenses }
    }).filter(d => d.income + d.expenses > 0)
  }, [farmers, filtered])

  const totalIncome = filtered.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
  const totalExpenses = filtered.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
  const totalAdvances = filtered.filter(e => e.type === 'advance').reduce((s, e) => s + e.amount, 0)
  const netPL = totalIncome - totalExpenses - totalAdvances

  function handlePrint() { window.print() }

  function handleExportPDF() {
    window.print()
  }

  const farmerOptions = [{ value: '', label: 'All Farmers' }, ...farmers.map(f => ({ value: f.id, label: f.name }))]

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Reports"
        subtitle="Analytics and financial reports"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}><Printer size={15} /> Print</Button>
            <Button variant="outline" size="sm" onClick={handleExportPDF}><FileDown size={15} /> Export PDF</Button>
          </div>
        }
      />

      {/* Filters */}
      <div className="flex gap-3 flex-wrap no-print">
        <select value={filterYear} onChange={e => setFilterYear(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          <option value="">All Years</option>
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <select value={filterFarmer} onChange={e => setFilterFarmer(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500">
          {farmerOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {(filterYear || filterFarmer) && (
          <button onClick={() => { setFilterYear(''); setFilterFarmer('') }} className="text-sm text-red-500 hover:underline">Clear</button>
        )}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Income', value: totalIncome, color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Total Expenses', value: totalExpenses, color: 'text-red-500', bg: 'bg-red-50' },
          { label: 'Cash Advances', value: totalAdvances, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Net P&L', value: netPL, color: netPL >= 0 ? 'text-green-700' : 'text-red-600', bg: netPL >= 0 ? 'bg-green-50' : 'bg-red-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-xl p-4 border border-slate-200`}>
            <p className="text-xs text-slate-500 font-medium">{s.label}</p>
            <p className={`text-xl font-bold mt-1 ${s.color}`}>{formatCurrency(s.value)}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Line Chart */}
        <Card>
          <CardHeader><h3 className="font-semibold text-slate-700">Monthly Trend</h3></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Line type="monotone" dataKey="income" name="Income" stroke="#16a34a" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="net" name="Net" stroke="#2563eb" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Pie */}
        <Card>
          <CardHeader><h3 className="font-semibold text-slate-700">Expense Distribution</h3></CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-slate-400 py-10">No expense data</p>}
          </CardContent>
        </Card>
      </div>

      {/* Farmer Comparison */}
      {farmerData.length > 0 && (
        <Card>
          <CardHeader><h3 className="font-semibold text-slate-700">Farmer-wise Comparison</h3></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={farmerData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Farmer Summary Table */}
      <Card>
        <CardHeader><h3 className="font-semibold text-slate-700">Farmer-wise Summary</h3></CardHeader>
        <CardContent className="p-0">
          <table className="w-full data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Farmer</th>
                <th>Village</th>
                <th>Crop</th>
                <th className="text-right">Income</th>
                <th className="text-right">Expenses</th>
                <th className="text-right">Advances</th>
                <th className="text-right">Net Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {farmers.map((farmer, idx) => {
                const b = getFarmerBalance(farmer.id)
                return (
                  <tr key={farmer.id}>
                    <td className="text-slate-400">{idx + 1}</td>
                    <td className="font-medium">{farmer.name}</td>
                    <td>{farmer.village}</td>
                    <td>{farmer.cropType}</td>
                    <td className="text-right text-green-600">{formatCurrency(b.totalIncome)}</td>
                    <td className="text-right text-red-500">{formatCurrency(b.totalExpenses)}</td>
                    <td className="text-right text-amber-600">{formatCurrency(b.totalAdvances)}</td>
                    <td className={`text-right font-bold ${b.netBalance >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                      {formatCurrency(b.netBalance)}
                    </td>
                    <td><Badge variant={b.netBalance >= 0 ? 'success' : 'danger'}>{b.netBalance >= 0 ? 'Profit' : 'Loss'}</Badge></td>
                  </tr>
                )
              })}
              <tr className="bg-slate-50 font-bold border-t-2 border-slate-300">
                <td colSpan={4} className="pr-4 text-right">TOTAL</td>
                <td className="text-right text-green-700">{formatCurrency(totalIncome)}</td>
                <td className="text-right text-red-600">{formatCurrency(totalExpenses)}</td>
                <td className="text-right text-amber-700">{formatCurrency(totalAdvances)}</td>
                <td className={`text-right ${netPL >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatCurrency(netPL)}</td>
                <td><Badge variant={netPL >= 0 ? 'success' : 'danger'}>{netPL >= 0 ? 'Profit' : 'Loss'}</Badge></td>
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
