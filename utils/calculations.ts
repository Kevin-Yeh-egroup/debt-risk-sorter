import type { Debt } from "../types/debt"

interface CalculationResult {
  simpleInterest: number
  apr: number
  totalCost: number
  remainingPeriods?: number
}

export function calculateInterest(debt: Debt): CalculationResult {
  const {
    totalAmount,
    interestRate,
    borrowDate,
    paymentAmount,
    paymentStatus,
    remainingAmount,
    paymentFrequency,
    gracePeriods,
  } = debt

  // 計算借款期間（年）
  const borrowYear = new Date(borrowDate).getFullYear()
  const currentYear = new Date().getFullYear()
  const period = Math.max(currentYear - borrowYear, 1)

  // 單利計算
  const simpleInterest = totalAmount + totalAmount * (interestRate / 100) * period

  // 根據還款頻率計算年度還款次數
  let paymentsPerYear = 12 // 預設月繳
  switch (paymentFrequency) {
    case "日繳":
      paymentsPerYear = 365
      break
    case "週繳":
      paymentsPerYear = 52
      break
    case "雙週繳":
      paymentsPerYear = 26
      break
    case "月繳":
      paymentsPerYear = 12
      break
    case "季繳":
      paymentsPerYear = 4
      break
    case "半年繳":
      paymentsPerYear = 2
      break
    case "年繳":
      paymentsPerYear = 1
      break
  }

  // APR計算 - 考慮寬限期
  let totalInterest = 0
  let totalPeriods = 0

  if (paymentStatus === "本息償還") {
    // 根據還款頻率估算總期數
    const estimatedYears = totalAmount / (paymentAmount * paymentsPerYear)
    totalPeriods = Math.ceil(estimatedYears * paymentsPerYear)
    totalInterest = paymentAmount * totalPeriods - totalAmount
  } else if (paymentStatus === "只還息") {
    totalPeriods = paymentsPerYear // 假設一年
    totalInterest = paymentAmount * totalPeriods
  } else if (paymentStatus === "寬限期" && gracePeriods) {
    // 寬限期計算：寬限期只還息 + 剩餘期間本息償還
    const graceInterest = paymentAmount * gracePeriods // 寬限期利息
    const remainingPeriods = Math.max(paymentsPerYear - gracePeriods, 1) // 剩餘本息償還期數
    const principalPayment = paymentAmount * remainingPeriods // 本息償還總額

    totalPeriods = gracePeriods + remainingPeriods
    totalInterest = graceInterest + principalPayment - totalAmount
  }

  const totalCost = totalInterest
  const averageYearlyCost = totalCost / Math.max(period, 1)
  const apr = totalAmount > 0 ? (averageYearlyCost / totalAmount) * 100 : 0

  // 計算剩餘還款期數
  let remainingPeriods
  if (paymentStatus === "本息償還" && paymentAmount > 0) {
    // 根據還款頻率調整計算
    remainingPeriods = Math.ceil(remainingAmount / paymentAmount)
  } else if (paymentStatus === "寬限期" && gracePeriods && paymentAmount > 0) {
    // 寬限期情況下的剩餘期數計算
    const principalRemaining = remainingAmount
    const principalPaymentPerPeriod = paymentAmount // 假設寬限期後每期還本息
    remainingPeriods = Math.ceil(principalRemaining / principalPaymentPerPeriod)
  }

  return {
    simpleInterest,
    apr,
    totalCost,
    remainingPeriods,
  }
}

export function assessRiskLevel(creditor: string): "low" | "medium" | "high" {
  const lowRiskKeywords = ["親友", "信用卡", "銀行信貸", "預支薪水", "保險借款"]
  const mediumRiskKeywords = [
    "應付帳務",
    "銀行債務",
    "融資借款",
    "先買後付",
    "二胎",
    "強制執行",
    "政府", // 政府欠款調整為中風險
    "延遲繳納",
    "稅務",
    "罰款",
    "民間借款", // 民間借款調整為中風險
  ]
  // 高風險關鍵字
  const highRiskKeywords = ["融資貸款", "當鋪", "小額借款", "高利貸", "地下錢莊", "當鋪業"]

  const creditorLower = creditor.toLowerCase()

  // 優先檢查高風險關鍵字
  if (highRiskKeywords.some((keyword) => creditorLower.includes(keyword))) {
    return "high"
  }
  
  // 再檢查中風險關鍵字
  if (mediumRiskKeywords.some((keyword) => creditorLower.includes(keyword))) {
    return "medium"
  }
  
  // 預設為低風險
  return "low"
}

