# Architecture Documentation

## System Overview

The Crypto Advisory MCP Bridge connects AI assistants to your n8n crypto advisory workflow, enabling conversational portfolio analysis powered by real market data.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER LAYER                              │
│                                                                 │
│  ┌──────────────────┐              ┌──────────────────┐       │
│  │  Claude Desktop  │              │  ChatGPT / GPT   │       │
│  │                  │              │  (Future)        │       │
│  └────────┬─────────┘              └────────┬─────────┘       │
│           │                                 │                  │
└───────────┼─────────────────────────────────┼──────────────────┘
            │                                 │
            │         MCP Protocol            │
            │                                 │
┌───────────▼─────────────────────────────────▼──────────────────┐
│                    MCP BRIDGE LAYER                            │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  crypto-advisory-mcp (This Project)                      │ │
│  │                                                          │ │
│  │  ┌────────────────────────────────────────────────────┐ │ │
│  │  │  MCP Server (TypeScript)                          │ │ │
│  │  │                                                    │ │ │
│  │  │  • Tool: ask_advisory_agent                       │ │ │
│  │  │  • Request validation                             │ │ │
│  │  │  • Error handling                                 │ │ │
│  │  │  • Timeout management                             │ │ │
│  │  └────────────────────────────────────────────────────┘ │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           │                                    │
└───────────────────────────┼────────────────────────────────────┘
                            │
                            │ HTTP POST (JSON)
                            │
┌───────────────────────────▼────────────────────────────────────┐
│                    N8N WORKFLOW LAYER                          │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  n8n Cloud Workflow                                      │ │
│  │                                                          │ │
│  │  ┌──────────┐   ┌──────────┐   ┌──────────┐           │ │
│  │  │ Webhook  │──▶│  Parse   │──▶│ AI Agent │           │ │
│  │  │ Trigger  │   │ Request  │   │ (OpenAI) │           │ │
│  │  └──────────┘   └──────────┘   └────┬─────┘           │ │
│  │                                      │                  │ │
│  │                                      │                  │ │
│  │  ┌──────────┐   ┌──────────┐       │                  │ │
│  │  │ Respond  │◀──│  Format  │◀──────┘                  │ │
│  │  │ Webhook  │   │ Response │                          │ │
│  │  └──────────┘   └──────────┘                          │ │
│  └──────────────────────────────────────────────────────────┘ │
│                           │                                    │
└───────────────────────────┼────────────────────────────────────┘
                            │
                            │ CoinGecko MCP
                            │
┌───────────────────────────▼────────────────────────────────────┐
│                    DATA LAYER                                  │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │  CoinGecko API                                           │ │
│  │                                                          │ │
│  │  • Historical prices                                    │ │
│  │  • Market cap data                                      │ │
│  │  • Volume data                                          │ │
│  │  • Asset metadata                                       │ │
│  └──────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Request Flow

### 1. User Query
```
User in Claude Desktop:
"Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR"
```

### 2. LLM Tool Call
```json
{
  "tool": "ask_advisory_agent",
  "arguments": {
    "query": "Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR",
    "context": {
      "assets": ["bitcoin", "ethereum", "solana", "near"],
      "ratios": [40, 30, 20, 10],
      "period": "1y",
      "analysisType": "detailed"
    }
  }
}
```

### 3. MCP Bridge Processing
```javascript
// MCP server receives tool call
// Validates arguments
// Forwards to n8n webhook

POST https://your-n8n.app.n8n.cloud/webhook/crypto-advisory
Headers: { "Content-Type": "application/json" }
Body: {
  "tool": "ask_advisory_agent",
  "query": "...",
  "context": {...},
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### 4. n8n Workflow Execution
```
Webhook Trigger
    ↓
Parse Request (extract query, assets, ratios)
    ↓
AI Agent (OpenAI with CoinGecko MCP)
    ↓ (calls CoinGecko for each asset)
Fetch historical data
    ↓
Calculate metrics (returns, volatility, correlations)
    ↓
Generate analysis and recommendations
    ↓
Format Response
    ↓
