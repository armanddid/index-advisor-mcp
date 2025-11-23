# Crypto Advisory MCP Bridge - Project Summary

## What We Built

A lightweight **Model Context Protocol (MCP) server** that bridges AI assistants (ChatGPT/Claude) to your existing n8n crypto advisory workflow.

## Architecture

```
┌─────────────────────┐
│  User (via LLM)     │
│  ChatGPT / Claude   │
└──────────┬──────────┘
           │ MCP Protocol
┌──────────▼──────────┐
│  MCP Bridge Server  │  ← This project (TypeScript)
│  (crypto-advisory)  │
└──────────┬──────────┘
           │ HTTP POST
┌──────────▼──────────┐
│  n8n Webhook        │
│  (Cloud)            │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│  n8n AI Agent       │  ← Your existing workflow
│  + CoinGecko MCP    │
└──────────┬──────────┘
           │
┌──────────▼──────────┐
│  CoinGecko API      │
│  (Historical Data)  │
└─────────────────────┘
```

## Key Features

### 1. **Generic Advisory Tool**
- Single tool: `ask_advisory_agent`
- Accepts natural language queries
- Optional structured context (assets, ratios, time periods)
- Flexible enough for any portfolio analysis task

### 2. **Seamless Integration**
- Works with your existing n8n workflow
- No need to rebuild logic from scratch
- Easy to iterate (change n8n, no code changes needed)

### 3. **Production-Ready Error Handling**
- Timeout protection (60s default, configurable)
- Clear error messages
- Graceful failure handling

### 4. **Easy Deployment**
- Single TypeScript file (~200 lines)
- Minimal dependencies
- Works with n8n Cloud (no local n8n needed)

## Project Structure

```
crypto-advisory-mcp/
├── src/
│   └── index.ts              # Main MCP server (200 lines)
├── build/                    # Compiled JavaScript
│   └── index.js              # Executable
├── package.json              # Dependencies
├── tsconfig.json             # TypeScript config
├── .env                      # Your webhook URL (not in git)
├── .env.example              # Template
├── README.md                 # Full documentation
├── QUICK_START.md            # 5-minute setup guide
├── N8N_WEBHOOK_SETUP.md      # Detailed n8n instructions
└── PROJECT_SUMMARY.md        # This file
```

## How It Works

### 1. User Interaction
User asks Claude/ChatGPT:
> "Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR"

### 2. LLM Calls MCP Tool
```json
{
  "tool": "ask_advisory_agent",
  "query": "Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR",
  "context": {
    "assets": ["bitcoin", "ethereum", "solana", "near"],
    "ratios": [40, 30, 20, 10],
    "period": "1y"
  }
}
```

### 3. MCP Bridge Forwards to n8n
```javascript
POST https://your-n8n.app.n8n.cloud/webhook/crypto-advisory
{
  "tool": "ask_advisory_agent",
  "query": "...",
  "context": {...}
}
```

### 4. n8n Executes Workflow
- Parses request
- Calls AI agent with CoinGecko MCP
- Fetches historical data
- Calculates returns, volatility, etc.
- Formats response

### 5. Response Flows Back
```json
{
  "success": true,
  "response": "Based on historical data, this portfolio returned 45% over the past year...",
  "data": {
    "assets": [...],
    "metrics": {...}
  }
}
```

### 6. LLM Presents to User
Claude/ChatGPT formats the data into a natural language response with insights and recommendations.

## Configuration

### Environment Variables

```bash
# Required
N8N_WEBHOOK_URL=https://your-instance.app.n8n.cloud/webhook/crypto-advisory

# Optional
WEBHOOK_TIMEOUT_MS=60000  # 60 seconds
```

### Claude Desktop Config

```json
{
  "mcpServers": {
    "crypto-advisory": {
      "command": "node",
      "args": ["/path/to/crypto-advisory-mcp/build/index.js"],
      "env": {
        "N8N_WEBHOOK_URL": "https://your-instance.app.n8n.cloud/webhook/crypto-advisory"
      }
    }
  }
}
```

## n8n Workflow Requirements

Your n8n workflow needs:

1. **Webhook trigger** (POST method)
2. **Request parser** (extract query and context)
3. **AI agent** (with CoinGecko MCP)
4. **Response formatter** (structure the output)
5. **Webhook responder** (send back results)

See `N8N_WEBHOOK_SETUP.md` for detailed setup instructions.

## Testing

### Test n8n Webhook Directly
```bash
curl -X POST https://your-instance.app.n8n.cloud/webhook/crypto-advisory \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What was Bitcoin'\''s return over the past year?",
    "context": {"assets": ["bitcoin"], "period": "1y"}
  }'
```

### Test MCP Server
```bash
npm start
# Should show: "Crypto Advisory MCP Bridge Started"
```

### Test Full Integration
In Claude Desktop:
> "I want to create a DeFi index. Can you suggest assets and analyze their performance?"

## Advantages of This Approach

### ✅ **Rapid Prototyping**
- Reuses your existing n8n workflow
- No need to rebuild logic
- Test the concept in < 1 hour

### ✅ **Flexibility**
- Iterate on n8n without touching code
- Easy to add new capabilities
- Can switch to native MCP later

### ✅ **Low Maintenance**
- Only ~200 lines of code
- Minimal dependencies
- n8n Cloud handles the heavy lifting

### ✅ **Production-Ready**
- Error handling
- Timeout protection
- Logging for debugging

## Limitations & Future Improvements

### Current Limitations
- ❌ n8n is a dependency (must be running)
- ❌ Network latency (MCP → n8n → CoinGecko)
- ❌ Limited control over sub-agent orchestration

### Future Improvements

**Phase 1.5: Enhanced Tools**
- Add more specific tools (`research_asset`, `compare_portfolios`, `optimize_allocation`)
- Better structured responses
- Caching for repeated queries

**Phase 2: Native MCP Server**
- Port n8n logic to native TypeScript
- Direct CoinGecko API integration
- Multi-agent orchestration in code
- Better performance, no n8n dependency

**Phase 3: Index Rebalancing Module**
- REST API for index management
- NEAR Intents integration
- Automated rebalancing
- Multi-index support

## Success Metrics

You'll know this is working when:

1. ✅ n8n webhook responds to curl requests
2. ✅ MCP server starts without errors
3. ✅ Claude Desktop shows the crypto-advisory tool
4. ✅ Claude can analyze portfolios using real CoinGecko data
5. ✅ You can iterate on n8n prompts and see changes in Claude

## Next Steps

### Immediate (This Week)
1. Set up n8n webhook following `N8N_WEBHOOK_SETUP.md`
2. Configure MCP bridge with your webhook URL
3. Register with Claude Desktop
4. Test the full flow
5. Iterate on n8n agent prompts

### Short-term (Next 2 Weeks)
1. Add more sophisticated n8n agent logic
2. Test with various portfolio scenarios
3. Refine the conversational flow
4. Add error handling in n8n

### Medium-term (Next Month)
1. Decide: Keep n8n or migrate to native MCP?
2. Start building Index Rebalancing Module
3. Integrate NEAR Intents 1Click API
4. Build REST API for index management

## Resources

- **MCP Documentation**: https://modelcontextprotocol.io
- **n8n Documentation**: https://docs.n8n.io
- **NEAR Intents 1Click API**: https://docs.near-intents.org/near-intents/integration/distribution-channels/1click-api
- **CoinGecko API**: https://www.coingecko.com/en/api

## Support & Troubleshooting

See:
- `QUICK_START.md` for common issues
- `N8N_WEBHOOK_SETUP.md` for n8n-specific problems
- `README.md` for detailed documentation

## Conclusion

This MCP bridge is your **rapid prototyping tool** for the crypto index trading bot advisory agent. It lets you:

- ✅ Test the concept quickly
- ✅ Iterate on agent logic in n8n
- ✅ Validate the user experience
- ✅ Decide on next steps (keep n8n or go native)

Once you're happy with the advisory agent's behavior, you can either:
1. Keep using this bridge (it's production-ready!)
2. Migrate to a native MCP server for better performance

Either way, you now have a working foundation for the **Crypto Index Trading Bot** project! 🚀

---

**Status**: ✅ Phase 1 Complete - Advisory Agent MCP Bridge

**Next**: Phase 2 - Index Rebalancing Module

