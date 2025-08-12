// Enhanced API client with better performance
import { Income, Expense } from '@/types';

// Configuration
const WEB_APP_URL = import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL || '';
const REQUEST_TIMEOUT = 8000; // 8 seconds timeout
const MAX_RETRIES = 2;

// Request queue for batch operations
interface QueuedRequest {
  id: string;
  action: string;
  data: any;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}

class APIClient {
  private requestQueue: QueuedRequest[] = [];
  private isProcessingQueue = false;
  private requestCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_DURATION = 2 * 60 * 1000; // 2 minutes

  // Enhanced JSONP with timeout and retry
  private fetchWithJsonp(url: string, retries = MAX_RETRIES): Promise<any> {
    return new Promise((resolve, reject) => {
      const attempt = (retriesLeft: number) => {
        const callbackName = `jsonp_callback_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
        const script = document.createElement('script');
        let timeoutId: NodeJS.Timeout;
        
        // Set up global callback
        (window as any)[callbackName] = (data: any) => {
          clearTimeout(timeoutId);
          document.head.removeChild(script);
          delete (window as any)[callbackName];
          resolve(data);
        };
        
        // Handle errors
        script.onerror = () => {
          clearTimeout(timeoutId);
          document.head.removeChild(script);
          delete (window as any)[callbackName];
          
          if (retriesLeft > 0) {
            console.log(`Request failed, retrying... (${retriesLeft} attempts left)`);
            setTimeout(() => attempt(retriesLeft - 1), 1000);
          } else {
            reject(new Error('JSONP request failed after all retries'));
          }
        };
        
        // Add callback parameter to URL
        const separator = url.includes('?') ? '&' : '?';
        script.src = `${url}${separator}callback=${callbackName}&_t=${Date.now()}`;
        
        document.head.appendChild(script);
        
        // Timeout
        timeoutId = setTimeout(() => {
          if ((window as any)[callbackName]) {
            document.head.removeChild(script);
            delete (window as any)[callbackName];
            
            if (retriesLeft > 0) {
              console.log(`Request timeout, retrying... (${retriesLeft} attempts left)`);
              attempt(retriesLeft - 1);
            } else {
              reject(new Error('JSONP request timeout after all retries'));
            }
          }
        }, REQUEST_TIMEOUT);
      };
      
      attempt(retries);
    });
  }

  // Cache management
  private getCachedData(key: string): any | null {
    const cached = this.requestCache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }
    this.requestCache.delete(key);
    return null;
  }

  private setCachedData(key: string, data: any): void {
    this.requestCache.set(key, { data, timestamp: Date.now() });
  }

  // Batch request processing
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) return;
    
    this.isProcessingQueue = true;
    const batch = this.requestQueue.splice(0, 5); // Process 5 requests at a time
    
    try {
      await Promise.all(
        batch.map(async (request) => {
          try {
            const params = new URLSearchParams({
              action: request.action,
              data: JSON.stringify(request.data),
              batchId: request.id
            });
            
            const result = await this.fetchWithJsonp(`${WEB_APP_URL}?${params.toString()}`);
            request.resolve(result);
          } catch (error) {
            request.reject(error);
          }
        })
      );
    } finally {
      this.isProcessingQueue = false;
      
      // Process remaining queue
      if (this.requestQueue.length > 0) {
        setTimeout(() => this.processQueue(), 100);
      }
    }
  }

  // Add request to queue
  private queueRequest(action: string, data: any): Promise<any> {
    return new Promise((resolve, reject) => {
      const request: QueuedRequest = {
        id: `${Date.now()}_${Math.random()}`,
        action,
        data,
        resolve,
        reject
      };
      
      this.requestQueue.push(request);
      this.processQueue();
    });
  }

  // Get data with caching
  async getData(action: string, useCache = true): Promise<any> {
    if (!WEB_APP_URL) {
      throw new Error('Google Apps Script Web App URL ยังไม่ได้ตั้งค่า');
    }

    const cacheKey = `${action}`;
    
    if (useCache) {
      const cached = this.getCachedData(cacheKey);
      if (cached) {
        console.log(`Using cached data for ${action}`);
        return cached;
      }
    }

    try {
      const data = await this.fetchWithJsonp(`${WEB_APP_URL}?action=${action}&_t=${Date.now()}`);
      this.setCachedData(cacheKey, data);
      return data;
    } catch (error) {
      console.error(`Error fetching ${action}:`, error);
      throw error;
    }
  }

  // Add data with queueing
  async addData(action: string, data: any): Promise<any> {
    if (!WEB_APP_URL) {
      throw new Error('Google Apps Script Web App URL ยังไม่ได้ตั้งค่า');
    }

    try {
      const result = await this.queueRequest(action, data);
      
      // Invalidate related cache
      if (action === 'addIncome') {
        this.requestCache.delete('getIncome');
      } else if (action === 'addExpense') {
        this.requestCache.delete('getExpense');
      }
      
      return result;
    } catch (error) {
      console.error(`Error adding ${action}:`, error);
      throw error;
    }
  }

  // Batch operations
  async batchAdd(operations: Array<{ action: string; data: any }>): Promise<any[]> {
    if (!WEB_APP_URL) {
      throw new Error('Google Apps Script Web App URL ยังไม่ได้ตั้งค่า');
    }

    try {
      const results = await Promise.all(
        operations.map(op => this.queueRequest(op.action, op.data))
      );
      
      // Clear all caches after batch operation
      this.requestCache.clear();
      
      return results;
    } catch (error) {
      console.error('Error in batch operation:', error);
      throw error;
    }
  }

  // Clear cache manually
  clearCache(): void {
    this.requestCache.clear();
  }

  // Get cache status
  getCacheStatus(): { size: number; keys: string[] } {
    return {
      size: this.requestCache.size,
      keys: Array.from(this.requestCache.keys())
    };
  }
}

// Export singleton instance
export const apiClient = new APIClient();

// Helper functions using the enhanced client
export const getIncomeDataFast = async (): Promise<Income[]> => {
  const data = await apiClient.getData('getIncome');
  return parseIncomeData(data.values || []);
};

export const getExpenseDataFast = async (): Promise<Expense[]> => {
  const data = await apiClient.getData('getExpense');
  return parseExpenseData(data.values || []);
};

export const addIncomeRecordFast = async (income: Omit<Income, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
  await apiClient.addData('addIncome', income);
};

export const addExpenseRecordFast = async (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<void> => {
  await apiClient.addData('addExpense', expense);
};

// Batch operations
export const batchAddRecords = async (
  incomes: Array<Omit<Income, 'id' | 'createdAt' | 'updatedAt'>>,
  expenses: Array<Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> => {
  const operations = [
    ...incomes.map(income => ({ action: 'addIncome', data: income })),
    ...expenses.map(expense => ({ action: 'addExpense', data: expense }))
  ];
  
  await apiClient.batchAdd(operations);
};

// Helper functions (same as before)
const parseIncomeData = (rows: any[][]): Income[] => {
  if (!rows || rows.length <= 1) return [];
  
  return rows.slice(1).map((row, index) => ({
    id: row[0] || `income_${index + 1}`,
    date: row[1] || new Date().toISOString(),
    channel: row[2] || 'store',
    branch_or_platform: row[3] || '',
    product_name: row[4] || '',
    product_category: row[5] || '',
    quantity: parseInt(row[6]) || 0,
    amount: parseFloat(row[7]) || 0,
    note: row[8] || '',
    createdAt: row[9] || new Date().toISOString(),
    updatedAt: row[10] || new Date().toISOString()
  }));
};

const parseExpenseData = (rows: any[][]): Expense[] => {
  if (!rows || rows.length <= 1) return [];
  
  return rows.slice(1).map((row, index) => ({
    id: row[0] || `expense_${index + 1}`,
    date: row[1] || new Date().toISOString(),
    channel: row[2] || 'store',
    branch_or_platform: row[3] || '',
    expense_item: row[4] || '',
    expense_category: row[5] || '',
    cost: parseFloat(row[6]) || 0,
    note: row[7] || '',
    createdAt: row[8] || new Date().toISOString(),
    updatedAt: row[9] || new Date().toISOString()
  }));
};