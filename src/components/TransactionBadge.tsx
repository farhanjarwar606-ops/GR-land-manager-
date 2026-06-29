import { Badge } from '@/components/ui/badge'
import { EXPENSE_CATEGORIES } from '@/lib/utils'

interface TransactionBadgeProps {
  type: 'expense' | 'income' | 'advance'
  category?: string
}

export function TransactionBadge({ type, category }: TransactionBadgeProps) {
  if (type === 'income') return <Badge variant="success">Income</Badge>
  if (type === 'advance') return <Badge variant="warning">Advance</Badge>
  const cat = EXPENSE_CATEGORIES.find(c => c.value === category)
  return <Badge variant="info">{cat?.label || 'Expense'}</Badge>
}
