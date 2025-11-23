# n8n Webhook Setup Guide

This guide walks you through setting up your n8n workflow to work with the MCP bridge.

## Overview

Your n8n workflow needs to:
1. **Receive** requests via webhook (from the MCP bridge)
2. **Process** the request using your AI agent + CoinGecko MCP
3. **Return** results via webhook response

## Step-by-Step Setup

### Step 1: Add Webhook Trigger to Your n8n Workflow

1. **Open your n8n Cloud instance**
2. **Open your existing crypto advisory workflow** (or create a new one)
3. **Add a "Webhook" node** at the very beginning:
   - Click the "+" button
   - Search for "Webhook"
   - Select "Webhook" trigger node

4. **Configure the Webhook node:**
   ```
   HTTP Method: POST
   Path: crypto-advisory
   Authentication: None (for now - we'll add security later)
   Response Mode: "Respond to Webhook"
   ```

5. **Click "Listen for Test Event"** to get your webhook URL
   - It will look like: `https://your-instance.app.n8n.cloud/webhook/crypto-advisory`
   - **Copy this URL** - you'll need it for the MCP bridge

### Step 2: Parse Incoming Request

Add a **"Code" node** right after the webhook to extract the data:

**Node Name:** Parse Request

**JavaScript Code:**
```javascript
// The webhook receives this structure:
// {
//   "tool": "ask_advisory_agent",
//   "query": "Analyze a portfolio with 40% Bitcoin, 30% Ethereum...",
//   "context": {
//     "assets": ["bitcoin", "ethereum"],
//     "ratios": [60, 40],
//     "period": "1y"
//   },
//   "timestamp": "2024-01-01T00:00:00.000Z"
// }

const body = $input.item.json.body;

return [
  {
    json: {
      tool: body.tool || 'ask_advisory_agent',
      query: body.query || '',
      context: body.context || {},
      assets: body.context?.assets || [],
      ratios: body.context?.ratios || [],
      period: body.context?.period || '1y',
      analysisType: body.context?.analysisType || 'quick',
      timestamp: body.timestamp || new Date().toISOString()
    }
  }
];
```

### Step 3: Connect to Your AI Agent

Now connect your existing AI agent logic. You have two options:

#### Option A: Single AI Agent (Simplest)

If you already have an AI agent node configured:

1. **Connect** the "Parse Request" node to your existing **AI Agent** node
2. **Update the AI Agent's prompt** to use the incoming data:

**AI Agent Chat Prompt Template:**
```
You are a crypto portfolio advisory agent with access to CoinGecko data.

User Query: {{$json.query}}

{% if $json.assets.length > 0 %}
Portfolio Context:
- Assets: {{$json.assets.join(', ')}}
- Allocation: {{$json.ratios.join('%, ')}}%
- Time Period: {{$json.period}}
- Analysis Depth: {{$json.analysisType}}
{% endif %}

Use the CoinGecko MCP tool to:
1. Fetch historical price data for the specified assets
2. Calculate returns, volatility, and other risk metrics
3. Provide a clear analysis and recommendation

Format your response as a structured analysis with:
- Portfolio Performance Summary
- Individual Asset Analysis
- Risk Metrics (volatility, max drawdown, Sharpe ratio if possible)
- Recommendations
```

3. **Ensure CoinGecko MCP is connected** to your AI Agent node

#### Option B: Multi-Agent Routing (Advanced)

If you want different agents for different tasks:

1. Add a **"Switch" node** after "Parse Request"
2. **Route based on query type:**
   ```
   Route 1: If query contains "analyze portfolio" → Portfolio Analysis Agent
   Route 2: If query contains "research" → Asset Research Agent
   Route 3: If query contains "compare" → Comparison Agent
   Route 4: Default → General Advisory Agent
   ```

3. Each agent can have specialized prompts and tools

### Step 4: Format the Response

Add a **"Code" node** after your AI Agent to format the output:

**Node Name:** Format Response

**JavaScript Code:**
```javascript
// Get the AI agent's response
const aiResponse = $input.item.json;

// Format for MCP bridge
// The response can be a simple string or structured JSON
return [
  {
    json: {
      success: true,
      query: $('Parse Request').item.json.query,
      response: aiResponse.output || aiResponse.text || aiResponse,
      timestamp: new Date().toISOString(),
      // Optional: Add structured data if available
      data: {
        assets: $('Parse Request').item.json.assets,
        analysis: aiResponse.analysis || null,
        metrics: aiResponse.metrics || null
      }
    }
  }
];
```

