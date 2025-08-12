// Express.js server for Google Sheets operations (for local development)
import express from 'express';
import cors from 'cors';
import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';

const app = express();
const PORT = 3001; // Different port to avoid conflict

// Middleware
app.use(cors());
app.use(express.json());

// Types
interface Income {
  id?: string;
  date: string;
  channel: 'online' | 'store';
  branch_or_platform: string;
  product_name: string;
  product_category: string;
  quantity: number;
  amount: number;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface Expense {
  id?: string;
  date: string;
  channel: 'online' | 'store';
  branch_or_platform: string;
  expense_item: string;
  expense_category: string;
  cost: number;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Google Sheets configuration
const SPREADSHEET_ID = process.env.GOOGLE_SHEETS_ID || '';
const GOOGLE_SERVICE_ACCOUNT_EMAIL = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '';
const GOOGLE_PRIVATE_KEY = (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n');

// Sheet names
const INCOME_SHEET = 'รายรับ';
const EXPENSE_SHEET = 'รายจ่าย';

// Initialize Google Sheets
const initializeGoogleSheets = async () => {
  try {
    const serviceAccountAuth = new JWT({
      email: GOOGLE_SERVICE_ACCOUNT_EMAIL,
      key: GOOGLE_PRIVATE_KEY,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    const doc = new GoogleSpreadsheet(SPREADSHEET_ID, serviceAccountAuth);
    await doc.loadInfo();
    
    console.log('Google Sheets initialized successfully');
    console.log('Sheet title:', doc.title);
    
    return doc;
  } catch (error) {
    console.error('Failed to initialize Google Sheets:', error);
    throw error;
  }
};

// Helper functions
const parseIncomeRow = (row: any): Income => ({
  id: row.get('ID') || `income_${Date.now()}`,
  date: row.get('วันที่') || new Date().toISOString(),
  channel: row.get('ช่องทาง') || 'store',
  branch_or_platform: row.get('สาขา/แพลตฟอร์ม') || '',
  product_name: row.get('ชื่อสินค้า') || '',
  product_category: row.get('หมวดหมู่สินค้า') || '',
  quantity: parseInt(row.get('จำนวน')) || 0,
  amount: parseFloat(row.get('ยอดเงิน')) || 0,
  note: row.get('หมายเหตุ') || '',
  createdAt: row.get('สร้างเมื่อ') || new Date().toISOString(),
  updatedAt: row.get('แก้ไขเมื่อ') || new Date().toISOString()
});

const parseExpenseRow = (row: any): Expense => ({
  id: row.get('ID') || `expense_${Date.now()}`,
  date: row.get('วันที่') || new Date().toISOString(),
  channel: row.get('ช่องทาง') || 'store',
  branch_or_platform: row.get('สาขา/แพลตฟอร์ม') || '',
  expense_item: row.get('รายการค่าใช้จ่าย') || '',
  expense_category: row.get('หมวดหมู่ค่าใช้จ่าย') || '',
  cost: parseFloat(row.get('ยอดเงิน')) || 0,
  note: row.get('หมายเหตุ') || '',
  createdAt: row.get('สร้างเมื่อ') || new Date().toISOString(),
  updatedAt: row.get('แก้ไขเมื่อ') || new Date().toISOString()
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Main API endpoint
app.all('/api/sheets', async (req, res) => {
  try {
    const { action } = req.query;
    console.log('API request:', { action, method: req.method });

    const doc = await initializeGoogleSheets();

    switch (action) {
      case 'getIncome':
        return await getIncomeData(doc, res);
      
      case 'getExpense':
        return await getExpenseData(doc, res);
      
      case 'addIncome':
        return await addIncomeRecord(doc, req, res);
      
      case 'addExpense':
        return await addExpenseRecord(doc, req, res);
      
      case 'batchAdd':
        return await batchAddRecords(doc, req, res);
      
      default:
        return res.status(400).json({ error: 'Invalid action', availableActions: ['getIncome', 'getExpense', 'addIncome', 'addExpense', 'batchAdd'] });
    }
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error',
      stack: process.env.NODE_ENV === 'development' ? (error as Error).stack : undefined
    });
  }
});

// Income operations
async function getIncomeData(doc: GoogleSpreadsheet, res: express.Response) {
  try {
    console.log('Getting income data...');
    const sheet = doc.sheetsByTitle[INCOME_SHEET];
    if (!sheet) {
      console.error('Income sheet not found. Available sheets:', Object.keys(doc.sheetsByTitle));
      return res.status(404).json({ 
        error: 'Income sheet not found',
        availableSheets: Object.keys(doc.sheetsByTitle)
      });
    }

    const rows = await sheet.getRows();
    console.log(`Found ${rows.length} income rows`);
    
    const incomes = rows.map(parseIncomeRow);
    
    return res.status(200).json({ data: incomes, count: incomes.length });
  } catch (error) {
    console.error('Error getting income data:', error);
    return res.status(500).json({ error: 'Failed to get income data', details: (error as Error).message });
  }
}

async function addIncomeRecord(doc: GoogleSpreadsheet, req: express.Request, res: express.Response) {
  try {
    console.log('Adding income record:', req.body);
    const sheet = doc.sheetsByTitle[INCOME_SHEET];
    if (!sheet) {
      return res.status(404).json({ error: 'Income sheet not found' });
    }

    const incomeData: Income = req.body;
    const now = new Date().toISOString();
    const id = `income_${Date.now()}`;
    
    const newRow = await sheet.addRow({
      'ID': id,
      'วันที่': incomeData.date,
      'ช่องทาง': incomeData.channel,
      'สาขา/แพลตฟอร์ม': incomeData.branch_or_platform,
      'ชื่อสินค้า': incomeData.product_name,
      'หมวดหมู่สินค้า': incomeData.product_category,
      'จำนวน': incomeData.quantity,
      'ยอดเงิน': incomeData.amount,
      'หมายเหตุ': incomeData.note || '',
      'สร้างเมื่อ': now,
      'แก้ไขเมื่อ': now
    });

    console.log('Income record added successfully');
    return res.status(201).json({ 
      success: true, 
      data: { ...incomeData, id, createdAt: now, updatedAt: now }
    });
  } catch (error) {
    console.error('Error adding income record:', error);
    return res.status(500).json({ error: 'Failed to add income record', details: (error as Error).message });
  }
}

// Expense operations
async function getExpenseData(doc: GoogleSpreadsheet, res: express.Response) {
  try {
    console.log('Getting expense data...');
    const sheet = doc.sheetsByTitle[EXPENSE_SHEET];
    if (!sheet) {
      console.error('Expense sheet not found. Available sheets:', Object.keys(doc.sheetsByTitle));
      return res.status(404).json({ 
        error: 'Expense sheet not found',
        availableSheets: Object.keys(doc.sheetsByTitle)
      });
    }

    const rows = await sheet.getRows();
    console.log(`Found ${rows.length} expense rows`);
    
    const expenses = rows.map(parseExpenseRow);
    
    return res.status(200).json({ data: expenses, count: expenses.length });
  } catch (error) {
    console.error('Error getting expense data:', error);
    return res.status(500).json({ error: 'Failed to get expense data', details: (error as Error).message });
  }
}

async function addExpenseRecord(doc: GoogleSpreadsheet, req: express.Request, res: express.Response) {
  try {
    console.log('Adding expense record:', req.body);
    const sheet = doc.sheetsByTitle[EXPENSE_SHEET];
    if (!sheet) {
      return res.status(404).json({ error: 'Expense sheet not found' });
    }

    const expenseData: Expense = req.body;
    const now = new Date().toISOString();
    const id = `expense_${Date.now()}`;
    
    const newRow = await sheet.addRow({
      'ID': id,
      'วันที่': expenseData.date,
      'ช่องทาง': expenseData.channel,
      'สาขา/แพลตฟอร์ม': expenseData.branch_or_platform,
      'รายการค่าใช้จ่าย': expenseData.expense_item,
      'หมวดหมู่ค่าใช้จ่าย': expenseData.expense_category,
      'ยอดเงิน': expenseData.cost,
      'หมายเหตุ': expenseData.note || '',
      'สร้างเมื่อ': now,
      'แก้ไขเมื่อ': now
    });

    console.log('Expense record added successfully');
    return res.status(201).json({ 
      success: true, 
      data: { ...expenseData, id, createdAt: now, updatedAt: now }
    });
  } catch (error) {
    console.error('Error adding expense record:', error);
    return res.status(500).json({ error: 'Failed to add expense record', details: (error as Error).message });
  }
}

// Batch operations
async function batchAddRecords(doc: GoogleSpreadsheet, req: express.Request, res: express.Response) {
  try {
    console.log('Batch adding records:', req.body);
    const { incomes = [], expenses = [] } = req.body;
    const results = { incomes: [], expenses: [] };
    const now = new Date().toISOString();

    // Add incomes
    if (incomes.length > 0) {
      const incomeSheet = doc.sheetsByTitle[INCOME_SHEET];
      if (incomeSheet) {
        const incomeRows = incomes.map((income: Income, index: number) => ({
          'ID': `income_${Date.now()}_${index}`,
          'วันที่': income.date,
          'ช่องทาง': income.channel,
          'สาขา/แพลตฟอร์ม': income.branch_or_platform,
          'ชื่อสินค้า': income.product_name,
          'หมวดหมู่สินค้า': income.product_category,
          'จำนวน': income.quantity,
          'ยอดเงิน': income.amount,
          'หมายเหตุ': income.note || '',
          'สร้างเมื่อ': now,
          'แก้ไขเมื่อ': now
        }));
        
        await incomeSheet.addRows(incomeRows);
        results.incomes = incomeRows;
        console.log(`Added ${incomes.length} income records`);
      }
    }

    // Add expenses
    if (expenses.length > 0) {
      const expenseSheet = doc.sheetsByTitle[EXPENSE_SHEET];
      if (expenseSheet) {
        const expenseRows = expenses.map((expense: Expense, index: number) => ({
          'ID': `expense_${Date.now()}_${index}`,
          'วันที่': expense.date,
          'ช่องทาง': expense.channel,
          'สาขา/แพลตฟอร์ม': expense.branch_or_platform,
          'รายการค่าใช้จ่าย': expense.expense_item,
          'หมวดหมู่ค่าใช้จ่าย': expense.expense_category,
          'ยอดเงิน': expense.cost,
          'หมายเหตุ': expense.note || '',
          'สร้างเมื่อ': now,
          'แก้ไขเมื่อ': now
        }));
        
        await expenseSheet.addRows(expenseRows);
        results.expenses = expenseRows;
        console.log(`Added ${expenses.length} expense records`);
      }
    }

    return res.status(201).json({ 
      success: true, 
      data: results,
      message: `Added ${incomes.length} incomes and ${expenses.length} expenses`
    });
  } catch (error) {
    console.error('Error in batch operation:', error);
    return res.status(500).json({ error: 'Failed to batch add records', details: (error as Error).message });
  }
}

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Express server running on http://localhost:${PORT}`);
  console.log(`📊 API endpoint: http://localhost:${PORT}/api/sheets`);
  console.log(`❤️  Health check: http://localhost:${PORT}/health`);
  
  // Test environment variables
  console.log('Environment check:');
  console.log('- GOOGLE_SHEETS_ID:', SPREADSHEET_ID ? '✅ Set' : '❌ Missing');
  console.log('- GOOGLE_SERVICE_ACCOUNT_EMAIL:', GOOGLE_SERVICE_ACCOUNT_EMAIL ? '✅ Set' : '❌ Missing');
  console.log('- GOOGLE_PRIVATE_KEY:', GOOGLE_PRIVATE_KEY ? '✅ Set' : '❌ Missing');
});

export default app;