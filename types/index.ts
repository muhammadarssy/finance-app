/* ====================== AUTH ====================== */
export interface LoginPayload { email: string; password: string }
export interface RegisterPayload { name: string; email: string; password: string }
export interface AuthResponse { user: User; token: string }

/* ====================== USER ====================== */
export interface User {
  id: string; name: string; email: string
  defaultCurrency: string; timezone: string; createdAt: string
}

/* ====================== ACCOUNT ====================== */
export type AccountType = 'CASH' | 'BANK' | 'EWALLET' | 'INVESTMENT'
export interface Account {
  id: string; name: string; type: AccountType; currency: string
  currentBalance: string; startingBalance: string; isArchived: boolean; createdAt: string
}

/* ====================== CATEGORY ====================== */
export type CategoryType = 'INCOME' | 'EXPENSE'
export interface Category {
  id: string; name: string; type: CategoryType; icon?: string; color?: string
  parentId?: string; isArchived: boolean; children?: Category[]
}

/* ====================== TAG ====================== */
export interface Tag { id: string; name: string; color?: string }

/* ====================== TRANSACTION ====================== */
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER'
export interface Transaction {
  id: string; type: TransactionType; description: string; amount: string
  occurredAt: string; accountId?: string; fromAccountId?: string; toAccountId?: string
  categoryId?: string; notes?: string; tagIds?: string[]
  account?: Account; fromAccount?: Account; toAccount?: Account
  category?: Category; tags?: Tag[]; createdAt: string
  splits?: TransactionSplitItem[]
}
export interface TransactionFilters {
  type?: TransactionType; accountId?: string; categoryId?: string; tagId?: string
  from?: string; to?: string; q?: string; sort?: string; page?: number; limit?: number
}

/* ====================== BUDGET ====================== */
export interface BudgetItem {
  categoryId: string
  limitAmount: number
  spent: number
  percentUsed: number
  remaining: number
  category?: { id: string; name: string; icon?: string | null; color?: string | null } | null
}
export interface Budget {
  id: string | null
  month: number
  year: number
  totalLimit?: number | null
  totalSpent: number
  totalRemaining: number
  totalPercent: number
  items: BudgetItem[]
}

/* ====================== BILL ====================== */
export type BillStatus = 'PAID' | 'UNPAID'
export interface Bill {
  id: string; name: string; amount: string; dueDate: string
  status: BillStatus; categoryId?: string; accountId?: string
  category?: Category; account?: Account
}

/* ====================== RECURRING ====================== */
export type RecurringSchedule = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
export interface RecurringRule {
  id: string; name: string; type: TransactionType; amount: string
  schedule: RecurringSchedule; scheduleValue: string; isActive: boolean
  accountId: string; categoryId?: string; account?: Account; category?: Category
  lastRunAt?: string; nextRunAt?: string
}

/* ====================== INVESTMENT ====================== */
export type AssetType = 'STOCK' | 'CRYPTO' | 'GOLD' | 'FUND' | 'OTHER'
export interface InvestAsset {
  id: string; name: string; symbol: string; assetType: AssetType; currency: string
  currentPrice?: string
}
export type InvestTxnType = 'BUY' | 'SELL' | 'DIVIDEND' | 'FEE' | 'DEPOSIT' | 'WITHDRAW'
export interface InvestTransaction {
  id: string; type: InvestTxnType; assetId?: string; occurredAt: string
  units?: string; pricePerUnit?: string; grossAmount?: string
  feeAmount?: string; taxAmount?: string; netAmount?: string
  currency?: string; exchangeRate?: string; amountInBaseCurrency?: string
  cashAccountId?: string; note?: string; asset?: InvestAsset; cashAccount?: Account
}
export interface Holding {
  id: string; assetId: string; asset: InvestAsset
  unitsTotal: string; avgBuyPrice: string; costBasis: number; updatedAt: string
}
export interface PortfolioSummary {
  totalValue: string; totalCostBasis: string
  unrealizedPL: string; realizedPL: string
  allocation: { assetType: string; value: string }[]
  allocationByCurrency: { currency: string; value: string }[]
  note: string
}
export interface WatchlistItem { id: string; assetId: string; asset: InvestAsset }
export interface PriceAlert {
  id: string; assetId: string; condition: 'ABOVE' | 'BELOW'; targetPrice: string
  isActive: boolean; asset: InvestAsset
}

