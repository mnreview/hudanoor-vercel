// Simple test page for Vercel deployment
export default function TestPage() {
  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h1>🚀 Vercel Deployment Test</h1>
      <p>✅ Next.js is working!</p>
      <p>✅ TypeScript is working!</p>
      <p>✅ API routes should be available at:</p>
      <ul>
        <li><a href="/api/health" target="_blank">/api/health</a></li>
        <li><a href="/api/sheets?action=getIncome" target="_blank">/api/sheets?action=getIncome</a></li>
      </ul>
      
      <h2>Environment Check:</h2>
      <p>NODE_ENV: {process.env.NODE_ENV}</p>
      
      <h2>Next Steps:</h2>
      <ol>
        <li>Add environment variables in Vercel dashboard</li>
        <li>Test API endpoints</li>
        <li>Update frontend to use Vercel API</li>
      </ol>
    </div>
  );
}