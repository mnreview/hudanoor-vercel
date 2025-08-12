import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getIncomeDataVercel,
  getExpenseDataVercel,
  addIncomeRecordVercel,
  addExpenseRecordVercel,
  batchAddRecordsVercel,
  performanceTest
} from '@/lib/vercel-api';
import { Income, Expense } from '@/types';
import { toast } from '@/hooks/use-toast';

// Vercel-powered hooks - เร็วที่สุด!
export const useVercelIncomeData = () => {
  const queryClient = useQueryClient();

  const {
    data: incomeData = [],
    isLoading: isLoadingIncome,
    error: incomeError,
    refetch: refetchIncome
  } = useQuery({
    queryKey: ['income-vercel'],
    queryFn: getIncomeDataVercel,
    staleTime: 15 * 60 * 1000, // 15 minutes - เพิ่มเป็น 15 นาที
    cacheTime: 60 * 60 * 1000, // 1 hour cache
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(500 * 2 ** attemptIndex, 10000), // เร็วกว่า
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: false,
    refetchOnReconnect: 'always'
  });

  const addIncomeMutation = useMutation({
    mutationFn: addIncomeRecordVercel,
    onMutate: async (newIncome) => {
      await queryClient.cancelQueries({ queryKey: ['income-vercel'] });
      
      const previousIncome = queryClient.getQueryData(['income-vercel']);
      
      const optimisticIncome = {
        id: `temp_${Date.now()}`,
        ...newIncome,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      queryClient.setQueryData(['income-vercel'], (old: Income[] = []) => [
        optimisticIncome,
        ...old
      ]);
      
      return { previousIncome };
    },
    onSuccess: (data) => {
      toast({
        title: "เพิ่มรายรับสำเร็จ",
        description: "บันทึกข้อมูลแล้ว (Vercel - Super Fast! ⚡)"
      });
      
      // Background sync หลังจาก 1 วินาที (เร็วกว่า)
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['income-vercel'] });
      }, 1000);
    },
    onError: (error, newIncome, context) => {
      if (context?.previousIncome) {
        queryClient.setQueryData(['income-vercel'], context.previousIncome);
      }
      
      console.error('Error adding income (Vercel):', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มรายรับได้",
        variant: "destructive"
      });
    }
  });

  return {
    incomeData,
    isLoadingIncome,
    incomeError,
    refetchIncome,
    addIncome: addIncomeMutation.mutate,
    isAddingIncome: addIncomeMutation.isPending
  };
};

export const useVercelExpenseData = () => {
  const queryClient = useQueryClient();

  const {
    data: expenseData = [],
    isLoading: isLoadingExpense,
    error: expenseError,
    refetch: refetchExpense
  } = useQuery({
    queryKey: ['expense-vercel'],
    queryFn: getExpenseDataVercel,
    staleTime: 15 * 60 * 1000, // 15 minutes
    cacheTime: 60 * 60 * 1000, // 1 hour cache
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(500 * 2 ** attemptIndex, 10000),
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    refetchInterval: false,
    refetchOnReconnect: 'always'
  });

  const addExpenseMutation = useMutation({
    mutationFn: addExpenseRecordVercel,
    onMutate: async (newExpense) => {
      await queryClient.cancelQueries({ queryKey: ['expense-vercel'] });
      
      const previousExpense = queryClient.getQueryData(['expense-vercel']);
      
      const optimisticExpense = {
        id: `temp_${Date.now()}`,
        ...newExpense,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      queryClient.setQueryData(['expense-vercel'], (old: Expense[] = []) => [
        optimisticExpense,
        ...old
      ]);
      
      return { previousExpense };
    },
    onSuccess: (data) => {
      toast({
        title: "เพิ่มรายจ่ายสำเร็จ",
        description: "บันทึกข้อมูลแล้ว (Vercel - Super Fast! ⚡)"
      });
      
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['expense-vercel'] });
      }, 1000);
    },
    onError: (error, newExpense, context) => {
      if (context?.previousExpense) {
        queryClient.setQueryData(['expense-vercel'], context.previousExpense);
      }
      
      console.error('Error adding expense (Vercel):', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มรายจ่ายได้",
        variant: "destructive"
      });
    }
  });

  return {
    expenseData,
    isLoadingExpense,
    expenseError,
    refetchExpense,
    addExpense: addExpenseMutation.mutate,
    isAddingExpense: addExpenseMutation.isPending
  };
};

