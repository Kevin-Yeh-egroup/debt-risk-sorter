export interface Debt {
  id: string
  debtor: string // 債務人
  creditor: string // 債權人
  totalAmount: number // 債務總額
  actualAmount?: number // 實拿金額
  borrowReason: string // 借錢原因
  borrowDate: string // 債務時間
  interestRate: number // 利率
  paymentFrequency: string // 還款頻率
  paymentAmount: number // 每期還款金額
  paymentStatus: string // 還款狀況
  remainingAmount: number // 剩餘金額
  remainingPeriods?: number // 剩餘期數
  gracePeriods?: number // 寬限期期數
  calculatedAPR?: number // 計算出的APR
  riskLevel?: "low" | "medium" | "high" // 風險等級
}

export interface CalculationResult {
  simpleInterest: number
  apr: number
  totalCost: number
  remainingPeriods?: number
}
