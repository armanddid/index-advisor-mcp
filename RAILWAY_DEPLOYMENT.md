# Railway Deployment Guide

This guide explains how to deploy the Crypto Advisory API to Railway for use with ChatGPT Custom GPTs.

## Why Deploy to Railway?

ChatGPT Custom GPTs can't access local servers, so we need to deploy the REST API to a cloud platform. Railway is perfect because:
- ✅ Free tier available
- ✅ Easy deployment from GitHub
- ✅ Automatic HTTPS
- ✅ Environment variable management
- ✅ Logs and monitoring

## Prerequisites

- [x] GitHub account with the code pushed
- [ ] Railway account (sign up at https://railway.app)
- [ ] n8n webhook URL ready

## Deployment Steps

### Step 1: Sign Up for Railway

1. Go to https://railway.app
2. Click "Login" and sign in with GitHub
3. Authorize Railway to access your GitHub account

### Step 2: Create New Project

1. Click "New Project"
2. Select "Deploy from GitHub repo"
3. Choose `armanddid/index-advisor-mcp`
4. Railway will detect it's a Node.js project

### Step 3: Configure Environment Variables

In the Railway dashboard:

1. Click on your project
2. Go to "Variables" tab
3. Add these environment variables:

```
N8N_WEBHOOK_URL=https://your-instance.app.n8n.cloud/webhook/crypto-advisory
PORT=3000
WEBHOOK_TIMEOUT_MS=60000
API_KEY=your-secret-api-key-here
```

**Important**: 
- Replace `N8N_WEBHOOK_URL` with your actual n8n webhook URL
- Set a strong `API_KEY` to secure your API
- `PORT` is automatically set by Railway, but 3000 is the default

### Step 4: Deploy

1. Railway will automatically build and deploy
2. Wait for deployment to complete (2-3 minutes)
3. You'll get a URL like: `https://index-advisor-mcp-production.up.railway.app`

### Step 5: Test the Deployment

**Health Check:**
```bash
curl https://your-railway-url.up.railway.app/health
```

Expected response:
```json
{
  "status": "healthy",
  "service": "crypto-advisory-api",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "n8nWebhookConfigured": true
}
```

**Test Advisory Endpoint:**
```bash
curl -X POST https://your-railway-url.up.railway.app/api/advisory/ask \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-secret-api-key-here" \
  -d '{
    "query": "What was Bitcoin'\''s return over the past year?",
    "context": {
      "assets": ["bitcoin"],
      "period": "1y"
    }
  }'
```

Expected response:
```json
{
  "success": true,
  "query": "What was Bitcoin's return over the past year?",
  "response": "Based on CoinGecko data, Bitcoin returned approximately X% over the past year...",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Step 6: Get OpenAPI Spec

Visit: `https://your-railway-url.up.railway.app/openapi.json`

This is the spec you'll use to configure ChatGPT Custom GPT Actions.

## Configure ChatGPT Custom GPT

### Step 1: Create Custom GPT

1. Go to https://chat.openai.com
2. Click your profile → "My GPTs"
3. Click "Create a GPT"

### Step 2: Configure Instructions

In the "Configure" tab:

**Name**: Crypto Portfolio Advisor

**Description**: Expert crypto portfolio advisor that analyzes portfolios using real historical data from CoinGecko

**Instructions**:
```
You are an expert crypto portfolio advisor with access to real-time historical data from CoinGecko.

Your capabilities:
- Analyze crypto portfolio allocations
- Calculate historical returns and risk metrics
- Research individual crypto assets
- Compare different portfolio strategies
- Provide investment recommendations

When a user asks about crypto portfolios or assets:
1. Use the ask_advisory_agent action to fetch real data
2. Present the analysis in a clear, structured format
3. Explain risk metrics and their implications
4. Provide actionable recommendations

Always base your advice on the real data from the advisory agent, not on your training data.
```

### Step 3: Add Actions

1. Click "Create new action"
2. In "Authentication", select "API Key"
   - Auth Type: "Custom"
   - Custom Header Name: `X-API-Key`
   - API Key: `your-secret-api-key-here`

3. In "Schema", paste your OpenAPI spec:
   - Go to `https://your-railway-url.up.railway.app/openapi.json`
   - Copy the entire JSON
   - Paste it into the Schema field

4. Click "Test" to verify it works

### Step 4: Test Your Custom GPT

Try asking:
```
"I want to create a crypto index with 40% Bitcoin, 30% Ethereum, 20% Solana, and 10% NEAR. 
Can you analyze the historical performance over the past year?"
```

The GPT should call your Railway API, which calls n8n, which returns the analysis!

## Monitoring & Logs

### View Logs in Railway

1. Go to your Railway project
2. Click "Deployments"
3. Click on the latest deployment
4. View logs in real-time

### Check n8n Execution Logs

1. Go to n8n Cloud
2. Click "Executions"
3. See all webhook calls and their results

## Troubleshooting

### Deployment Fails

**Check**:
- Is `package.json` correct?
- Are all dependencies listed?
- Is `railway.json` present?

**Fix**: Check Railway build logs for specific errors

### API Returns 502 (Bad Gateway)

**Check**:
- Is n8n webhook URL correct in Railway environment variables?
- Is n8n workflow activated?
- Test n8n webhook directly with curl

**Fix**: Update `N8N_WEBHOOK_URL` in Railway variables

### API Returns 401 (Unauthorized)

**Check**:
- Is API key correct in ChatGPT Custom GPT?
- Is API key set in Railway environment variables?

**Fix**: Update API key in both places

### API Returns 504 (Timeout)

**Check**:
- Is n8n workflow taking too long?
- Check n8n execution logs

**Fix**: Increase `WEBHOOK_TIMEOUT_MS` in Railway variables

### ChatGPT Can't Call the API

**Check**:
- Is OpenAPI spec correct?
- Is API key configured in ChatGPT Actions?
- Test the endpoint with curl first

**Fix**: Verify OpenAPI spec and authentication

## Updating the Deployment

### Method 1: Push to GitHub (Automatic)

```bash
# Make changes to your code
git add .
git commit -m "Update API"
git push

# Railway automatically redeploys!
```

### Method 2: Manual Redeploy

1. Go to Railway dashboard
2. Click "Deployments"
3. Click "Redeploy"

## Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `N8N_WEBHOOK_URL` | Yes | - | Your n8n webhook URL |
| `PORT` | No | 3000 | Server port (Railway sets this) |
| `WEBHOOK_TIMEOUT_MS` | No | 60000 | Timeout for n8n requests (ms) |
| `API_KEY` | Recommended | - | API key for securing endpoints |

## Cost Estimate

**Railway Free Tier**:
- $5 credit per month
- Enough for ~500-1000 requests/month
- Perfect for testing and personal use

**Railway Pro Plan** ($20/month):
- Unlimited usage
- Better performance
- Priority support

## Security Best Practices

1. **Always set an API_KEY** - Don't leave your API open
2. **Use HTTPS** - Railway provides this automatically
3. **Rotate API keys** - Change them periodically
4. **Monitor usage** - Check Railway metrics
5. **Rate limiting** - Consider adding rate limiting for production

## Next Steps

After deployment:
1. ✅ Test the API with curl
2. ✅ Configure ChatGPT Custom GPT
3. ✅ Test the full flow
4. ✅ Share your Custom GPT (optional)
5. ✅ Monitor usage and costs

## Support

- **Railway Docs**: https://docs.railway.app
- **Railway Discord**: https://discord.gg/railway
- **Project Issues**: https://github.com/armanddid/index-advisor-mcp/issues

---

**Status**: Ready to deploy! 🚀

Follow the steps above and you'll have your API running on Railway in under 10 minutes!