Respond to Webhook
```

### 5. Response Flow
```json
{
  "success": true,
  "query": "Analyze a portfolio...",
  "response": "Based on historical data from the past year, this portfolio would have returned 45.3%...",
  "timestamp": "2024-01-01T00:00:05.123Z",
  "data": {
    "assets": ["bitcoin", "ethereum", "solana", "near"],
    "metrics": {
      "totalReturn": 45.3,
      "volatility": 28.5,
      "maxDrawdown": -35.2,
      "sharpeRatio": 1.2
    },
    "individualAssets": [...]
  }
}
```

### 6. LLM Presentation
```
Claude formats the response into natural language:

"Based on historical data from the past year, here's my analysis of your proposed portfolio:

📊 Performance Summary:
• Total Return: 45.3%
• Volatility: 28.5%
• Max Drawdown: -35.2%
• Sharpe Ratio: 1.2

🔍 Asset Breakdown:
• Bitcoin (40%): Returned 52% with moderate volatility...
• Ethereum (30%): Returned 38% with higher volatility...
..."
```

## Component Details

### MCP Bridge Server

**File**: `src/index.ts`

**Responsibilities**:
- Expose MCP tools to LLMs
- Validate tool arguments
- Forward requests to n8n webhook
- Handle timeouts and errors
- Format responses for LLM consumption

**Key Functions**:
```typescript
// List available tools
server.setRequestHandler(ListToolsRequestSchema, ...)

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, ...)

// Start server
async function main() { ... }
```

**Error Handling**:
- Network errors (can't reach n8n)
- Timeout errors (n8n takes too long)
- Invalid responses (malformed JSON)
- n8n workflow errors (execution failures)

### n8n Workflow

**Nodes**:

1. **Webhook Trigger**
   - Receives POST requests
   - Path: `/webhook/crypto-advisory`
   - Returns response at end of workflow

2. **Parse Request** (Code node)
   - Extracts query, context, assets, ratios
   - Validates input
   - Prepares data for AI agent

3. **AI Agent** (OpenAI node)
   - Uses GPT-4 or similar
   - Has access to CoinGecko MCP tool
   - Receives prompt with user query and context
   - Fetches and analyzes data

4. **Format Response** (Code node)
   - Structures AI output
   - Adds metadata (timestamp, success status)
   - Ensures consistent JSON format

5. **Respond to Webhook**
   - Sends formatted response back to MCP bridge
   - Status code 200 for success

**Error Handling**:
- Error Trigger node catches failures
- Returns error response with details
- Logs execution for debugging

## Data Flow Diagram

```
┌──────────┐
│   User   │
└────┬─────┘
     │ "Analyze portfolio X"
     ▼
┌──────────────────┐
│  Claude Desktop  │
└────┬─────────────┘
     │ MCP Tool Call: ask_advisory_agent
     ▼
┌─────────────────────────────────────────┐
│  MCP Bridge                             │
│  ┌───────────────────────────────────┐ │
│  │ 1. Validate arguments             │ │
│  │ 2. Add timestamp                  │ │
│  │ 3. Set timeout (60s)              │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │ HTTP POST
     ▼
┌─────────────────────────────────────────┐
│  n8n Webhook                            │
│  ┌───────────────────────────────────┐ │
│  │ 1. Parse request body             │ │
│  │ 2. Extract query & context        │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────┐
│  AI Agent (OpenAI)                      │
│  ┌───────────────────────────────────┐ │
│  │ Prompt: "Analyze portfolio..."    │ │
│  │ Tools: [CoinGecko MCP]            │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │ Calls CoinGecko MCP
     ▼
┌─────────────────────────────────────────┐
│  CoinGecko API (via MCP)                │
│  ┌───────────────────────────────────┐ │
│  │ GET /coins/bitcoin/market_chart   │ │
│  │ GET /coins/ethereum/market_chart  │ │
│  │ GET /coins/solana/market_chart    │ │
│  │ GET /coins/near/market_chart      │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │ Returns historical price data
     ▼
┌─────────────────────────────────────────┐
│  AI Agent (OpenAI)                      │
│  ┌───────────────────────────────────┐ │
│  │ • Calculate returns               │ │
│  │ • Calculate volatility            │ │
│  │ • Calculate correlations          │ │
│  │ • Generate recommendations        │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────┐
│  Format Response (n8n)                  │
│  ┌───────────────────────────────────┐ │
│  │ Structure JSON output             │ │
│  │ Add metadata                      │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │ Respond to Webhook
     ▼
