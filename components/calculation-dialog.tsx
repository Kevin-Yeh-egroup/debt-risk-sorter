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
import { Calculator } from "lucide-react"
import type { Debt, CalculationResult } from "../types/debt"
import { calculateInterest } from "../utils/calculations"

interface CalculationDialogProps {
  debt: Debt
}

export default function CalculationDialog({ debt }: CalculationDialogProps) {
  const result: CalculationResult = calculateInterest(debt)

  const borrowYear = new Date(debt.borrowDate).getFullYear()
  const currentYear = new Date().getFullYear()
  const period = Math.max(currentYear - borrowYear, 1)

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Calculator className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>利率計算詳情</DialogTitle>
          <DialogDescription>
            債務人：{debt.debtor} | 債權人：{debt.creditor}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">基本資訊</h4>
              <p>本金：NT$ {debt.totalAmount.toLocaleString()}</p>
              <p>年利率：{debt.interestRate}%</p>
              <p>借款期間：{period} 年</p>
              <p>剩餘金額：NT$ {debt.remainingAmount.toLocaleString()}</p>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">還款資訊</h4>
              <p>還款頻率：{debt.paymentFrequency}</p>
              <p>每期金額：NT$ {debt.paymentAmount.toLocaleString()}</p>
              <p>還款狀況：{debt.paymentStatus}</p>
              {debt.remainingPeriods && (
                <p>
                  剩餘期數：{debt.remainingPeriods} 期 ({debt.paymentFrequency})
                </p>
              )}
            </div>
          </div>

          <div className="border-t pt-4">
            <h4 className="font-semibold mb-2">計算結果</h4>

            <div className="space-y-3">
              <div className="bg-blue-50 p-3 rounded">
                <h5 className="font-medium">單利計算</h5>
                <p className="text-sm text-gray-600">本利和 = 本金 + (本金 × 利率 × 期間)</p>
                <p className="text-sm">
                  = {debt.totalAmount.toLocaleString()} + ({debt.totalAmount.toLocaleString()} × {debt.interestRate}% ×{" "}
                  {period})
                </p>
                <p className="font-semibold">= NT$ {result.simpleInterest.toLocaleString()}</p>
              </div>

              <div className="bg-yellow-50 p-3 rounded">
                <h5 className="font-medium">總費用年百分率 (APR)</h5>
                <p className="text-sm text-gray-600">APR = (平均每年成本 ÷ 實拿金額) × 100%</p>
                <p className="font-semibold">{result.apr.toFixed(2)}%</p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
