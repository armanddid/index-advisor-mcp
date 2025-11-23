# Crypto Advisory MCP Bridge

MCP (Model Context Protocol) server that bridges LLMs (ChatGPT/Claude) to your n8n crypto advisory agent.

## What This Does

This lightweight server exposes your n8n workflow as an MCP tool that can be called by AI assistants like ChatGPT or Claude. When the AI needs crypto portfolio advice, it calls this MCP server, which forwards the request to your n8n workflow via webhook.

**Flow:**
```
ChatGPT/Claude → MCP Bridge → n8n Webhook → n8n AI Agent → CoinGecko → Results
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure n8n Webhook

See `N8N_WEBHOOK_SETUP.md` for detailed instructions on setting up your n8n workflow webhook.

### 3. Set Webhook URL

Copy `.env.example` to `.env` and add your n8n webhook URL:

```bash
cp .env.example .env
# Edit .env and add your webhook URL
```

### 4. Build the Project

```bash
npm run build
```

### 5. Test the MCP Server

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

## Deployment Options

### Option 1: Local MCP Server (for Claude Desktop)

Run the MCP server locally on your machine for use with Claude Desktop.

**Best for**: Personal use with Claude Desktop

### Option 2: REST API on Railway (for ChatGPT Custom GPTs)

Deploy the REST API to Railway for use with ChatGPT Custom GPTs.

**Best for**: ChatGPT Custom GPTs, web interfaces, or public access

---

## Setup for Claude Desktop (Local MCP)

### Register with Claude Desktop

Add to your Claude Desktop config (`~/Library/Application Support/Claude/claude_desktop_config.json`):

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

**Note:** Replace the webhook URL with your actual n8n Cloud webhook URL.

---

## Setup for ChatGPT Custom GPT (Railway Deployment)

### Deploy to Railway

See detailed guide: **`RAILWAY_DEPLOYMENT.md`**

**Quick steps**:
1. Push code to GitHub
2. Sign up at https://railway.app
3. Create new project from GitHub repo
4. Set environment variables (N8N_WEBHOOK_URL, API_KEY)
5. Deploy and get your Railway URL

### Configure ChatGPT Custom GPT

See detailed guide: **`CHATGPT_SETUP.md`**

**Quick steps**:
1. Create Custom GPT at https://chat.openai.com
2. Add instructions (provided in CHATGPT_SETUP.md)
3. Add Action using your Railway URL's OpenAPI spec
4. Configure API Key authentication
5. Test and publish

## Usage Example

Once registered, you can ask the AI:

```
"I want to create a crypto index with 40% Bitcoin, 30% Ethereum, 20% Solana, and 10% NEAR. 
Can you analyze the historical performance over the past year?"
```

The AI will:
1. Call the `ask_advisory_agent` tool
2. The MCP bridge forwards to your n8n webhook
3. Your n8n agent analyzes using CoinGecko data
4. Results are returned to the AI
5. The AI presents the analysis in natural language

## Available Tools

### `ask_advisory_agent`

Consult the crypto advisory agent for portfolio analysis and recommendations.

**Parameters:**
- `query` (required): Your question or request
- `context` (optional): Structured data like assets, ratios, time period

**Example:**
```json
{
  "query": "Analyze this portfolio allocation",
  "context": {
    "assets": ["bitcoin", "ethereum", "solana"],
    "ratios": [50, 30, 20],
    "period": "1y",
    "analysisType": "detailed"
  }
}
```

## Troubleshooting

### "Could not reach n8n webhook"

- Check that your n8n Cloud instance is running
- Verify the webhook URL is correct
- Test the webhook directly with curl (see N8N_WEBHOOK_SETUP.md)

### "Request timed out"

- Your n8n workflow may be taking too long
- Increase `WEBHOOK_TIMEOUT_MS` in `.env`
- Check n8n execution logs for errors

### MCP server not showing in Claude

- Restart Claude Desktop after adding the config
- Check the file path in `claude_desktop_config.json` is correct
- Look at Claude's logs: `~/Library/Logs/Claude/mcp*.log`

## Development

```bash
# Watch mode (rebuilds on file changes)
npm run watch

# Run after building
npm start
```

## Next Steps

1. Set up your n8n webhook (see `N8N_WEBHOOK_SETUP.md`)
2. Test the integration
3. Iterate on your n8n agent prompts
4. Eventually migrate to native MCP server (optional)