/* ====================== DEBT ====================== */
export type DebtType = 'DEBT' | 'RECEIVABLE'
export type DebtStatus = 'OPEN' | 'CLOSED'
export interface Debt {
  id: string; type: DebtType; personName: string; amountTotal: string
  amountRemaining: string; dueDate?: string; status: DebtStatus
  payments?: DebtPayment[]
}
export interface DebtPayment {
  id: string; amountPaid: string; paidAt: string; transactionId?: string
}

/* ====================== REPORTS ====================== */
export interface MonthlyFinanceSummary {
  month: number; year: number; totalIncome: string; totalExpense: string
  netSaving: string; savingRate: number; topExpenseCategories: { category: Category; amount: string }[]
}
export interface NetWorthTimelinePoint { period: string; netWorth: string }
export interface NetWorthReport {
  from: string; to: string; interval: string
  timeline: NetWorthTimelinePoint[]
  current: { accountBalances: string; investmentValue: string; netWorth: string }
}

/* ====================== DIVIDEND ====================== */
export interface DividendByAsset {
  assetId: string; assetName: string; assetSymbol: string; total: string; count: number
}
export interface DividendTransaction {
  id: string; assetId: string; assetName: string; assetSymbol: string
  amount: string; currency?: string; occurredAt: string; note?: string
}
export interface DividendSummary {
  total: string; count: number
  byAsset: DividendByAsset[]
  transactions: DividendTransaction[]
}

/* ====================== SPLIT TRANSACTION ====================== */
export interface TransactionSplitItem {
  id: string; categoryId?: string; category?: Category; amount: string; note?: string
}

/* ====================== GOALS ====================== */
export interface Goal {
  id: string; name: string; icon?: string; color?: string
  targetAmount: string; savedAmount: string; currency: string
  deadline?: string; isCompleted: boolean
  accountId?: string; account?: Account
  progressPercent: number; remaining: string
  createdAt: string; updatedAt: string
}

/* ====================== HEALTH SCORE ====================== */
export interface HealthScoreComponent {
  score: number; value: number; label: string
}
export interface HealthScoreResult {
  score: number
  grade: 'A' | 'B' | 'C' | 'D' | 'F'
  components: {
    savingRate: HealthScoreComponent
    emergencyFund: HealthScoreComponent
    debtRatio: HealthScoreComponent
    budgetAdherence: HealthScoreComponent
  }
  tips: string[]
}

/* ====================== NOTIFICATIONS ====================== */
export type NotificationSeverity = 'info' | 'warning' | 'danger'
export type NotificationType =
  | 'bill_overdue' | 'bill_due_soon'
  | 'budget_warning' | 'budget_exceeded'
  | 'debt_overdue' | 'debt_due_soon'
  | 'recurring_missed' | 'price_alert_triggered'
export interface Notification {
  key: string
  type: NotificationType
  severity: NotificationSeverity
  title: string
  message: string
  isRead: boolean
  createdAt: string
  referenceId?: string
  referenceType?: string
}
export interface NotificationsResponse {
  notifications: Notification[]
  unreadCount: number
}

/* ====================== API RESPONSE ====================== */
export interface ApiResponse<T> { success: boolean; data: T; message?: string }

/** Struktur paginated dari backend: { data: { transactions: [...], pagination: {...} } } */
export interface Pagination { page: number; limit: number; total: number; totalPages: number }
export interface TransactionsListResponse {
  transactions: Transaction[]; pagination: Pagination
}
export interface InvestTransactionsListResponse {
  transactions: InvestTransaction[]; pagination: Pagination
}
