"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calculator } from "lucide-react"
import type { Debt } from "../types/debt"
import FormulaDialog from "./formula-dialog"

interface EditDebtDialogProps {
  debt: Debt | null
  isOpen: boolean
  onClose: () => void
  onUpdate: (debt: Debt) => void
}

const creditorCategories = ["金融借款", "民間借款", "政府欠款", "保險借款"]

const defaultReasons = ["生活費用", "醫療費用", "教育費用", "投資", "創業", "房屋裝修", "車輛購買", "緊急支出", "其他"]
const paymentFrequencies = ["日繳", "週繳", "雙週繳", "月繳", "季繳", "半年繳", "年繳"]
const paymentStatuses = ["本息償還", "只還息", "寬限期", "未還"]

interface ValidationErrors {
  remainingPeriods?: string
  paymentPeriods?: string
}

export default function EditDebtDialog({ debt, isOpen, onClose, onUpdate }: EditDebtDialogProps) {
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
    remainingPeriods: "",
    // 自動計算欄位
    paymentPeriods: "",
    interestRate: "",
    gracePeriods: "",
  })

  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({})
  const hasErrors = Object.keys(validationErrors).length > 0

  useEffect(() => {
    if (debt) {
      const creditorParts = debt.creditor.split(" - ")
      setFormData({
        debtor: debt.debtor,
        creditorCategory: creditorParts[0] || "",
        creditorName: creditorParts[1] || "",
        totalAmount: debt.totalAmount.toString(),
        actualAmount: debt.actualAmount?.toString() || debt.totalAmount.toString(), // 使用實拿金額，如果沒有則使用債務總額作為預設值
        borrowReason: debt.borrowReason,
        customBorrowReason: "",
        borrowDate: debt.borrowDate,
        paymentFrequency: debt.paymentFrequency,
        paymentStatus: debt.paymentStatus,
        paymentAmount: debt.paymentAmount.toString(),
        remainingAmount: debt.remainingAmount.toString(),
        remainingPeriods: debt.remainingPeriods?.toString() || "",
        paymentPeriods: "", // 將在 useEffect 中自動計算
        interestRate: debt.interestRate.toString(),
        gracePeriods: debt.gracePeriods?.toString() || "",
      })
    }
  }, [debt])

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
  ) => {
    const actual = Number.parseFloat(actualAmount) || 0
    const payment = Number.parseFloat(paymentAmount) || 0
    const remaining = Number.parseInt(remainingPeriods) || 0
    const periods = Number.parseInt(paymentPeriods) || 0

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

    const totalPayment = payment * totalPeriods
    const totalInterest = totalPayment - actual

    const paymentsPerYear = getPaymentsPerYear(paymentFrequency)
    const years = totalPeriods / paymentsPerYear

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

  const validatePeriods = () => {
    const errors: ValidationErrors = {}
    const remainingPeriods = Number(formData.remainingPeriods) || 0
    const paymentPeriods = Number(formData.paymentPeriods) || 0

    if (remainingPeriods < 0) {
      errors.remainingPeriods = "剩餘期數不能小於 0"
    }

    if (paymentPeriods < 0) {
      errors.paymentPeriods = "繳納期數不能小於 0"
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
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

  useEffect(() => {
    validatePeriods()
  }, [formData.remainingPeriods, formData.paymentPeriods])

  // 當計算相關欄位變更時自動計算利率
  useEffect(() => {
    if (formData.actualAmount && formData.paymentAmount && formData.paymentFrequency) {
      const rate = calculateInterestRate(
        formData.actualAmount,
        formData.paymentAmount,
        formData.paymentFrequency,
        formData.remainingPeriods,
        formData.paymentPeriods,
      )
      setFormData((prev) => ({ ...prev, interestRate: rate }))
    }
  }, [
    formData.actualAmount,
    formData.paymentAmount,
    formData.paymentFrequency,
    formData.remainingPeriods,
    formData.paymentPeriods,
  ])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!validatePeriods()) {
      return
    }

    if (!debt) return

    const finalBorrowReason = formData.borrowReason === "其他" ? formData.customBorrowReason : formData.borrowReason
    const finalCreditor = formData.creditorName
      ? `${formData.creditorCategory} - ${formData.creditorName}`
      : formData.creditorCategory

    const updatedDebt: Debt = {
      ...debt,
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

    onUpdate(updatedDebt)
    onClose()
  }

  // 當還款狀況不是寬限期時，清空寬限期期數
  useEffect(() => {
    if (formData.paymentStatus !== "寬限期") {
      setFormData((prev) => ({ ...prev, gracePeriods: "" }))
    }
  }, [formData.paymentStatus])

  const totalPeriods = Number(formData.remainingPeriods || 0) + Number(formData.paymentPeriods || 0)

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>編輯債務資料</DialogTitle>
          <DialogDescription>修改債務資訊</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid grid-cols-3 gap-4">
          {/* 前面的欄位保持不變... */}
          <div className="space-y-2">
            <Label htmlFor="debtor">債務人</Label>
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
            <div className="text-xs text-gray-500">
              實際拿到的金額，用於計算真實利率
            </div>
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
              />
              <div className="text-xs text-gray-500">寬限期內只還息不還本</div>
            </div>
          )}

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
              value={formData.remainingPeriods}
              onChange={(e) => setFormData({ ...formData, remainingPeriods: e.target.value })}
              placeholder="剩餘還款期數"
              min="0"
              className={validationErrors.remainingPeriods ? "border-red-500" : ""}
            />
            {validationErrors.remainingPeriods && (
              <p className="text-red-500 text-sm">{validationErrors.remainingPeriods}</p>
            )}
          </div>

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
              className={`bg-green-50 border-green-200 ${validationErrors.paymentPeriods ? "border-red-500" : ""}`}
              placeholder="系統自動計算"
            />
            {validationErrors.paymentPeriods && (
              <p className="text-red-500 text-sm">{validationErrors.paymentPeriods}</p>
            )}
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
            <div className="text-xs text-gray-500">
              根據實拿金額、每期還款金額和期數自動計算
            </div>
          </div>

          <div className="col-span-3 text-sm text-gray-500 bg-blue-50 p-2 rounded">
            <strong>總期數計算：</strong> {totalPeriods} 期 (繳納期數: {formData.paymentPeriods || 0} + 剩餘期數: {formData.remainingPeriods || 0})
          </div>

          <div className="flex items-end">
            <div className="flex gap-2 w-full">
              <Button type="submit" className="flex-1" disabled={hasErrors}>
                更新債務
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                取消
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