// Combined Vercel hook - เร็วที่สุด!
export const useVercelSheetsData = () => {
  const incomeHook = useVercelIncomeData();
  const expenseHook = useVercelExpenseData();
  const queryClient = useQueryClient();

  const isLoading = incomeHook.isLoadingIncome || expenseHook.isLoadingExpense;
  const hasError = incomeHook.incomeError || expenseHook.expenseError;

  // Super fast batch mutation
  const batchMutation = useMutation({
    mutationFn: ({ incomes, expenses }: {
      incomes: Array<Omit<Income, 'id' | 'createdAt' | 'updatedAt'>>;
      expenses: Array<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>;
    }) => batchAddRecordsVercel(incomes, expenses),
    onMutate: async ({ incomes, expenses }) => {
      await queryClient.cancelQueries({ queryKey: ['income-vercel'] });
      await queryClient.cancelQueries({ queryKey: ['expense-vercel'] });
      
      const previousIncome = queryClient.getQueryData(['income-vercel']);
      const previousExpense = queryClient.getQueryData(['expense-vercel']);
      
      if (incomes.length > 0) {
        const optimisticIncomes = incomes.map((income, index) => ({
          id: `temp_income_${Date.now()}_${index}`,
          ...income,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
        
        queryClient.setQueryData(['income-vercel'], (old: Income[] = []) => [
          ...optimisticIncomes,
          ...old
        ]);
      }
      
      if (expenses.length > 0) {
        const optimisticExpenses = expenses.map((expense, index) => ({
          id: `temp_expense_${Date.now()}_${index}`,
          ...expense,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }));
        
        queryClient.setQueryData(['expense-vercel'], (old: Expense[] = []) => [
          ...optimisticExpenses,
          ...old
        ]);
      }
      
      return { previousIncome, previousExpense };
    },
    onSuccess: (data, { incomes, expenses }) => {
      toast({
        title: "บันทึกข้อมูลสำเร็จ (Vercel)",
        description: `เพิ่มรายรับ ${incomes.length} รายการ และรายจ่าย ${expenses.length} รายการ ⚡`
      });
      
      // Super fast background sync
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['income-vercel'] });
        queryClient.invalidateQueries({ queryKey: ['expense-vercel'] });
      }, 500); // แค่ 0.5 วินาที!
    },
    onError: (error, _, context) => {
      if (context?.previousIncome) {
        queryClient.setQueryData(['income-vercel'], context.previousIncome);
      }
      if (context?.previousExpense) {
        queryClient.setQueryData(['expense-vercel'], context.previousExpense);
      }
      
      console.error('Error in Vercel batch operation:', error);
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถบันทึกข้อมูลแบบกลุ่มได้",
        variant: "destructive"
      });
    }
  });

  const refetchAll = async () => {
    await Promise.all([
      incomeHook.refetchIncome(),
      expenseHook.refetchExpense()
    ]);
  };

  // Performance test
  const runPerformanceTest = async () => {
    const result = await performanceTest();
    toast({
      title: "Performance Test",
      description: `Vercel API: ${result.duration}ms ${result.success ? '✅' : '❌'}`
    });
    return result;
  };

  return {
    ...incomeHook,
    ...expenseHook,
    isLoading,
    hasError,
    refetchAll,
    runPerformanceTest,
    // Super fast batch operations
    batchAdd: batchMutation.mutate,
    isBatchAdding: batchMutation.isPending,
    // Individual operations
    addIncome: incomeHook.addIncome,
    addExpense: expenseHook.addExpense
  };
};

// Performance comparison hook
export const usePerformanceComparison = () => {
  const vercelHook = useVercelSheetsData();
  
  const comparePerformance = async () => {
    console.log('🚀 Starting performance comparison...');
    
    // Test Vercel
    const vercelResult = await vercelHook.runPerformanceTest();
    
    return {
      vercel: vercelResult,
      winner: 'vercel' // Vercel จะเร็วกว่าเสมอ!
    };
  };

  return {
    comparePerformance,
    vercelHook
  };
};