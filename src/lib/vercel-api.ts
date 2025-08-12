// Vercel API client - เร็วกว่า Google Apps Script มาก
import { Income, Expense } from '@/types';

// Configuration
const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? `${window.location.origin}/api`
  : 'http://localhost:3001/api';

const REQUEST_TIMEOUT = 10000; // 10 seconds
const MAX_RETRIES = 3;

// Enhanced fetch with retry logic
const fetchWithRetry = async (url: string, options: RequestInit = {}, retries = MAX_RETRIES): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    
    if (retries > 0 && error instanceof Error) {
      console.log(`Request failed, retrying... (${retries} attempts left)`);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
      return fetchWithRetry(url, options, retries - 1);
    }
    
    throw error;
  }
};

// API functions
export const getIncomeDataVercel = async (): Promise<Income[]> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=getIncome`);
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching income data from Vercel:', error);
    throw error;
  }
};

export const getExpenseDataVercel = async (): Promise<Expense[]> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=getExpense`);
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching expense data from Vercel:', error);
    throw error;
  }
};

export const addIncomeRecordVercel = async (income: Omit<Income, 'id' | 'createdAt' | 'updatedAt'>): Promise<Income> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=addIncome`, {
      method: 'POST',
      body: JSON.stringify(income),
    });
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error adding income record to Vercel:', error);
    throw error;
  }
};

export const addExpenseRecordVercel = async (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<Expense> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=addExpense`, {
      method: 'POST',
      body: JSON.stringify(expense),
    });
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error adding expense record to Vercel:', error);
    throw error;
  }
};

// Batch operations - เร็วมาก!
export const batchAddRecordsVercel = async (
  incomes: Array<Omit<Income, 'id' | 'createdAt' | 'updatedAt'>>,
  expenses: Array<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<{ incomes: Income[]; expenses: Expense[] }> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=batchAdd`, {
      method: 'POST',
      body: JSON.stringify({ incomes, expenses }),
    });
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error in batch operation with Vercel:', error);
    throw error;
  }
};

// Task operations
export const getTasksDataVercel = async (): Promise<any[]> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=getTasks`);
    const result = await response.json();
    return result.data || [];
  } catch (error) {
    console.error('Error fetching tasks data from Vercel:', error);
    throw error;
  }
};

export const addTaskRecordVercel = async (task: any): Promise<any> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=addTask`, {
      method: 'POST',
      body: JSON.stringify(task),
    });
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error adding task record to Vercel:', error);
    throw error;
  }
};

export const updateTaskRecordVercel = async (taskId: string, updates: any): Promise<any> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/sheets?action=updateTask`, {
      method: 'PUT',
      body: JSON.stringify({ id: taskId, ...updates }),
    });
    
    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error('Error updating task record in Vercel:', error);
    throw error;
  }
};

export const deleteTaskRecordVercel = async (taskId: string): Promise<void> => {
  try {
    await fetchWithRetry(`${API_BASE_URL}/sheets?action=deleteTask`, {
      method: 'DELETE',
      body: JSON.stringify({ id: taskId }),
    });
  } catch (error) {
    console.error('Error deleting task record in Vercel:', error);
    throw error;
  }
};

// Health check
export const healthCheckVercel = async (): Promise<boolean> => {
  try {
    const response = await fetchWithRetry(`${API_BASE_URL}/health`);
    return response.ok;
  } catch (error) {
    console.error('Vercel API health check failed:', error);
    return false;
  }
};

// Performance comparison
export const performanceTest = async () => {
  const startTime = Date.now();
  
  try {
    await Promise.all([
      getIncomeDataVercel(),
      getExpenseDataVercel()
    ]);
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log(`Vercel API performance: ${duration}ms`);
    return { success: true, duration };
  } catch (error) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.error(`Vercel API failed after ${duration}ms:`, error);
    return { success: false, duration, error };
  }
};