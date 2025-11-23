# Quick Start Guide

Get your crypto advisory MCP bridge running in 5 minutes!

## Prerequisites

- ✅ Node.js installed
- ✅ n8n Cloud account with an active workflow
- ✅ Claude Desktop or ChatGPT access

## Step 1: Set Up n8n Webhook (5-10 minutes)

Follow the detailed guide in `N8N_WEBHOOK_SETUP.md`, or use this quick version:

### Minimal n8n Workflow

1. **Create a new workflow** in n8n Cloud
2. **Add these nodes:**

   **Node 1: Webhook (Trigger)**
   - HTTP Method: `POST`
   - Path: `crypto-advisory`
   - Response Mode: "Respond to Webhook"

   **Node 2: AI Agent (OpenAI)**
   - Connect your OpenAI API key
   - Add CoinGecko MCP tool
   - Prompt:
     ```
     You are a crypto portfolio advisor. Answer the user's question using CoinGecko data.
     
     Question: {{$json.body.query}}
     
     {% if $json.body.context %}
     Context: {{$json.body.context}}
     {% endif %}
     ```

   **Node 3: Respond to Webhook**
   - Response Body: `{{ $json.output }}`

3. **Activate the workflow**
4. **Copy the webhook URL** (looks like: `https://your-instance.app.n8n.cloud/webhook/crypto-advisory`)

### Test Your Webhook

```bash
curl -X POST https://your-instance.app.n8n.cloud/webhook/crypto-advisory \
  -H "Content-Type: application/json" \
  -d '{"query": "What was Bitcoin'\''s return over the past year?"}'
```

You should get a response with Bitcoin's performance data.

## Step 2: Configure MCP Bridge (1 minute)

1. **Navigate to the project:**
   ```bash
   cd /Users/armanddidier/Library/CloudStorage/Dropbox/MacBookPro/crypto/PUMPBOT/crypto-advisory-mcp
   ```

2. **Create `.env` file:**
   ```bash
   echo "N8N_WEBHOOK_URL=https://your-instance.app.n8n.cloud/webhook/crypto-advisory" > .env
   ```
   
   **Replace** `your-instance.app.n8n.cloud` with your actual n8n Cloud URL!

3. **Test the MCP server:**
   ```bash
   npm start
   ```

   You should see:
   ```
   ============================================================
   Crypto Advisory MCP Bridge Started
   ============================================================
   n8n Webhook URL: https://your-instance.app.n8n.cloud/webhook/crypto-advisory
   Timeout: 60s
   ============================================================
   ```

   Press `Ctrl+C` to stop.

## Step 3: Register with Claude Desktop (2 minutes)

1. **Open Claude Desktop config:**
   ```bash
   open ~/Library/Application\ Support/Claude/claude_desktop_config.json
   ```

2. **Add this configuration:**
   ```json
   {
     "mcpServers": {
       "crypto-advisory": {
         "command": "node",
         "args": [
           "/Users/armanddidier/Library/CloudStorage/Dropbox/MacBookPro/crypto/PUMPBOT/crypto-advisory-mcp/build/index.js"
         ],
         "env": {
           "N8N_WEBHOOK_URL": "https://your-instance.app.n8n.cloud/webhook/crypto-advisory"
         }
       }
     }
   }
   ```

   **Important:** Replace the webhook URL with your actual URL!

3. **Restart Claude Desktop**

4. **Verify it's working:**
   - Open Claude Desktop
   - Look for the 🔌 icon (MCP tools)
   - You should see "crypto-advisory" listed

## Step 4: Test the Full Flow (1 minute)

In Claude Desktop, try this:

```
I want to create a crypto index with 40% Bitcoin, 30% Ethereum, 20% Solana, and 10% NEAR. 
Can you analyze the historical performance over the past year?
```

Claude should:
1. Recognize it needs portfolio analysis
2. Call the `ask_advisory_agent` tool
3. Your MCP bridge forwards to n8n
4. n8n agent uses CoinGecko to fetch data
5. Results come back to Claude
6. Claude presents the analysis

**Expected response:**
Claude will provide a detailed analysis with returns, volatility, and recommendations based on real CoinGecko data!

## Troubleshooting

### "Could not reach n8n webhook"

**Check:**
- Is your n8n workflow activated? (toggle in top-right)
- Is the webhook URL correct in `.env`?
- Test the webhook directly with curl (see Step 1)

**Fix:**
```bash
# Verify your webhook URL
curl -X POST https://your-instance.app.n8n.cloud/webhook/crypto-advisory \
  -H "Content-Type: application/json" \
  -d '{"query": "test"}'
```

### MCP tool not showing in Claude

**Check:**
- Did you restart Claude Desktop after editing the config?
- Is the file path correct in `claude_desktop_config.json`?
- Check Claude logs: `~/Library/Logs/Claude/mcp*.log`

**Fix:**
```bash
# Verify the build exists
ls -la /Users/armanddidier/Library/CloudStorage/Dropbox/MacBookPro/crypto/PUMPBOT/crypto-advisory-mcp/build/index.js

# Test the MCP server manually
npm start
```

### Request times out

**Check:**
- Is your n8n agent taking too long?
- Check n8n execution logs

**Fix:**
```bash
# Increase timeout in .env
echo "WEBHOOK_TIMEOUT_MS=120000" >> .env  # 2 minutes
```

### n8n returns an error

**Check:**
- Look at n8n execution logs (click on the workflow execution)
- Is CoinGecko MCP properly connected?
- Is your OpenAI API key valid?

**Fix:**
- Test your n8n workflow independently
- Verify all nodes are properly configured

## Next Steps

### 1. Improve Your n8n Agent

Now that the bridge is working, you can iterate on your n8n workflow:
- Add more sophisticated prompts
- Add error handling
- Add multiple specialized agents
- Format responses better

### 2. Add More Tools

Edit `src/index.ts` to add more specific tools:
- `research_asset` - Deep dive on single assets
- `compare_portfolios` - Side-by-side comparison
- `optimize_allocation` - Suggest optimal ratios

### 3. Use with ChatGPT

Create a Custom GPT that uses this MCP server (requires ChatGPT Plus).

### 4. Build the Index Rebalancing Module

Once the advisory agent is working well, move on to building the index rebalancing module (Phase 2).

## Useful Commands

```bash
# Rebuild after code changes
npm run build

# Run the MCP server
npm start

# Watch mode (auto-rebuild on changes)
npm run watch

# Test n8n webhook
curl -X POST $N8N_WEBHOOK_URL \
  -H "Content-Type: application/json" \
  -d '{"query": "test"}'

# View Claude logs
tail -f ~/Library/Logs/Claude/mcp*.log
```

## Support

If you run into issues:
1. Check the detailed guides: `N8N_WEBHOOK_SETUP.md` and `README.md`
2. Test each component independently (n8n webhook, MCP server, Claude)
3. Check logs for error messages

## Success! 🎉

Once you see Claude successfully analyzing portfolios using your n8n agent, you've completed Phase 1!

You now have:
- ✅ Working n8n advisory agent
- ✅ MCP bridge connecting LLM to n8n
- ✅ Full conversational portfolio analysis

Next up: Build the Index Rebalancing Module! 🚀

