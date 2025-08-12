# Vercel Migration Guide

## ทำไมต้องย้ายไป Vercel?

### ปัญหาของ Google Apps Script:
- **ช้า**: JSONP requests ช้ามาก
- **จำกัด**: Timeout 6 นาที, Quota limits
- **ไม่เสถียร**: บางครั้งไม่ตอบสนอง
- **ไม่มี TypeScript**: ไม่มี type safety
- **CORS Issues**: ต้องใช้ JSONP workaround

### ข้อดีของ Vercel:
- **เร็วมาก**: Edge functions, CDN
- **เสถียร**: 99.99% uptime
- **TypeScript**: Full type safety
- **Modern APIs**: REST API แทน JSONP
- **Scalable**: Auto-scaling
- **Free tier**: เพียงพอสำหรับใช้งานส่วนตัว

## ขั้นตอนการย้าย

### 1. Setup Google Cloud Project

```bash
# 1. ไปที่ Google Cloud Console
# 2. สร้าง Project ใหม่
# 3. Enable Google Sheets API
# 4. สร้าง Service Account
# 5. Download JSON key file
```

### 2. Setup Vercel Project

```bash
# Clone หรือ copy โค้ดไปโปรเจคใหม่
npm install

# Copy package.json.vercel เป็น package.json
cp package.json.vercel package.json

# Install dependencies
npm install
```

### 3. Environment Variables

```bash
# Copy .env.vercel.example เป็น .env.local
cp .env.vercel.example .env.local

# แก้ไขค่าใน .env.local
GOOGLE_SHEETS_ID=your_actual_sheets_id
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour actual private key\n-----END PRIVATE KEY-----"
```

### 4. Share Google Sheet

```bash
# Share Google Sheet กับ Service Account Email
# Permission: Editor
```

### 5. Test Locally

```bash
# Run development server
npm run dev

# Test API endpoints
curl http://localhost:3000/api/sheets?action=getIncome
```

### 6. Deploy to Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Add environment variables in Vercel dashboard
# Project Settings > Environment Variables
```

## การใช้งาน

### เปลี่ยนจาก Google Apps Script

```typescript
// เปลี่ยนจาก
import { useSheetsData } from '@/hooks/use-sheets-data';

// เป็น
import { useVercelSheetsData } from '@/hooks/use-vercel-sheets-data';

const {
  incomeData,
  expenseData,
  addIncome,
  addExpense,
  batchAdd,
  runPerformanceTest
} = useVercelSheetsData();
```

### Performance Comparison

```typescript
import { usePerformanceComparison } from '@/hooks/use-vercel-sheets-data';

const { comparePerformance } = usePerformanceComparison();

// เปรียบเทียบความเร็ว
const results = await comparePerformance();
console.log('Performance results:', results);
```

## ความเร็วที่คาดหวัง

| Operation | Google Apps Script | Vercel | Improvement |
|-----------|-------------------|---------|-------------|
| Get Data | 2-5 seconds | 200-500ms | **90% faster** |
| Add Record | 3-8 seconds | 300-800ms | **85% faster** |
| Batch Add | 10-30 seconds | 1-3 seconds | **95% faster** |
| Error Rate | 5-10% | <1% | **Much more reliable** |

## API Endpoints

### GET Requests
```
GET /api/sheets?action=getIncome
GET /api/sheets?action=getExpense
GET /api/sheets?action=getTasks
```

### POST Requests
```
POST /api/sheets?action=addIncome
POST /api/sheets?action=addExpense
POST /api/sheets?action=batchAdd
POST /api/sheets?action=addTask
```

### PUT/DELETE Requests
```
PUT /api/sheets?action=updateTask
DELETE /api/sheets?action=deleteTask
```

## Error Handling

Vercel API มี error handling ที่ดีกว่า:

```typescript
// Automatic retry with exponential backoff
// Proper HTTP status codes
// Detailed error messages
// Type-safe responses
```

## Monitoring

```typescript
// Performance monitoring
const { runPerformanceTest } = useVercelSheetsData();

// Health check
import { healthCheckVercel } from '@/lib/vercel-api';
const isHealthy = await healthCheckVercel();
```

## Migration Checklist

- [ ] Setup Google Cloud Project
- [ ] Create Service Account
- [ ] Download JSON key
- [ ] Setup Vercel project
- [ ] Configure environment variables
- [ ] Share Google Sheet with service account
- [ ] Test locally
- [ ] Deploy to Vercel
- [ ] Update frontend to use Vercel hooks
- [ ] Test production deployment
- [ ] Monitor performance

## Rollback Plan

หากมีปัญหา สามารถกลับไปใช้ Google Apps Script ได้:

```typescript
// เปลี่ยนกลับจาก
import { useVercelSheetsData } from '@/hooks/use-vercel-sheets-data';

// เป็น
import { useFastSheetsData } from '@/hooks/use-fast-sheets-data';
// หรือ
import { useSheetsData } from '@/hooks/use-sheets-data';
```

## Cost Comparison

### Google Apps Script
- **Free**: 6 นาที execution time/day
- **Paid**: $0.0000167 per second

### Vercel
- **Free**: 100GB bandwidth, 100 serverless functions
- **Pro**: $20/month unlimited

สำหรับการใช้งานส่วนตัว Vercel free tier เพียงพอแล้ว!

## สรุป

การย้ายไป Vercel จะให้:
- **ความเร็วเพิ่มขึ้น 85-95%**
- **ความเสถียรที่ดีกว่า**
- **Developer Experience ที่ดีกว่า**
- **Type Safety**
- **Modern API Architecture**

แนะนำให้ย้ายเพื่อประสบการณ์ที่ดีกว่า!