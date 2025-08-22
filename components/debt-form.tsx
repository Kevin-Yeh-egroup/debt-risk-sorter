"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Calculator, CheckCircle, AlertCircle, AlertTriangle } from "lucide-react"
import type { Debt } from "../types/debt"
import FormulaDialog from "./formula-dialog"

interface DebtFormProps {
  onAddDebt: (debt: Debt) => void
}

interface ValidationErrors {
  remainingPeriods?: string
  gracePeriods?: string
  general?: string
}

const creditorCategories = ["金融借款", "民間借款", "政府欠款", "保險借款"]

const defaultReasons = ["生活費用", "醫療費用", "教育費用", "投資", "創業", "房屋裝修", "車輛購買", "緊急支出", "其他"]
const paymentFrequencies = ["日繳", "週繳", "雙週繳", "月繳", "季繳", "半年繳", "年繳"]
const paymentStatuses = ["本息償還", "只還息", "寬限期", "未還"]

export default function DebtForm({ onAddDebt }: DebtFormProps) {
  const [formData, setFormData] = useState({
    debtor: "",
    creditorCategory: "",
    creditorName: "",
    totalAmount: "",
    actualAmount: "",
    borrowReason: "",
    customBorrowReason: "",
    borrowDate: "",
    paymentFrequency: "",
    paymentStatus: "",
    paymentAmount: "",
    remainingAmount: "",
    remainingPeriods: "", // 剩餘期數
    gracePeriods: "", // 寬限期期數
    // 自動計算欄位
    paymentPeriods: "",
    interestRate: "",
  })

  const [showSuccess, setShowSuccess] = useState(false)
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({})

  // 驗證期數邏輯
  const validatePeriods = (
    paymentPeriods: string,
    remainingPeriods: string,
    gracePeriods: string,
    paymentStatus: string,
  ): ValidationErrors => {
    const errors: ValidationErrors = {}
    const paid = Number.parseInt(paymentPeriods) || 0
    const remaining = Number.parseInt(remainingPeriods) || 0
    const grace = Number.parseInt(gracePeriods) || 0

    // 基本驗證：期數不能為負數
    if (remaining < 0) {
      errors.remainingPeriods = "剩餘期數不能為負數"
    }

    if (grace < 0) {
      errors.gracePeriods = "寬限期期數不能為負數"
    }

    // 寬限期相關驗證
    if (paymentStatus === "寬限期") {
      if (grace === 0) {
        errors.gracePeriods = "選擇寬限期時必須輸入寬限期期數"
      }

      // 寬限期不能超過總期數
      const totalPeriods = paid + remaining
      if (grace > totalPeriods && totalPeriods > 0) {
        errors.gracePeriods = `寬限期期數 (${grace}) 不能超過總期數 (${totalPeriods})`
      }

      // 如果寬限期期數等於或接近總期數，給予警告
      if (grace >= totalPeriods * 0.8 && totalPeriods > 0) {
        errors.general = "注意：寬限期期數接近總期數，請確認是否合理"
      }
    }

    // 邏輯合理性檢查
    if (paid > 0 && remaining > 0) {
      const totalPeriods = paid + remaining
      if (totalPeriods > 1200) {
        // 超過100年的還款期
        errors.general = "總期數過長，請檢查輸入是否正確"
      }
    }

    // 剩餘期數與剩餘金額的合理性檢查
    const remainingAmount = Number.parseFloat(formData.remainingAmount) || 0
    const paymentAmount = Number.parseFloat(formData.paymentAmount) || 0

    if (remaining > 0 && remainingAmount > 0 && paymentAmount > 0) {
      const estimatedPeriods = Math.ceil(remainingAmount / paymentAmount)
      const difference = Math.abs(remaining - estimatedPeriods)

      if (difference > estimatedPeriods * 0.5) {
        errors.remainingPeriods = `根據剩餘金額和每期還款金額，預估剩餘期數約為 ${estimatedPeriods} 期，請檢查輸入`
      }
    }

    return errors
  }

  // 自動計算繳納期數
  const calculatePeriods = (borrowDate: string, paymentStatus: string, paymentFrequency: string) => {
    if (!borrowDate || !paymentStatus || !paymentFrequency) return ""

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
    return Math.max(periods, 1).toString()
  }

  // 改進的利率計算邏輯
  const calculateInterestRate = (
    actualAmount: string,
    paymentAmount: string,
    paymentFrequency: string,
    remainingPeriods: string,
    paymentPeriods: string,
    gracePeriods: string,
    paymentStatus: string,
  ) => {
    const actual = Number.parseFloat(actualAmount) || 0
    const payment = Number.parseFloat(paymentAmount) || 0
    const remaining = Number.parseInt(remainingPeriods) || 0
    const periods = Number.parseInt(paymentPeriods) || 0
    const grace = Number.parseInt(gracePeriods) || 0

    if (!actual || !payment || !paymentFrequency) return ""

    // 優先使用剩餘期數+繳納期數計算總期數
    let totalPeriods = 0
    if (remaining > 0 && periods > 0) {
      totalPeriods = remaining + periods
    } else if (periods > 0) {
      totalPeriods = periods
    } else {
      return ""
    }

    // 考慮寬限期的計算
    const effectivePeriods = totalPeriods
    let totalPayment = payment * totalPeriods

    if (paymentStatus === "寬限期" && grace > 0) {
      // 寬限期內只還息，本金償還期數減少
      const principalPeriods = totalPeriods - grace
      if (principalPeriods > 0) {
        // 寬限期的利息 + 本金償還期的本息
        const gracePeriodInterest =
          ((actual * (Number.parseFloat(formData.interestRate) || 0)) / 100 / getPaymentsPerYear(paymentFrequency)) *
          grace
        totalPayment = gracePeriodInterest + payment * principalPeriods
      }
    }

    const totalInterest = totalPayment - actual
    const paymentsPerYear = getPaymentsPerYear(paymentFrequency)
    const years = effectivePeriods / paymentsPerYear

    const estimatedRate = years > 0 ? (totalInterest / actual / years) * 100 : 0

    return Math.max(estimatedRate, 0).toFixed(2)
  }

  const getPaymentsPerYear = (frequency: string) => {
    switch (frequency) {
      case "日繳":
        return 365
      case "週繳":
        return 52
      case "雙週繳":
        return 26
      case "月繳":
        return 12
      case "季繳":
        return 4
      case "半年繳":
        return 2
      case "年繳":
        return 1
      default:
        return 12
    }
  }

  // 當債務時間、還款狀況或還款頻率變更時自動計算期數
  useEffect(() => {
    if (formData.borrowDate && formData.paymentStatus && formData.paymentFrequency) {
      const periods = calculatePeriods(formData.borrowDate, formData.paymentStatus, formData.paymentFrequency)
      setFormData((prev) => ({ ...prev, paymentPeriods: periods }))
    } else {
      setFormData((prev) => ({ ...prev, paymentPeriods: "" }))
    }
  }, [formData.borrowDate, formData.paymentStatus, formData.paymentFrequency])

  // 當計算相關欄位變更時自動計算利率
  useEffect(() => {
    if (formData.actualAmount && formData.paymentAmount && formData.paymentFrequency) {
      const rate = calculateInterestRate(
        formData.actualAmount,
        formData.paymentAmount,
        formData.paymentFrequency,
        formData.remainingPeriods,
        formData.paymentPeriods,
        formData.gracePeriods,
        formData.paymentStatus,
      )
      setFormData((prev) => ({ ...prev, interestRate: rate }))
    } else {
      setFormData((prev) => ({ ...prev, interestRate: "" }))
    }
  }, [
    formData.actualAmount,
    formData.paymentAmount,
    formData.paymentFrequency,
    formData.remainingPeriods,
    formData.paymentPeriods,
    formData.gracePeriods,
    formData.paymentStatus,
  ])

  // 當還款狀況不是寬限期時，清空寬限期期數
  useEffect(() => {
    if (formData.paymentStatus !== "寬限期") {
      setFormData((prev) => ({ ...prev, gracePeriods: "" }))
    }
  }, [formData.paymentStatus])

  // 驗證期數邏輯
  useEffect(() => {
    const errors = validatePeriods(
      formData.paymentPeriods,
      formData.remainingPeriods,
      formData.gracePeriods,
      formData.paymentStatus,
    )
    setValidationErrors(errors)
  }, [
    formData.paymentPeriods,
    formData.remainingPeriods,
    formData.gracePeriods,
    formData.paymentStatus,
    formData.remainingAmount,
    formData.paymentAmount,
  ])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // 檢查是否有驗證錯誤
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    const finalBorrowReason = formData.borrowReason === "其他" ? formData.customBorrowReason : formData.borrowReason
    const finalCreditor = formData.creditorName
      ? `${formData.creditorCategory} - ${formData.creditorName}`
      : formData.creditorCategory

    const debt: Debt = {
      id: Date.now().toString(),
      debtor: formData.debtor,
      creditor: finalCreditor,
      totalAmount: Number.parseFloat(formData.totalAmount) || 0,
      actualAmount: Number.parseFloat(formData.actualAmount) || undefined,
      borrowReason: finalBorrowReason,
      borrowDate: formData.borrowDate,
      interestRate: Number.parseFloat(formData.interestRate) || 0,
      paymentFrequency: formData.paymentFrequency,
      paymentAmount: Number.parseFloat(formData.paymentAmount) || 0,
      paymentStatus: formData.paymentStatus,
      remainingAmount: Number.parseFloat(formData.remainingAmount) || 0,
      remainingPeriods: Number.parseInt(formData.remainingPeriods) || undefined,
      gracePeriods:
        formData.paymentStatus === "寬限期" ? Number.parseInt(formData.gracePeriods) || undefined : undefined,
    }

    onAddDebt(debt)

    // 顯示成功訊息
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 3000)

    // 重置表單
    setFormData({
      debtor: "",
      creditorCategory: "",
      creditorName: "",
      totalAmount: "",
      actualAmount: "",
      borrowReason: "",
      customBorrowReason: "",
      borrowDate: "",
      paymentFrequency: "",
      paymentStatus: "",
      paymentAmount: "",
      remainingAmount: "",
      remainingPeriods: "",
      gracePeriods: "",
      paymentPeriods: "",
      interestRate: "",
    })
    setValidationErrors({})
  }

  const hasErrors = Object.keys(validationErrors).length > 0

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>新增債務資料</CardTitle>
        <CardDescription>請填入完整的債務資訊</CardDescription>
      </CardHeader>
      <CardContent>
        {/* 成功提示 */}
        {showSuccess && (
          <Alert className="mb-4 border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">債務資料新增成功，已存入債務列表！</AlertDescription>
          </Alert>
        )}

        {/* 利率計算提示 */}
        <Alert className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>利率試算說明：</strong>
            填入標有 <Calculator className="inline h-3 w-3 text-blue-600" />{" "}
            記號的欄位後，系統會自動試算年利率和繳納期數
          </AlertDescription>
        </Alert>

        {/* 驗證錯誤提示 */}
        {hasErrors && (
          <Alert className="mb-4 border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              <strong>輸入驗證錯誤：</strong>
              <ul className="mt-1 space-y-1">
                {validationErrors.remainingPeriods && <li>• {validationErrors.remainingPeriods}</li>}
                {validationErrors.gracePeriods && <li>• {validationErrors.gracePeriods}</li>}
                {validationErrors.general && <li>• {validationErrors.general}</li>}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-4">
          {/* 第一行 */}
          <div className="space-y-2">
            <Label htmlFor="debtor">債務人（誰欠錢）</Label>
            <Input
              id="debtor"
              value={formData.debtor}
              onChange={(e) => setFormData({ ...formData, debtor: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="creditorCategory">債權人類別</Label>
            <Select
              value={formData.creditorCategory}
              onValueChange={(value) => setFormData({ ...formData, creditorCategory: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="選擇債權人類別" />
              </SelectTrigger>
              <SelectContent>
                {creditorCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="creditorName">債權人名稱</Label>
            <Input
              id="creditorName"
              value={formData.creditorName}
              onChange={(e) => setFormData({ ...formData, creditorName: e.target.value })}
              placeholder="請輸入具體債權人名稱"
            />
          </div>

          {/* 第二行 */}
          <div className="space-y-2">
            <Label htmlFor="totalAmount" className="flex items-center gap-1">
              債務總額
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Input
              id="totalAmount"
              type="number"
              value={formData.totalAmount}
              onChange={(e) => setFormData({ ...formData, totalAmount: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="actualAmount" className="flex items-center gap-1">
              實拿金額
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Input
              id="actualAmount"
              type="number"
              value={formData.actualAmount}
              onChange={(e) => setFormData({ ...formData, actualAmount: e.target.value })}
              placeholder="實際拿到的金額"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="borrowReason">借錢原因</Label>
            <Select
              value={formData.borrowReason}
              onValueChange={(value) => setFormData({ ...formData, borrowReason: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="選擇借錢原因" />
              </SelectTrigger>
              <SelectContent>
                {defaultReasons.map((reason) => (
                  <SelectItem key={reason} value={reason}>
                    {reason}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {formData.borrowReason === "其他" && (
              <Input
                placeholder="請輸入其他原因"
                value={formData.customBorrowReason}
                onChange={(e) => setFormData({ ...formData, customBorrowReason: e.target.value })}
                className="mt-2"
              />
            )}
          </div>

          {/* 第三行 */}
          <div className="space-y-2">
            <Label htmlFor="borrowDate" className="flex items-center gap-1">
              債務時間
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Input
              id="borrowDate"
              type="date"
              value={formData.borrowDate}
              onChange={(e) => setFormData({ ...formData, borrowDate: e.target.value })}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentFrequency" className="flex items-center gap-1">
              還款頻率
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Select
              value={formData.paymentFrequency}
              onValueChange={(value) => setFormData({ ...formData, paymentFrequency: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="選擇還款頻率" />
              </SelectTrigger>
              <SelectContent>
                {paymentFrequencies.map((freq) => (
                  <SelectItem key={freq} value={freq}>
                    {freq}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentStatus">目前還款狀況</Label>
            <Select
              value={formData.paymentStatus}
              onValueChange={(value) => setFormData({ ...formData, paymentStatus: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="選擇還款狀況" />
              </SelectTrigger>
              <SelectContent>
                {paymentStatuses.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 第四行 */}
          <div className="space-y-2">
            <Label htmlFor="paymentAmount" className="flex items-center gap-1">
              每期還款金額
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Input
              id="paymentAmount"
              type="number"
              value={formData.paymentAmount}
              onChange={(e) => setFormData({ ...formData, paymentAmount: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="remainingAmount">目前剩餘債務金額</Label>
            <Input
              id="remainingAmount"
              type="number"
              value={formData.remainingAmount}
              onChange={(e) => setFormData({ ...formData, remainingAmount: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="remainingPeriods" className="flex items-center gap-1">
              剩餘期數
              <Calculator className="h-3 w-3 text-blue-600" />
            </Label>
            <Input
              id="remainingPeriods"
              type="number"
              min="0"
              value={formData.remainingPeriods}
              onChange={(e) => setFormData({ ...formData, remainingPeriods: e.target.value })}
              placeholder="剩餘還款期數"
              className={validationErrors.remainingPeriods ? "border-red-300" : ""}
            />
            <div className="text-xs text-gray-500">
              用於計算總期數和總費用
              {formData.paymentPeriods && formData.remainingPeriods && (
                <div className="text-blue-600">
                  總期數：{Number.parseInt(formData.paymentPeriods) + Number.parseInt(formData.remainingPeriods)} 期
                </div>
              )}
            </div>
          </div>

          {/* 寬限期期數欄位 - 只在選擇寬限期時顯示 */}
          {formData.paymentStatus === "寬限期" && (
            <div className="space-y-2">
              <Label htmlFor="gracePeriods" className="flex items-center gap-1">
                寬限期期數
                <Calculator className="h-3 w-3 text-blue-600" />
              </Label>
              <Input
                id="gracePeriods"
                type="number"
                min="0"
                value={formData.gracePeriods}
                onChange={(e) => setFormData({ ...formData, gracePeriods: e.target.value })}
                placeholder="寬限期期數"
                required={formData.paymentStatus === "寬限期"}
                className={validationErrors.gracePeriods ? "border-red-300" : ""}
              />
              <div className="text-xs text-gray-500">
                寬限期內只還息不還本
                {formData.paymentPeriods && formData.remainingPeriods && (
                  <div className="text-blue-600">
                    總期數：{Number.parseInt(formData.paymentPeriods) + Number.parseInt(formData.remainingPeriods)} 期
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 如果不是寬限期，填充空白 */}
          {formData.paymentStatus !== "寬限期" && <div></div>}

          {/* 自動計算欄位 - 放在最後 */}
          <div className="space-y-2">
            <Label htmlFor="paymentPeriods" className="flex items-center gap-2">
              繳納期數
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">自動計算</span>
            </Label>
            <Input
              id="paymentPeriods"
              type="number"
              value={formData.paymentPeriods}
              readOnly
              className="bg-green-50 border-green-200"
              placeholder="系統自動計算"
            />
            <div className="text-xs text-gray-500">從借款時間到現在的期數</div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="interestRate" className="flex items-center gap-2">
              年利率（%）
              <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">自動計算</span>
            </Label>
            <div className="flex gap-2">
              <Input
                id="interestRate"
                type="number"
                step="0.01"
                value={formData.interestRate}
                onChange={(e) => setFormData({ ...formData, interestRate: e.target.value })}
                className="bg-green-50 border-green-200"
                placeholder="系統自動計算"
              />
              {formData.interestRate && (
                <FormulaDialog
                  totalAmount={formData.totalAmount}
                  actualAmount={formData.actualAmount}
                  paymentAmount={formData.paymentAmount}
                  paymentPeriods={formData.paymentPeriods}
                  remainingPeriods={formData.remainingPeriods}
                  paymentFrequency={formData.paymentFrequency}
                  calculatedRate={formData.interestRate}
                />
              )}
            </div>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit" className="flex-1" disabled={hasErrors}>
              新增債務
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                // 儲存當前表單資料到 localStorage
                localStorage.setItem('debtFormDraft', JSON.stringify(formData))
                setShowSuccess(true)
                setTimeout(() => setShowSuccess(false), 2000)
              }}
            >
              儲存草稿
            </Button>
          </div>
        </form>

        {/* 期數關係說明 */}
        <div className="mt-4 p-4 bg-blue-50 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">期數關係說明</h4>
          <div className="text-sm text-blue-700 space-y-1">
            <p>
              • <strong>繳納期數</strong>：從借款時間到現在已經過的期數（系統自動計算）
            </p>
            <p>
              • <strong>剩餘期數</strong>：還需要還款的期數
            </p>
            <p>
              • <strong>總期數</strong>：繳納期數 + 剩餘期數
            </p>
            <p>
              • <strong>寬限期期數</strong>：只還息不還本的期數（不能超過總期數）
            </p>
            <p>
              • <strong>計算邏輯</strong>：總費用 = 每期還款金額 × 總期數
            </p>
            <p className="mt-2 text-blue-600">
              💡 <strong>彈性設定</strong>：如果不記得開始債務時間，可以只填寫剩餘期數，系統會自動計算繳納期數
            </p>
          </div>
        </div>

        {/* 風險等級說明 */}
        <div className="mt-4 p-4 bg-yellow-50 rounded-lg">
          <h4 className="font-semibold text-yellow-800 mb-2">風險等級判定標準</h4>
          <div className="text-sm text-yellow-700 space-y-1">
            <p>
              🔴 <strong>高風險</strong>：當鋪、小額借款、高利貸、地下錢莊、融資貸款
            </p>
            <p>
              🟡 <strong>中風險</strong>：銀行債務、政府欠款、應付帳務、融資借款、先買後付
            </p>
            <p>
              🟢 <strong>低風險</strong>：親友借款、信用卡、銀行信貸、預支薪水
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
