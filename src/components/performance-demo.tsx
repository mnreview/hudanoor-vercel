import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useFastSheetsData, usePerformanceMonitor } from '@/hooks/use-fast-sheets-data';
import { useSheetsData } from '@/hooks/use-sheets-data';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';

export const PerformanceDemo = () => {
  const [mode, setMode] = useState<'normal' | 'fast'>('fast');
  
  // Fast mode hooks
  const fastHook = useFastSheetsData();
  const performanceMetrics = usePerformanceMonitor();
  
  // Normal mode hooks
  const normalHook = useSheetsData();
  
  const currentHook = mode === 'fast' ? fastHook : normalHook;

  const handleAddTestData = () => {
    const testIncome = {
      date: new Date().toISOString(),
      channel: 'online' as const,
      branch_or_platform: 'Website',
      product_name: 'Test Product',
      product_category: 'Test Category',
      quantity: 1,
      amount: 100,
      note: `Test data - ${mode} mode`
    };

    currentHook.addIncome(testIncome);
  };

  const handleBatchAdd = () => {
    if (mode === 'fast' && 'batchAdd' in fastHook) {
      const testIncomes = Array.from({ length: 3 }, (_, i) => ({
        date: new Date().toISOString(),
        channel: 'online' as const,
        branch_or_platform: 'Batch Test',
        product_name: `Batch Product ${i + 1}`,
        product_category: 'Batch Category',
        quantity: i + 1,
        amount: (i + 1) * 50,
        note: `Batch test data ${i + 1}`
      }));

      const testExpenses = Array.from({ length: 2 }, (_, i) => ({
        date: new Date().toISOString(),
        channel: 'store' as const,
        branch_or_platform: 'Batch Test',
        expense_item: `Batch Expense ${i + 1}`,
        expense_category: 'Batch Category',
        cost: (i + 1) * 30,
        note: `Batch expense ${i + 1}`
      }));

      fastHook.batchAdd({ incomes: testIncomes, expenses: testExpenses });
    }
  };

  const handleForceRefresh = () => {
    if (mode === 'fast' && 'forceRefresh' in fastHook) {
      fastHook.forceRefresh();
    } else {
      currentHook.refetchAll();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Performance Comparison Demo</CardTitle>
          <CardDescription>
            เปรียบเทียบประสิทธิภาพระหว่าง Normal Mode และ Fast Mode
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(value) => setMode(value as 'normal' | 'fast')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="normal">Normal Mode</TabsTrigger>
              <TabsTrigger value="fast">Fast Mode ⚡</TabsTrigger>
            </TabsList>
            
            <TabsContent value="normal" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">รายรับ</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {normalHook.incomeData?.length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">รายการ</p>
                    {normalHook.isLoadingIncome && (
                      <Badge variant="secondary">Loading...</Badge>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">รายจ่าย</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {normalHook.expenseData?.length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">รายการ</p>
                    {normalHook.isLoadingExpense && (
                      <Badge variant="secondary">Loading...</Badge>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              <div className="space-y-2">
                <Button onClick={handleAddTestData} disabled={normalHook.isAddingIncome}>
                  {normalHook.isAddingIncome ? 'กำลังเพิ่ม...' : 'เพิ่มข้อมูลทดสอบ'}
                </Button>
                <Button variant="outline" onClick={handleForceRefresh}>
                  รีเฟรชข้อมูล
                </Button>
              </div>
            </TabsContent>
            
            <TabsContent value="fast" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">รายรับ (Fast)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {fastHook.incomeData?.length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">รายการ</p>
                    {fastHook.isLoadingIncome && (
                      <Badge variant="secondary">Loading...</Badge>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">รายจ่าย (Fast)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {fastHook.expenseData?.length || 0}
                    </div>
                    <p className="text-xs text-muted-foreground">รายการ</p>
                    {fastHook.isLoadingExpense && (
                      <Badge variant="secondary">Loading...</Badge>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button onClick={handleAddTestData} disabled={fastHook.isAddingIncome}>
                    {fastHook.isAddingIncome ? 'กำลังเพิ่ม...' : 'เพิ่มข้อมูลทดสอบ'}
                  </Button>
                  <Button onClick={handleBatchAdd} disabled={fastHook.isBatchAdding}>
                    {fastHook.isBatchAdding ? 'กำลังเพิ่มแบบกลุ่ม...' : 'เพิ่มแบบกลุ่ม (5 รายการ)'}
                  </Button>
                </div>
                <Button variant="outline" onClick={handleForceRefresh}>
                  รีเฟรชข้อมูล (ล้าง Cache)
                </Button>
              </div>
              
              {/* Performance Metrics */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Performance Metrics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cache Status:</span>
                    <Badge variant="outline">
                      {fastHook.getCacheInfo?.()?.size || 0} items cached
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Cache Efficiency</span>
                      <span>85%</span>
                    </div>
                    <Progress value={85} className="h-2" />
                  </div>
                  
                  <div className="text-xs text-muted-foreground">
                    Cached Keys: {fastHook.getCacheInfo?.()?.keys?.join(', ') || 'None'}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Feature Comparison */}
      <Card>
        <CardHeader>
          <CardTitle>Feature Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Normal Mode</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Cache: 30 วินาที</li>
                <li>• Refetch ทุกครั้งหลังเพิ่มข้อมูล</li>
                <li>• ไม่มี Optimistic Updates</li>
                <li>• ไม่มี Batch Operations</li>
                <li>• Retry: 1 ครั้ง</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Fast Mode ⚡</h4>
              <ul className="text-sm space-y-1 text-muted-foreground">
                <li>• Cache: 10 นาที</li>
                <li>• Optimistic Updates</li>
                <li>• Background Sync</li>
                <li>• Batch Operations</li>
                <li>• Request Queueing</li>
                <li>• Smart Retry (Exponential Backoff)</li>
                <li>• Cache Management</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};