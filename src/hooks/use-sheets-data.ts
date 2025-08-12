import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getIncomeData, 
  getExpenseData, 
  addIncomeRecord, 
  addExpenseRecord 
} from '@/lib/google-apps-script';
import { Income, Expense } from '@/types';
import { toast } from '@/hooks/use-toast';

// Hook for managing income data
export const useIncomeData = () => {
  const queryClient = useQueryClient();

  const {
    data: incomeData = [],
    isLoading: isLoadingIncome,
    error: incomeError,
    refetch: refetchIncome
  } = useQuery({
    queryKey: ['income'],
    queryFn: getIncomeData,
    staleTime: 5 * 60 * 1000, // 5 minutes - เพิ่มเป็น 5 นาที
    cacheTime: 10 * 60 * 1000, // 10 minutes cache
    retry: 2,
    retryDelay: 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // ไม่ refetch ทุกครั้งที่ mount
    refetchInterval: false // ปิด auto refetch
  });

  const addIncomeMutation = useMutation({
    mutationFn: addIncomeRecord,
    onMutate: async (newIncome) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['income'] });
      
      // Snapshot previous value
      const previousIncome = queryClient.getQueryData(['income']);
      
      // Optimistically update cache
      const optimisticIncome = {
        id: `temp_${Date.now()}`,
        ...newIncome,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      queryClient.setQueryData(['income'], (old: Income[] = []) => [
        optimisticIncome,
        ...old
      ]);
      
      return { previousIncome };
    },
    onSuccess: () => {
      toast({
        title: "เพิ่มรายรับสำเร็จ",
        description: "บันทึกข้อมูลแล้ว"
      });
      
      // Refetch หลังจาก 2 วินาที เพื่อให้ Google Sheets ประมวลผล
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['income'] });
      }, 2000);
    },
    onError: (error, newIncome, context) => {
      // Rollback optimistic update
      if (context?.previousIncome) {
        queryClient.setQueryData(['income'], context.previousIncome);
      }
      
      console.error('Error adding income:', error);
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

// Hook for managing expense data
export const useExpenseData = () => {
  const queryClient = useQueryClient();

  const {
    data: expenseData = [],
    isLoading: isLoadingExpense,
    error: expenseError,
    refetch: refetchExpense
  } = useQuery({
    queryKey: ['expense'],
    queryFn: getExpenseData,
    staleTime: 5 * 60 * 1000, // 5 minutes - เพิ่มเป็น 5 นาที
    cacheTime: 10 * 60 * 1000, // 10 minutes cache
    retry: 2,
    retryDelay: 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false, // ไม่ refetch ทุกครั้งที่ mount
    refetchInterval: false // ปิด auto refetch
  });

  const addExpenseMutation = useMutation({
    mutationFn: addExpenseRecord,
    onMutate: async (newExpense) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['expense'] });
      
      // Snapshot previous value
      const previousExpense = queryClient.getQueryData(['expense']);
      
      // Optimistically update cache
      const optimisticExpense = {
        id: `temp_${Date.now()}`,
        ...newExpense,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      queryClient.setQueryData(['expense'], (old: Expense[] = []) => [
        optimisticExpense,
        ...old
      ]);
      
      return { previousExpense };
    },
    onSuccess: () => {
      toast({
        title: "เพิ่มรายจ่ายสำเร็จ",
        description: "บันทึกข้อมูลแล้ว"
      });
      
      // Refetch หลังจาก 2 วินาที เพื่อให้ Google Sheets ประมวลผล
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['expense'] });
      }, 2000);
    },
    onError: (error, newExpense, context) => {
      // Rollback optimistic update
      if (context?.previousExpense) {
        queryClient.setQueryData(['expense'], context.previousExpense);
      }
      
      console.error('Error adding expense:', error);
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

// Combined hook for both income and expense data
export const useSheetsData = () => {
  const incomeHook = useIncomeData();
  const expenseHook = useExpenseData();

  const isLoading = incomeHook.isLoadingIncome || expenseHook.isLoadingExpense;
  const hasError = incomeHook.incomeError || expenseHook.expenseError;

  const refetchAll = async () => {
    await Promise.all([
      incomeHook.refetchIncome(),
      expenseHook.refetchExpense()
    ]);
  };

  // Enhanced add functions - ใช้ optimistic updates แล้วไม่ต้อง refetch ทันที
  const addIncomeWithRefresh = (income: any) => {
    incomeHook.addIncome(income);
    // ไม่ต้อง refetch ทันที เพราะใช้ optimistic updates แล้ว
  };

  const addExpenseWithRefresh = (expense: any) => {
    expenseHook.addExpense(expense);
    // ไม่ต้อง refetch ทันที เพราะใช้ optimistic updates แล้ว
  };

  return {
    ...incomeHook,
    ...expenseHook,
    isLoading,
    hasError,
    refetchAll,
    addIncome: addIncomeWithRefresh,
    addExpense: addExpenseWithRefresh
  };
};