┌─────────────────────────────────────────┐
│  MCP Bridge                             │
│  ┌───────────────────────────────────┐ │
│  │ Receive response                  │ │
│  │ Format for MCP protocol           │ │
│  └───────────────────────────────────┘ │
└────┬────────────────────────────────────┘
     │ MCP Response
     ▼
┌──────────────────┐
│  Claude Desktop  │
└────┬─────────────┘
     │ Format as natural language
     ▼
┌──────────┐
│   User   │
└──────────┘
```

## Security Considerations

### Current Implementation
- ✅ No authentication (webhook is public)
- ✅ No rate limiting
- ✅ No input sanitization (relies on n8n)

**Why**: This is a prototype for personal use.

### Production Recommendations

1. **Webhook Authentication**
   ```javascript
   // Add API key to webhook requests
   headers: {
     "X-API-Key": process.env.N8N_API_KEY
   }
   ```

2. **Rate Limiting**
   - Add rate limiting in n8n or MCP bridge
   - Prevent abuse of CoinGecko API

3. **Input Validation**
   - Validate asset symbols
   - Limit array sizes
   - Sanitize user queries

4. **HTTPS Only**
   - Ensure n8n webhook uses HTTPS
   - Validate SSL certificates

## Performance Considerations

### Current Performance
- **Latency**: 5-15 seconds per request
  - MCP bridge: < 100ms
  - n8n processing: 1-2s
  - AI agent + CoinGecko: 3-10s
  - Response formatting: < 100ms

### Optimization Opportunities

1. **Caching**
   - Cache CoinGecko responses (prices don't change every second)
   - Cache common portfolio analyses

2. **Parallel Requests**
   - Fetch multiple assets in parallel
   - Use CoinGecko batch endpoints

3. **Response Streaming**
   - Stream AI agent responses (future MCP feature)
   - Show progress to user

4. **Native MCP Server**
   - Remove n8n hop (save 1-2s)
   - Direct CoinGecko API calls
   - Better control over caching

## Scalability

### Current Limits
- **Single user**: Designed for personal use
- **Sequential requests**: One request at a time
- **n8n Cloud limits**: Depends on your plan

### Scaling Strategies

1. **Multi-User Support**
   - Add user authentication
   - Track usage per user
   - Implement quotas

2. **Horizontal Scaling**
   - Deploy multiple MCP bridge instances
   - Load balance n8n webhooks
   - Use Redis for shared cache

3. **Database**
   - Store portfolio analyses
   - Cache historical data
   - Track user preferences

## Future Architecture (Phase 2+)

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER LAYER                              │
│  Claude Desktop / ChatGPT / Web UI                              │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                    MCP LAYER                                    │
│  ┌──────────────────────┐  ┌──────────────────────────────┐   │
│  │ Advisory Agent MCP   │  │ Index Management MCP         │   │
│  │ (Native TypeScript)  │  │ (REST API + MCP Wrapper)     │   │
│  └──────────────────────┘  └──────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                    SERVICE LAYER                                │
│  ┌──────────────────────┐  ┌──────────────────────────────┐   │
│  │ Portfolio Optimizer  │  │ Index Rebalancer             │   │
│  │ Risk Calculator      │  │ Trade Executor               │   │
│  └──────────────────────┘  └──────────────────────────────┘   │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                    INTEGRATION LAYER                            │
│  ┌──────────────────────┐  ┌──────────────────────────────┐   │
│  │ CoinGecko API        │  │ NEAR Intents 1Click API      │   │
│  │ (Market Data)        │  │ (Trade Execution)            │   │
│  └──────────────────────┘  └──────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Conclusion

This architecture provides:
- ✅ **Rapid prototyping** with existing n8n workflow
- ✅ **Clean separation** between LLM interface and logic
- ✅ **Easy iteration** without code changes
- ✅ **Production-ready** error handling
- ✅ **Clear migration path** to native MCP server

The design is intentionally simple for Phase 1, with clear paths to enhance performance, security, and scalability in future phases.

