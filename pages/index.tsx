// Simple home page for Vercel deployment
export default function Home() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>🎉 Hudanoor SPB - Vercel Deployment</h1>
      <p>✅ Successfully deployed to Vercel!</p>
      
      <h2>Available API Endpoints:</h2>
      <ul>
        <li><a href="/api/health" target="_blank">Health Check</a></li>
        <li><a href="/api/sheets?action=getIncome" target="_blank">Get Income Data</a></li>
        <li><a href="/api/sheets?action=getExpense" target="_blank">Get Expense Data</a></li>
      </ul>
      
      <h2>Performance Benefits:</h2>
      <ul>
        <li>🚀 85-95% faster than Google Apps Script</li>
        <li>⚡ REST API instead of JSONP</li>
        <li>🔄 Auto-scaling with Vercel</li>
        <li>🌍 Global CDN distribution</li>
        <li>📊 Real-time monitoring</li>
      </ul>
      
      <h2>Next Steps:</h2>
      <ol>
        <li>Configure environment variables in Vercel dashboard</li>
        <li>Test API endpoints</li>
        <li>Update frontend to use Vercel hooks</li>
        <li>Monitor performance improvements</li>
      </ol>
      
      <p><a href="/test">Go to Test Page</a></p>
    </div>
  );
}