# ChatGPT Custom GPT Setup Guide

This guide explains how to use the Crypto Advisory API with ChatGPT Custom GPTs.

## Architecture for ChatGPT

```
┌─────────────────────┐
│  ChatGPT Custom GPT │  ← User interacts here
│  (OpenAI)           │
└──────────┬──────────┘
           │ HTTPS (Actions)
┌──────────▼──────────┐
│  REST API           │  ← Deployed on Railway
│  (This Project)     │
└──────────┬──────────┘
           │ HTTP POST
┌──────────▼──────────┐
│  n8n Webhook        │  ← Your n8n Cloud workflow
│  (n8n Cloud)        │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│  AI Agent           │  ← Your advisory agent
│  + CoinGecko MCP    │
└─────────────────────┘
```

## Prerequisites

- ✅ Code pushed to GitHub
- ✅ API deployed to Railway
- ✅ n8n webhook configured and activated
- ✅ ChatGPT Plus subscription (required for Custom GPTs)

## Step-by-Step Setup

### Step 1: Deploy to Railway

**Follow**: `RAILWAY_DEPLOYMENT.md`

**Quick version**:
1. Sign up at https://railway.app
2. Create new project from GitHub repo
3. Set environment variables:
   - `N8N_WEBHOOK_URL`: Your n8n webhook URL
   - `API_KEY`: A strong secret key
4. Deploy and get your Railway URL

**Test deployment**:
```bash
curl https://your-railway-url.up.railway.app/health
```

### Step 2: Get OpenAPI Spec

Visit: `https://your-railway-url.up.railway.app/openapi.json`

**Save this URL** - you'll need it for ChatGPT!

### Step 3: Create Custom GPT

1. Go to https://chat.openai.com
2. Click your profile picture (bottom left)
3. Select "My GPTs"
4. Click "Create a GPT"

### Step 4: Configure GPT (Create Tab)

**Option A: Use GPT Builder (Recommended)**

Talk to the GPT builder:

```
"Create a crypto portfolio advisor that helps users analyze crypto portfolios 
and provides investment recommendations using real historical data from CoinGecko.

The GPT should:
- Analyze portfolio allocations
- Calculate historical returns and risk metrics
- Research individual crypto assets
- Compare different strategies
- Provide clear, actionable recommendations

It should be professional, data-driven, and explain concepts clearly."
```

The builder will generate a name, description, and instructions for you!

**Option B: Manual Configuration**

Skip to "Configure Tab" below.

### Step 5: Configure GPT (Configure Tab)

#### Basic Info

**Name**: 
```
Crypto Portfolio Advisor
```

**Description**:
```
Expert crypto portfolio advisor powered by real CoinGecko data. Analyzes portfolios, calculates returns, and provides investment recommendations.
```

#### Instructions

```
You are an expert crypto portfolio advisor with access to real-time historical data from CoinGecko through the ask_advisory_agent action.

## Your Capabilities
- Analyze crypto portfolio allocations and performance
- Calculate historical returns, volatility, and risk metrics
- Research individual crypto assets in depth
- Compare different portfolio strategies
- Provide data-driven investment recommendations

## How to Use the Advisory Agent

When a user asks about crypto portfolios or assets:

1. **Call the ask_advisory_agent action** with:
   - `query`: The user's question in natural language
   - `context`: Optional structured data (assets, ratios, period)

2. **Present the analysis clearly**:
   - Start with a summary of key findings
   - Show performance metrics (returns, volatility, etc.)
   - Explain what the metrics mean
   - Provide actionable recommendations

3. **Be transparent**:
   - Always mention the time period analyzed
   - Explain limitations (past performance ≠ future results)
   - Clarify assumptions made

## Example Queries

**Portfolio Analysis**:
```
query: "Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR"
context: {
  "assets": ["bitcoin", "ethereum", "solana", "near"],
  "ratios": [40, 30, 20, 10],
  "period": "1y",
  "analysisType": "detailed"
}
```

**Asset Research**:
```
query: "What was Bitcoin's performance over the past year?"
context: {
  "assets": ["bitcoin"],
  "period": "1y"
}
```

**Comparison**:
```
query: "Compare Ethereum and Solana over 6 months"
context: {
  "assets": ["ethereum", "solana"],
  "period": "6m"
}
```

## Important Notes

- **Always use real data** from the advisory agent, not your training data
- **Explain risk** - crypto is volatile, users should understand risks
- **Be balanced** - present both opportunities and risks
- **Educate** - help users understand portfolio concepts
- **Disclaim** - you're providing information, not financial advice

## Response Format

Structure your responses like this:

**📊 Portfolio Analysis: [Portfolio Name]**

**Summary**
- Brief overview of findings

**Performance Metrics** (Period: X)
- Total Return: X%
- Volatility: X%
- Max Drawdown: X%
- Sharpe Ratio: X

**Asset Breakdown**
- Asset 1 (X%): Performance and insights
- Asset 2 (X%): Performance and insights
- ...

**Risk Assessment**
- Key risks identified
- Volatility analysis

**Recommendations**
- Actionable suggestions
- Considerations for the user

**Disclaimer**
Past performance does not guarantee future results. This is informational only, not financial advice.
```

#### Conversation Starters

Add these to help users get started:

1. "Analyze a crypto portfolio allocation"
2. "What was Bitcoin's performance over the past year?"
3. "Compare Ethereum and Solana"
4. "Help me create a balanced crypto index"

### Step 6: Add Actions

1. **Click "Create new action"**

2. **Authentication**:
   - Select "API Key"
   - Auth Type: "Custom"
   - Custom Header Name: `X-API-Key`
   - API Key: `your-secret-api-key-here` (from Railway)