export function checkLegalInterestRate(creditor: string, interestRate: number): string | null {
  const creditorLower = creditor.toLowerCase()

  if (creditorLower.includes("當鋪") && interestRate > 30) {
    return "當鋪業法規定年利率上限為30%"
  }
  if (creditorLower.includes("銀行") && interestRate > 15) {
    return "銀行法規定年利率上限為15%"
  }
  if (interestRate > 16) {
    return "民法規定年利率上限為16%"
  }

  return null
}

// 新增期數驗證輔助函數
export function validatePeriodsLogic(
  paymentPeriods: number,
  remainingPeriods: number,
  gracePeriods: number,
  paymentStatus: string,
): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  // 基本驗證
  if (remainingPeriods < 0) {
    errors.push("剩餘期數不能為負數")
  }

  if (gracePeriods < 0) {
    errors.push("寬限期期數不能為負數")
  }

  // 寬限期邏輯驗證
  if (paymentStatus === "寬限期") {
    if (gracePeriods === 0) {
      errors.push("選擇寬限期時必須輸入寬限期期數")
    }

    const totalPeriods = paymentPeriods + remainingPeriods
    if (gracePeriods > totalPeriods && totalPeriods > 0) {
      errors.push(`寬限期期數不能超過總期數 (${totalPeriods})`)
    }
  }

  // 合理性檢查
  const totalPeriods = paymentPeriods + remainingPeriods
  if (totalPeriods > 1200) {
    // 超過100年
    errors.push("總期數過長，請檢查輸入是否正確")
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

// 新增彈性期數計算函數
export function calculateFlexiblePeriods(
  totalPeriods: number,
  remainingPeriods: number,
  borrowDate?: string,
  paymentFrequency?: string
): { paymentPeriods: number; isValid: boolean; message: string } {
  
  // 如果知道總期數和剩餘期數，可以直接計算繳納期數
  if (totalPeriods > 0 && remainingPeriods >= 0) {
    const calculatedPaymentPeriods = totalPeriods - remainingPeriods
    if (calculatedPaymentPeriods >= 0) {
      return {
        paymentPeriods: calculatedPaymentPeriods,
        isValid: true,
        message: `根據總期數 ${totalPeriods} 和剩餘期數 ${remainingPeriods} 計算得出繳納期數 ${calculatedPaymentPeriods}`
      }
    }
  }

  // 如果有借款時間和還款頻率，可以根據時間計算
  if (borrowDate && paymentFrequency) {
    const borrowDateObj = new Date(borrowDate)
    const currentDate = new Date()
    const diffTime = Math.abs(currentDate.getTime() - borrowDateObj.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    let periods = 0
    switch (paymentFrequency) {
      case "日繳":
        periods = diffDays
        break
      case "週繳":
        periods = Math.ceil(diffDays / 7)
        break
      case "雙週繳":
        periods = Math.ceil(diffDays / 14)
        break
      case "月繳":
        periods = Math.ceil(diffDays / 30)
        break
      case "季繳":
        periods = Math.ceil(diffDays / 90)
        break
      case "半年繳":
        periods = Math.ceil(diffDays / 180)
        break
      case "年繳":
        periods = Math.ceil(diffDays / 365)
        break
    }
    
    return {
      paymentPeriods: Math.max(periods, 1),
      isValid: true,
      message: `根據借款時間 ${borrowDate} 和還款頻率 ${paymentFrequency} 計算得出繳納期數 ${Math.max(periods, 1)}`
    }
  }

  return {
    paymentPeriods: 0,
    isValid: false,
    message: "無法計算繳納期數，請提供更多資訊"
  }
}
