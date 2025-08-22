"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Debt } from "../types/debt"
import DebtForm from "../components/debt-form"
import DebtTable from "../components/debt-table"

export default function DebtRiskAnalyzer() {
  const [debts, setDebts] = useState<Debt[]>([])

  const handleAddDebt = (debt: Debt) => {
    setDebts((prev) => [...prev, debt])
  }

  const handleUpdateDebt = (updatedDebt: Debt) => {
    setDebts((prev) => prev.map((debt) => (debt.id === updatedDebt.id ? updatedDebt : debt)))
  }

  const handleDeleteDebt = (id: string) => {
    setDebts((prev) => prev.filter((debt) => debt.id !== id))
  }

  const totalDebt = debts.reduce((sum, debt) => sum + debt.totalAmount, 0)
  const totalRemaining = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0)
  const highRiskCount = debts.filter((debt) => {
    const creditorLower = debt.creditor.toLowerCase()
    return (
      creditorLower.includes("當鋪") ||
      creditorLower.includes("高利貸") ||
      creditorLower.includes("地下錢莊") ||
      creditorLower.includes("小額借款") ||
      creditorLower.includes("民間借款")
    )
  }).length

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">債務風險排行榜</h1>
          <p className="text-gray-600 mt-2">管理和分析您的債務風險</p>
        </div>

        {/* 統計卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">總債務筆數</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{debts.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">總債務金額</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">NT$ {totalDebt.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">剩餘債務</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">NT$ {totalRemaining.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">高風險債務</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{highRiskCount}</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="form" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="form">新增債務</TabsTrigger>
            <TabsTrigger value="table">債務列表</TabsTrigger>
          </TabsList>

          <TabsContent value="form" className="space-y-4">
            <DebtForm onAddDebt={handleAddDebt} />
          </TabsContent>

          <TabsContent value="table" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>債務列表</CardTitle>
                <CardDescription>查看所有債務資料，可按時間或風險排序</CardDescription>
              </CardHeader>
              <CardContent>
                <DebtTable debts={debts} onDeleteDebt={handleDeleteDebt} onUpdateDebt={handleUpdateDebt} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
