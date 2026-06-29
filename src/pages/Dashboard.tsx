import { useERP } from '@/context/ERPContext'
import { formatCurrency } from '@/lib/utils'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, TrendingDown, TrendingUp, Wallet, BookOpen, ArrowRight } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { useNavigate } from 'react-router-dom'
import { formatDate } from '@/lib/utils'

const COLORS = ['#16a34a', '#2563eb', '#d97706', '#dc2626', '#7c3aed', '#0891b2']

export function Dashboard() {
  const { farmers, ledgerEntries, getFarmerBalance } = useERP()
  const navigate = useNavigate()

  const totalExpenses = ledgerEntries.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0)
  const totalIncome = ledgerEntries.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0)
  const totalAdvances = ledgerEntries.filter(e => e.type === 'advance').reduce((s, e) => s + e.amount, 0)
  const netPL = totalIncome - totalExpenses - totalAdvances

  const activeFarmers = farmers.filter(f => f.isActive).length

  // Month-wise chart data
  const monthlyData: Record<string, { month: string; income: number; expenses: number }> = {}
  ledgerEntries.forEach(e => {
    const key = e.date.substring(0, 7)
    if (!monthlyData[key]) {
      monthlyData[key] = { month: key, income: 0, expenses: 0 }
    }
    if (e.type === 'income') monthlyData[key].income += e.amount
    else monthlyData[key].expenses += e.amount + (e.type === 'advance' ? e.amount : 0)
  })
  const chartData = Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month)).slice(-6).map(d => ({
    ...d,
    month: new Date(d.month + '-01').toLocaleString('en-IN', { month: 'short', year: '2-digit' })
  }))

  // Category breakdown for pie
  const catData: Record<string, number> = {}
  ledgerEntries.filter(e => e.type === 'expense').forEach(e => {
    catData[e.category] = (catData[e.category] || 0) + e.amount
  })
  const pieData = Object.entries(catData).map(([name, value]) => ({ name, value }))

  // Recent transactions
  const recent = [...ledgerEntries]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8)

  // Farmers with highest outstanding
  const farmerStats = farmers.map(f => ({ farmer: f, balance: getFarmerBalance(f.id) }))
    .sort((a, b) => a.balance.netBalance - b.balance.netBalance)
    .slice(0, 5)

  return (
    <div className="p-6 space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Overview as of ${formatDate(new Date())}`}
      />

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Farmers"
          value={activeFarmers}
          subtitle={`${farmers.length} total registered`}
          icon={<Users size={22} />}
          color="green"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(totalExpenses)}
          subtitle="All categories"
          icon={<TrendingDown size={22} />}
          color="red"
        />
        <StatCard
          title="Total Income"
          value={formatCurrency(totalIncome)}
          subtitle="Crop sales"
          icon={<TrendingUp size={22} />}
          color="blue"
        />
        <StatCard
          title="Net P&L"
          value={formatCurrency(netPL)}
          subtitle={`Advances: ${formatCurrency(totalAdvances)}`}
          icon={<Wallet size={22} />}
          color={netPL >= 0 ? 'green' : 'red'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Chart */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-slate-700">Monthly Income vs Expenses</h3>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill="#16a34a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Expense Breakdown Pie */}
        <Card>
          <CardHeader>
            <h3 className="font-semibold text-slate-700">Expense Category Breakdown</h3>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {pieData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-700">Recent Transactions</h3>
              <button onClick={() => navigate('/ledger')} className="text-xs text-green-600 hover:underline flex items-center gap-1">
                View all <ArrowRight size={12} />
              </button>
            </div>
          </CardHeader>
          <div className="divide-y divide-slate-100">
            {recent.map(entry => {
              const farmer = farmers.find(f => f.id === entry.farmerId)
              return (
                <div key={entry.id} className="flex items-center justify-between px-5 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${entry.type === 'income' ? 'bg-green-500' : entry.type === 'advance' ? 'bg-amber-500' : 'bg-red-400'}`} />
                    <div>
                      <p className="text-sm font-medium text-slate-700 truncate max-w-[160px]">{entry.description}</p>
                      <p className="text-xs text-slate-400">{farmer?.name} · {formatDate(entry.date)}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-semibold ${entry.type === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                    {entry.type === 'income' ? '+' : '-'}{formatCurrency(entry.amount)}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Farmer Balances */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-slate-700">Farmer Balances</h3>
              <button onClick={() => navigate('/ledger')} className="text-xs text-green-600 hover:underline flex items-center gap-1">
                Open Ledger <BookOpen size={12} />
              </button>
            </div>
          </CardHeader>
          <div className="divide-y divide-slate-100">
            {farmerStats.map(({ farmer, balance }) => (
              <div
                key={farmer.id}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 cursor-pointer"
                onClick={() => navigate(`/ledger/${farmer.id}`)}
              >
                <div>
                  <p className="text-sm font-medium text-slate-700">{farmer.name}</p>
                  <p className="text-xs text-slate-400">{farmer.village} · {farmer.cropType}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${balance.netBalance >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {formatCurrency(balance.netBalance)}
                  </p>
                  <Badge variant={balance.netBalance >= 0 ? 'success' : 'danger'} className="text-[10px]">
                    {balance.netBalance >= 0 ? 'Profit' : 'Loss'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