### Step 5: Return the Response

Add a **"Respond to Webhook" node** at the end:

**Configuration:**
```
Response Code: 200
Response Body: {{ $json }}
```

This sends the formatted response back to the MCP bridge.

### Step 6: Test the Webhook

**Test with curl:**

```bash
curl -X POST https://your-instance.app.n8n.cloud/webhook/crypto-advisory \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "ask_advisory_agent",
    "query": "What was Bitcoin'\''s return over the past year?",
    "context": {
      "assets": ["bitcoin"],
      "period": "1y"
    }
  }'
```

**Expected response:**
```json
{
  "success": true,
  "query": "What was Bitcoin's return over the past year?",
  "response": "Based on CoinGecko data, Bitcoin (BTC) returned approximately X% over the past year...",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "data": {
    "assets": ["bitcoin"],
    "analysis": {...},
    "metrics": {...}
  }
}
```

## Complete Workflow Structure

Your final n8n workflow should look like this:

```
┌─────────────────┐
│  Webhook        │ ← Receives POST from MCP bridge
│  (Trigger)      │
└────────┬────────┘
         │
┌────────▼────────┐
│  Parse Request  │ ← Extracts query, context, assets, etc.
│  (Code)         │
└────────┬────────┘
         │
┌────────▼────────┐
│  AI Agent       │ ← Your existing agent with CoinGecko MCP
│  (OpenAI)       │
└────────┬────────┘
         │
┌────────▼────────┐
│  Format Response│ ← Structures the output
│  (Code)         │
└────────┬────────┘
         │
┌────────▼────────┐
│  Respond to     │ ← Sends response back to MCP bridge
│  Webhook        │
└─────────────────┘
```

## Workflow Configuration Tips

### 1. Error Handling

Add an **"Error Trigger"** node to catch failures:

```javascript
// Error handler node
return [
  {
    json: {
      success: false,
      error: $input.item.json.error?.message || 'Unknown error',
      query: $('Parse Request').item.json.query,
      timestamp: new Date().toISOString()
    }
  }
];
```

Connect it to a "Respond to Webhook" node with status code 500.

### 2. Logging

Add a **"Sticky Note"** or **"Code" node** to log requests:

```javascript
console.log('Received query:', $json.query);
console.log('Context:', $json.context);
return [$input.item];
```

### 3. Rate Limiting (Optional)

If you're concerned about API costs, add a **"Rate Limit" node** or check request frequency.

## Get Your Webhook URL

After setting up the workflow:

1. **Activate the workflow** (toggle in top-right)
2. **Copy the webhook URL** from the Webhook node
3. **Add it to your MCP bridge `.env` file:**
   ```
   N8N_WEBHOOK_URL=https://your-instance.app.n8n.cloud/webhook/crypto-advisory
   ```

## Security Considerations (Optional for Later)

For production, add authentication:

### Option 1: Webhook Authentication

In the Webhook node:
```
Authentication: Header Auth
Header Name: X-API-Key
Header Value: your-secret-key
```

Then update MCP bridge to send the header.

### Option 2: IP Whitelist

In n8n Cloud settings, whitelist only your IP or the MCP bridge's IP.

## Troubleshooting

### Webhook returns 404

- Make sure the workflow is **activated**
- Check the webhook path matches (`/webhook/crypto-advisory`)
- Verify your n8n Cloud URL is correct

### Webhook times out

- Your AI agent might be taking too long
- Check n8n execution logs
- Increase `WEBHOOK_TIMEOUT_MS` in MCP bridge `.env`

### AI agent not responding

- Verify CoinGecko MCP is properly connected
- Check AI agent's prompt is correctly formatted
- Test the AI agent independently in n8n

### Response format issues

- Make sure "Respond to Webhook" node is at the end
- Check the response is valid JSON
- Look at n8n execution logs for the actual output

## Next Steps

1. ✅ Set up the webhook in n8n
2. ✅ Test with curl
3. ✅ Copy webhook URL to MCP bridge `.env`
4. ✅ Build and run the MCP bridge
5. ✅ Register with Claude Desktop
6. ✅ Test the full flow!

## Example: Full Working Workflow

If you want to start from scratch, here's a minimal working example:

**Nodes:**
1. **Webhook** (POST, path: `crypto-advisory`)
2. **AI Agent** with this prompt:
   ```
   Answer the user's crypto investment question using CoinGecko data.
   
   Question: {{$json.body.query}}
   ```
3. **Respond to Webhook** with body: `{{ $json.output }}`

That's it! The MCP bridge will handle the rest.

