"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Info } from "lucide-react"

interface FormulaDialogProps {
  totalAmount: string
  actualAmount: string
  paymentAmount: string
  paymentPeriods: string
  remainingPeriods: string
  paymentFrequency: string
  calculatedRate: string
}

export default function FormulaDialog({
  totalAmount,
  actualAmount,
  paymentAmount,
  paymentPeriods,
  remainingPeriods,
  paymentFrequency,
  calculatedRate,
}: FormulaDialogProps) {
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

  const actual = Number.parseFloat(actualAmount) || 0
  const payment = Number.parseFloat(paymentAmount) || 0
  const periods = Number.parseInt(paymentPeriods) || 0
  const remaining = Number.parseInt(remainingPeriods) || 0
  const paymentsPerYear = getPaymentsPerYear(paymentFrequency)

  // 計算總期數（優先使用剩餘期數+繳納期數）
  const totalPeriods = remaining > 0 && periods > 0 ? remaining + periods : periods
  const totalPayment = payment * totalPeriods
  const totalInterest = totalPayment - actual
  const years = totalPeriods / paymentsPerYear

  const calculationMethod = remaining > 0 && periods > 0 ? "剩餘期數 + 繳納期數" : "繳納期數"

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" type="button">
          <Info className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>年利率計算公式</DialogTitle>
          <DialogDescription>詳細的計算過程和公式說明</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">計算公式</h4>
            <div className="space-y-2 text-sm">
              <p>
                <strong>年利率 = (總利息 ÷ 實拿金額 ÷ 借款年數) × 100%</strong>
              </p>
              <p>其中：</p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>總利息 = 總還款金額 - 實拿金額</li>
                <li>總還款金額 = 每期還款金額 × 總期數</li>
                <li>總期數 = {calculationMethod}</li>
                <li>借款年數 = 總期數 ÷ 年度還款次數</li>
              </ul>
            </div>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">實際計算過程</h4>
            <div className="space-y-2 text-sm">
              <p>
                <strong>步驟 1：</strong> 計算總期數
              </p>
              <p className="ml-4">
                總期數 = {calculationMethod} = {remaining > 0 && periods > 0 ? `${remaining} + ${periods}` : periods} ={" "}
                {totalPeriods} 期
              </p>

              <p>
                <strong>步驟 2：</strong> 計算總還款金額
              </p>
              <p className="ml-4">
                總還款金額 = {payment.toLocaleString()} × {totalPeriods} = NT$ {totalPayment.toLocaleString()}
              </p>

              <p>
                <strong>步驟 3：</strong> 計算總利息
              </p>
              <p className="ml-4">
                總利息 = {totalPayment.toLocaleString()} - {actual.toLocaleString()} = NT${" "}
                {totalInterest.toLocaleString()}
              </p>

              <p>
                <strong>步驟 4：</strong> 計算借款年數
              </p>
              <p className="ml-4">
                借款年數 = {totalPeriods} ÷ {paymentsPerYear} = {years.toFixed(2)} 年
              </p>

              <p>
                <strong>步驟 5：</strong> 計算年利率
              </p>
              <p className="ml-4">
                年利率 = ({totalInterest.toLocaleString()} ÷ {actual.toLocaleString()} ÷ {years.toFixed(2)}) × 100% ={" "}
                {calculatedRate}%
              </p>
            </div>
          </div>

          <div className="bg-yellow-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">還款狀況說明</h4>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>
                <strong>本息償還：</strong>每期同時償還本金和利息
              </li>
              <li>
                <strong>只還息：</strong>每期只償還利息，不償還本金
              </li>
              <li>
                <strong>寬限期：</strong>特定期間內只繳利息不攤還本金（還息不還本）
              </li>
              <li>
                <strong>未還：</strong>目前未進行任何還款
              </li>
            </ul>
          </div>

          <div className="bg-red-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">注意事項</h4>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>優先使用「剩餘期數 + 繳納期數」計算總期數，更準確反映實際情況</li>
              <li>如未提供剩餘期數，則使用繳納期數進行計算</li>
              <li>計算結果僅供參考，實際利率請以合約為準</li>
              <li>如計算結果為負數，系統會自動設為 0%</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
