import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    getIncomeDataFast,
    getExpenseDataFast,
    addIncomeRecordFast,
    addExpenseRecordFast,
    batchAddRecords,
    apiClient
} from '@/lib/api-client';
import { Income, Expense } from '@/types';
import { toast } from '@/hooks/use-toast';

// Enhanced hook for managing income data with better performance
export const useFastIncomeData = () => {
    const queryClient = useQueryClient();

    const {
        data: incomeData = [],
        isLoading: isLoadingIncome,
        error: incomeError,
        refetch: refetchIncome
    } = useQuery({
        queryKey: ['income-fast'],
        queryFn: getIncomeDataFast,
        staleTime: 10 * 60 * 1000, // 10 minutes - เพิ่มเป็น 10 นาที
        cacheTime: 30 * 60 * 1000, // 30 minutes cache
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchInterval: false,
        // Background refetch เมื่อ stale
        refetchOnReconnect: 'always'
    });

    const addIncomeMutation = useMutation({
        mutationFn: addIncomeRecordFast,
        onMutate: async (newIncome) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['income-fast'] });

            // Snapshot previous value
            const previousIncome = queryClient.getQueryData(['income-fast']);

            // Optimistically update cache
            const optimisticIncome = {
                id: `temp_${Date.now()}`,
                ...newIncome,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            queryClient.setQueryData(['income-fast'], (old: Income[] = []) => [
                optimisticIncome,
                ...old
            ]);

            return { previousIncome };
        },
        onSuccess: () => {
            toast({
                title: "เพิ่มรายรับสำเร็จ",
                description: "บันทึกข้อมูลแล้ว (Fast Mode)"
            });

            // Background sync หลังจาก 3 วินาที
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['income-fast'] });
            }, 3000);
        },
        onError: (error, newIncome, context) => {
            // Rollback optimistic update
            if (context?.previousIncome) {
                queryClient.setQueryData(['income-fast'], context.previousIncome);
            }

            console.error('Error adding income (fast):', error);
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

// Enhanced hook for managing expense data with better performance
export const useFastExpenseData = () => {
    const queryClient = useQueryClient();

    const {
        data: expenseData = [],
        isLoading: isLoadingExpense,
        error: expenseError,
        refetch: refetchExpense
    } = useQuery({
        queryKey: ['expense-fast'],
        queryFn: getExpenseDataFast,
        staleTime: 10 * 60 * 1000, // 10 minutes
        cacheTime: 30 * 60 * 1000, // 30 minutes cache
        retry: 2,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        refetchInterval: false,
        refetchOnReconnect: 'always'
    });

    const addExpenseMutation = useMutation({
        mutationFn: addExpenseRecordFast,
        onMutate: async (newExpense) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['expense-fast'] });

            // Snapshot previous value
            const previousExpense = queryClient.getQueryData(['expense-fast']);

            // Optimistically update cache
            const optimisticExpense = {
                id: `temp_${Date.now()}`,
                ...newExpense,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            queryClient.setQueryData(['expense-fast'], (old: Expense[] = []) => [
                optimisticExpense,
                ...old
            ]);

            return { previousExpense };
        },
        onSuccess: () => {
            toast({
                title: "เพิ่มรายจ่ายสำเร็จ",
                description: "บันทึกข้อมูลแล้ว (Fast Mode)"
            });

            // Background sync หลังจาก 3 วินาที
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['expense-fast'] });
            }, 3000);
        },
        onError: (error, newExpense, context) => {
            // Rollback optimistic update
            if (context?.previousExpense) {
                queryClient.setQueryData(['expense-fast'], context.previousExpense);
            }

            console.error('Error adding expense (fast):', error);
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

// Combined hook with batch operations and enhanced performance
export const useFastSheetsData = () => {
    const incomeHook = useFastIncomeData();
    const expenseHook = useFastExpenseData();
    const queryClient = useQueryClient();

    const isLoading = incomeHook.isLoadingIncome || expenseHook.isLoadingExpense;
    const hasError = incomeHook.incomeError || expenseHook.expenseError;

    // Batch mutation for multiple records
    const batchMutation = useMutation({
        mutationFn: ({ incomes, expenses }: {
            incomes: Array<Omit<Income, 'id' | 'createdAt' | 'updatedAt'>>;
            expenses: Array<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>;
        }) => batchAddRecords(incomes, expenses),
        onMutate: async ({ incomes, expenses }) => {
            // Cancel outgoing refetches
            await queryClient.cancelQueries({ queryKey: ['income-fast'] });
            await queryClient.cancelQueries({ queryKey: ['expense-fast'] });

            // Snapshot previous values
            const previousIncome = queryClient.getQueryData(['income-fast']);
            const previousExpense = queryClient.getQueryData(['expense-fast']);

            // Optimistically update caches
            if (incomes.length > 0) {
                const optimisticIncomes = incomes.map((income, index) => ({
                    id: `temp_income_${Date.now()}_${index}`,
                    ...income,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }));

                queryClient.setQueryData(['income-fast'], (old: Income[] = []) => [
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

                queryClient.setQueryData(['expense-fast'], (old: Expense[] = []) => [
                    ...optimisticExpenses,
                    ...old
                ]);
            }

            return { previousIncome, previousExpense };
        },
        onSuccess: (_, { incomes, expenses }) => {
            toast({
                title: "บันทึกข้อมูลสำเร็จ",
                description: `เพิ่มรายรับ ${incomes.length} รายการ และรายจ่าย ${expenses.length} รายการ`
            });

            // Background sync หลังจาก 3 วินาที
            setTimeout(() => {
                queryClient.invalidateQueries({ queryKey: ['income-fast'] });
                queryClient.invalidateQueries({ queryKey: ['expense-fast'] });
            }, 3000);
        },
        onError: (error, _, context) => {
            // Rollback optimistic updates
            if (context?.previousIncome) {
                queryClient.setQueryData(['income-fast'], context.previousIncome);
            }
            if (context?.previousExpense) {
                queryClient.setQueryData(['expense-fast'], context.previousExpense);
            }

            console.error('Error in batch operation:', error);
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

    // Force refresh (clear cache and refetch)
    const forceRefresh = async () => {
        apiClient.clearCache();
        await refetchAll();
    };

    // Get cache status
    const getCacheInfo = () => {
        return apiClient.getCacheStatus();
    };

    return {
        ...incomeHook,
        ...expenseHook,
        isLoading,
        hasError,
        refetchAll,
        forceRefresh,
        getCacheInfo,
        // Batch operations
        batchAdd: batchMutation.mutate,
        isBatchAdding: batchMutation.isPending,
        // Individual operations (optimized)
        addIncome: incomeHook.addIncome,
        addExpense: expenseHook.addExpense
    };
};

// Hook for performance monitoring
export const usePerformanceMonitor = () => {
    const [metrics, setMetrics] = useState({
        requestCount: 0,
        averageResponseTime: 0,
        cacheHitRate: 0,
        errorRate: 0
    });

    useEffect(() => {
        // Monitor performance metrics
        const interval = setInterval(() => {
            const cacheInfo = apiClient.getCacheStatus();
            setMetrics(prev => ({
                ...prev,
                cacheSize: cacheInfo.size,
                cachedKeys: cacheInfo.keys
            }));
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    return metrics;
};