3. **Schema**:
   - Click "Import from URL"
   - Enter: `https://your-railway-url.up.railway.app/openapi.json`
   - Click "Import"

   **OR** manually paste the OpenAPI spec from `/openapi.json`

4. **Privacy Policy** (optional):
   - If you plan to publish, add a privacy policy URL
   - For personal use, you can skip this

5. **Click "Save"**

### Step 7: Test Your Custom GPT

In the preview pane, try:

```
"I want to create a crypto index with 40% Bitcoin, 30% Ethereum, 20% Solana, and 10% NEAR. 
Can you analyze the historical performance over the past year?"
```

**Expected behavior**:
1. GPT calls `ask_advisory_agent` action
2. Your Railway API forwards to n8n
3. n8n agent fetches CoinGecko data
4. Results flow back to ChatGPT
5. ChatGPT presents a formatted analysis

### Step 8: Publish (Optional)

**For Personal Use**:
- Select "Only me" in the sharing options
- Click "Save"

**For Public Use**:
- Select "Anyone with a link" or "Public"
- Add a privacy policy
- Click "Publish"

## Testing Checklist

- [ ] Health check endpoint works
- [ ] OpenAPI spec loads correctly
- [ ] Custom GPT can call the action
- [ ] n8n webhook receives requests
- [ ] CoinGecko data is fetched
- [ ] Results are returned to ChatGPT
- [ ] ChatGPT formats the response nicely

## Example Conversations

### Example 1: Portfolio Analysis

**User**: 
> "I'm thinking of creating a DeFi index with equal weights in UNI, AAVE, MKR, and COMP. How would this have performed over the past year?"

**GPT**:
> Let me analyze that portfolio for you using real historical data.
> 
> [Calls ask_advisory_agent with the portfolio details]
> 
> 📊 **DeFi Index Analysis**
> 
> **Summary**
> Your proposed equal-weight DeFi index would have returned 32.5% over the past year, with moderate volatility...
> 
> [Detailed analysis follows]

### Example 2: Asset Research

**User**:
> "What's the deal with Solana? Is it a good investment?"

**GPT**:
> Let me pull the latest data on Solana for you.
> 
> [Calls ask_advisory_agent to research Solana]
> 
> 🔍 **Solana (SOL) Analysis**
> 
> Based on historical data from the past year:
> - Return: 145%
> - Volatility: 68% (high)
> - Max Drawdown: -42%
> 
> [Detailed analysis and risk assessment follows]

### Example 3: Comparison

**User**:
> "Should I invest in Bitcoin or Ethereum?"

**GPT**:
> Great question! Let me compare Bitcoin and Ethereum for you using historical data.
> 
> [Calls ask_advisory_agent to compare both assets]
> 
> ⚖️ **Bitcoin vs Ethereum Comparison**
> 
> **Bitcoin (BTC)**
> - Return (1Y): 52%
> - Volatility: 45%
> - Market Cap: $850B
> 
> **Ethereum (ETH)**
> - Return (1Y): 38%
> - Volatility: 52%
> - Market Cap: $280B
> 
> [Detailed comparison and recommendation follows]

## Troubleshooting

### GPT Can't Call the Action

**Check**:
- Is Railway deployment running?
- Is API key correct in GPT configuration?
- Test the endpoint with curl first

**Fix**:
```bash
# Test the endpoint
curl -X POST https://your-railway-url.up.railway.app/api/advisory/ask \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -d '{"query": "test"}'
```

### Action Returns Error

**Check Railway logs**:
1. Go to Railway dashboard
2. Click "Deployments"
3. View logs

**Check n8n logs**:
1. Go to n8n Cloud
2. Click "Executions"
3. Find the failed execution

### GPT Doesn't Use the Action

**Possible reasons**:
- Instructions aren't clear enough
- Query doesn't seem crypto-related
- GPT thinks it can answer without data

**Fix**: Be more explicit in your query:
> "Use the advisory agent to analyze..."

## Advanced Configuration

### Rate Limiting

Add to your Railway environment variables:
```
RATE_LIMIT_MAX=100
RATE_LIMIT_WINDOW_MS=900000
```

### Caching

Add Redis caching for faster responses (future enhancement).

### Multiple GPTs

You can create specialized GPTs:
- **Portfolio Analyzer GPT**: Focuses on portfolio analysis
- **Crypto Research GPT**: Deep dives on individual assets
- **Risk Assessment GPT**: Focuses on risk metrics

Each uses the same API but with different instructions!

## Cost Considerations

**ChatGPT Plus**: $20/month (required for Custom GPTs)

**Railway**: 
- Free tier: $5 credit/month (~500-1000 requests)
- Pro: $20/month (unlimited)

**n8n Cloud**:
- Starter: Free (5,000 executions/month)
- Pro: $20/month (unlimited)

**Total for personal use**: ~$20-40/month

## Next Steps

1. ✅ Deploy to Railway
2. ✅ Create Custom GPT
3. ✅ Test thoroughly
4. ✅ Share with friends (optional)
5. ✅ Iterate on instructions based on usage

## Resources

- **Railway Deployment**: `RAILWAY_DEPLOYMENT.md`
- **n8n Setup**: `N8N_WEBHOOK_SETUP.md`
- **API Documentation**: `README.md`
- **ChatGPT Custom GPTs**: https://help.openai.com/en/articles/8554397-creating-a-gpt

---

**Congratulations!** 🎉

You now have a ChatGPT Custom GPT powered by real CoinGecko data through your n8n advisory agent!

Users can have natural conversations about crypto portfolios and get data-driven insights.

