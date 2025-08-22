"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Calendar, TrendingUp, AlertTriangle, Trash2, Edit } from "lucide-react"
import type { Debt } from "../types/debt"
import { calculateInterest, assessRiskLevel, checkLegalInterestRate } from "../utils/calculations"
import CalculationDialog from "./calculation-dialog"
import EditDebtDialog from "./edit-debt-dialog"

interface DebtTableProps {
  debts: Debt[]
  onDeleteDebt: (id: string) => void
  onUpdateDebt: (debt: Debt) => void
}

type SortType = "date" | "risk"

export default function DebtTable({ debts, onDeleteDebt, onUpdateDebt }: DebtTableProps) {
  const [sortType, setSortType] = useState<SortType>("date")
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  const getRiskBadgeColor = (risk: "low" | "medium" | "high") => {
    switch (risk) {
      case "low":
        return "bg-green-100 text-green-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      case "high":
        return "bg-red-100 text-red-800"
    }
  }

  const getRiskText = (risk: "low" | "medium" | "high") => {
    switch (risk) {
      case "low":
        return "低風險"
      case "medium":
        return "中風險"
      case "high":
        return "高風險"
    }
  }

  const getLegalWarningDetail = (creditor: string, interestRate: number): string => {
    const creditorLower = creditor.toLowerCase()

    if (creditorLower.includes("當鋪") && interestRate > 30) {
      return `利率 ${interestRate}% 超過當鋪業法規定上限 30%，可能違反當鋪業法第20條，借款人可向主管機關檢舉或拒絕支付超額利息。`
    }
    if (creditorLower.includes("銀行") && interestRate > 15) {
      return `利率 ${interestRate}% 超過銀行法規定上限 15%，可能違反銀行法第47-1條，借款人可向金管會檢舉並要求返還超收利息。`
    }
    if (interestRate > 16) {
      return `利率 ${interestRate}% 超過民法規定上限 16%，可能違反民法第205條重利罪相關規定，借款人可向法院請求減免超額利息或提起刑事告發。`
    }

    return ""
  }

  const sortedDebts = [...debts].sort((a, b) => {
    if (sortType === "date") {
      // 從時間遠到近排序
      return new Date(a.borrowDate).getTime() - new Date(b.borrowDate).getTime()
    } else {
      // 風險排序：先按利率，再按風險等級
      const aRisk = assessRiskLevel(a.creditor)
      const bRisk = assessRiskLevel(b.creditor)
      const riskOrder = { high: 3, medium: 2, low: 1 }

      if (b.interestRate !== a.interestRate) {
        return b.interestRate - a.interestRate
      }
      return riskOrder[bRisk] - riskOrder[aRisk]
    }
  })

  const handleEditClick = (debt: Debt) => {
    setEditingDebt(debt)
    setIsEditDialogOpen(true)
  }

  const handleEditClose = () => {
    setEditingDebt(null)
    setIsEditDialogOpen(false)
  }

  const handleEditUpdate = (updatedDebt: Debt) => {
    onUpdateDebt(updatedDebt)
    handleEditClose()
  }

  if (debts.length === 0) {
    return <div className="text-center py-8 text-gray-500">尚未新增任何債務資料</div>
  }

  return (
    <TooltipProvider>
      <div className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant={sortType === "date" ? "default" : "outline"}
            onClick={() => setSortType("date")}
            className="flex items-center gap-2"
          >
            <Calendar className="h-4 w-4" />
            按時間排序
          </Button>
          <Button
            variant={sortType === "risk" ? "default" : "outline"}
            onClick={() => setSortType("risk")}
            className="flex items-center gap-2"
          >
            <TrendingUp className="h-4 w-4" />
            按風險排序
          </Button>
        </div>

        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>債務人</TableHead>
                <TableHead>債權人</TableHead>
                <TableHead>債務總額</TableHead>
                <TableHead>借錢原因</TableHead>
                <TableHead>債務時間</TableHead>
                <TableHead>利率</TableHead>
                <TableHead>還款頻率</TableHead>
                <TableHead>每期金額</TableHead>
                <TableHead>還款狀況</TableHead>
                <TableHead>寬限期期數</TableHead>
                <TableHead>剩餘債務金額</TableHead>
                <TableHead>風險等級</TableHead>
                <TableHead>操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedDebts.map((debt) => {
                const riskLevel = assessRiskLevel(debt.creditor)
                const legalWarning = checkLegalInterestRate(debt.creditor, debt.interestRate)
                const legalWarningDetail = getLegalWarningDetail(debt.creditor, debt.interestRate)
                const calculation = calculateInterest(debt)

                return (
                  <TableRow key={debt.id}>
                    <TableCell>{debt.debtor}</TableCell>
                    <TableCell>{debt.creditor}</TableCell>
                    <TableCell>NT$ {debt.totalAmount.toLocaleString()}</TableCell>
                    <TableCell>{debt.borrowReason}</TableCell>
                    <TableCell>{new Date(debt.borrowDate).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{debt.interestRate}%</span>
                        <CalculationDialog debt={debt} />
                        {legalWarning && (
                          <Tooltip>
                            <TooltipTrigger>
                              <AlertTriangle className="h-4 w-4 text-red-500" />
                            </TooltipTrigger>
                            <TooltipContent className="max-w-sm">
                              <div className="space-y-2">
                                <p className="font-semibold text-red-600">法律風險警示</p>
                                <p className="text-sm">{legalWarningDetail}</p>
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{debt.paymentFrequency}</TableCell>
                    <TableCell>NT$ {debt.paymentAmount.toLocaleString()}</TableCell>
                    <TableCell>{debt.paymentStatus}</TableCell>
                    <TableCell>
                      {debt.paymentStatus === "寬限期" && debt.gracePeriods ? (
                        <div>
                          <span className="text-sm font-medium">{debt.gracePeriods} 期</span>
                          <div className="text-xs text-gray-500">只還息不還本</div>
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <div>
                        <div>NT$ {debt.remainingAmount.toLocaleString()}</div>
                        {calculation.remainingPeriods && (
                          <div className="text-sm text-gray-500">剩餘 {calculation.remainingPeriods} 期</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getRiskBadgeColor(riskLevel)}>{getRiskText(riskLevel)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditClick(debt)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onDeleteDebt(debt.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        {/* 法律提醒 */}
        <div className="space-y-2">
          {sortedDebts.some((debt) => checkLegalInterestRate(debt.creditor, debt.interestRate)) && (
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>法定利率提醒：</strong>
                <ul className="mt-1 space-y-1">
                  <li>• 民法：年利率上限16%</li>
                  <li>• 銀行法：年利率上限15%</li>
                  <li>• 當鋪業法：年利率上限30%</li>
                </ul>
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* 編輯對話框 */}
        <EditDebtDialog
          debt={editingDebt}
          isOpen={isEditDialogOpen}
          onClose={handleEditClose}
          onUpdate={handleEditUpdate}
        />
      </div>
    </TooltipProvider>
  )
}
