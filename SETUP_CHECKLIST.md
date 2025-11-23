# Setup Checklist

Use this checklist to set up your Crypto Advisory MCP Bridge step by step.

## Prerequisites

- [ ] Node.js installed (v18 or higher)
- [ ] n8n Cloud account active
- [ ] Claude Desktop installed (or ChatGPT Plus for Custom GPT)
- [ ] Your existing n8n advisory workflow (or ready to create one)

---

## Phase 1: n8n Workflow Setup

### Step 1: Create/Modify n8n Workflow

- [ ] Open your n8n Cloud instance
- [ ] Create a new workflow or open existing advisory workflow
- [ ] Add **Webhook** node at the beginning
  - [ ] Set HTTP Method to `POST`
  - [ ] Set Path to `crypto-advisory`
  - [ ] Set Response Mode to "Respond to Webhook"
  - [ ] Click "Listen for Test Event"
  - [ ] **Copy the webhook URL** (save it somewhere!)

### Step 2: Add Request Parser

- [ ] Add **Code** node after Webhook
- [ ] Name it "Parse Request"
- [ ] Copy the parsing code from `N8N_WEBHOOK_SETUP.md`
- [ ] Connect Webhook → Parse Request

### Step 3: Connect AI Agent

- [ ] Connect Parse Request → Your AI Agent node
- [ ] Verify AI Agent has:
  - [ ] OpenAI API key configured
  - [ ] CoinGecko MCP tool connected
  - [ ] Prompt that uses `{{$json.query}}` and `{{$json.context}}`

### Step 4: Add Response Formatter

- [ ] Add **Code** node after AI Agent
- [ ] Name it "Format Response"
- [ ] Copy the formatting code from `N8N_WEBHOOK_SETUP.md`
- [ ] Connect AI Agent → Format Response

### Step 5: Add Webhook Responder

- [ ] Add **Respond to Webhook** node at the end
- [ ] Set Response Body to `{{ $json }}`
- [ ] Connect Format Response → Respond to Webhook

### Step 6: Test n8n Workflow

- [ ] **Activate** the workflow (toggle in top-right)
- [ ] Test with curl:
  ```bash
  curl -X POST https://YOUR-WEBHOOK-URL \
    -H "Content-Type: application/json" \
    -d '{"query": "What was Bitcoin'\''s return over the past year?"}'
  ```
- [ ] Verify you get a response with Bitcoin data
- [ ] Check n8n execution log for any errors

**✅ n8n workflow is ready!**

---

## Phase 2: MCP Bridge Configuration

### Step 7: Verify Project Setup

- [ ] Navigate to project directory:
  ```bash
  cd /Users/armanddidier/Library/CloudStorage/Dropbox/MacBookPro/crypto/PUMPBOT/crypto-advisory-mcp
  ```
- [ ] Verify dependencies are installed:
  ```bash
  ls node_modules  # Should show packages
  ```
- [ ] Verify build exists:
  ```bash
  ls build/index.js  # Should exist
  ```

### Step 8: Configure Environment

- [ ] Create `.env` file:
  ```bash
  touch .env
  ```
- [ ] Add your webhook URL to `.env`:
  ```bash
  echo "N8N_WEBHOOK_URL=https://YOUR-ACTUAL-WEBHOOK-URL" > .env
  ```
- [ ] **Replace** `YOUR-ACTUAL-WEBHOOK-URL` with the URL from Step 1!
- [ ] Optionally, set timeout:
  ```bash
  echo "WEBHOOK_TIMEOUT_MS=60000" >> .env
  ```

### Step 9: Test MCP Bridge

- [ ] Start the MCP server:
  ```bash
  npm start
  ```
- [ ] Verify you see:
  ```
  ============================================================
  Crypto Advisory MCP Bridge Started
  ============================================================
  n8n Webhook URL: https://your-instance.app.n8n.cloud/webhook/crypto-advisory
  Timeout: 60s
  ============================================================
  ```
- [ ] Press `Ctrl+C` to stop

**✅ MCP bridge is configured!**

---

## Phase 3: Claude Desktop Integration

### Step 10: Locate Claude Config

- [ ] Open Claude Desktop config file:
  ```bash
  open ~/Library/Application\ Support/Claude/claude_desktop_config.json
  ```
  
  **If file doesn't exist:**
  ```bash
  mkdir -p ~/Library/Application\ Support/Claude
  echo '{"mcpServers":{}}' > ~/Library/Application\ Support/Claude/claude_desktop_config.json
  open ~/Library/Application\ Support/Claude/claude_desktop_config.json
  ```

### Step 11: Add MCP Server Config

- [ ] Add this to `claude_desktop_config.json`:
  ```json
  {
    "mcpServers": {
      "crypto-advisory": {
        "command": "node",
        "args": [
          "/Users/armanddidier/Library/CloudStorage/Dropbox/MacBookPro/crypto/PUMPBOT/crypto-advisory-mcp/build/index.js"
        ],
        "env": {
          "N8N_WEBHOOK_URL": "https://YOUR-ACTUAL-WEBHOOK-URL"
        }
      }
    }
  }
  ```
- [ ] **Replace** `YOUR-ACTUAL-WEBHOOK-URL` with your webhook URL
- [ ] Save the file

### Step 12: Restart Claude Desktop

- [ ] Quit Claude Desktop completely (Cmd+Q)
- [ ] Reopen Claude Desktop
- [ ] Look for the 🔌 icon in the interface
- [ ] Click it and verify "crypto-advisory" is listed

**✅ Claude Desktop is configured!**

---

## Phase 4: End-to-End Testing

### Step 13: Test Simple Query

- [ ] In Claude Desktop, type:
  ```
  What was Bitcoin's return over the past year?
  ```
- [ ] Verify Claude:
  - [ ] Recognizes it needs the advisory agent
  - [ ] Calls the `ask_advisory_agent` tool
  - [ ] Returns data from CoinGecko
  - [ ] Presents analysis in natural language

### Step 14: Test Portfolio Analysis

- [ ] In Claude Desktop, type:
  ```
  I want to create a crypto index with 40% Bitcoin, 30% Ethereum, 20% Solana, and 10% NEAR. 
  Can you analyze the historical performance over the past year?
  ```
- [ ] Verify Claude:
  - [ ] Calls the advisory agent with structured context
  - [ ] Returns performance metrics for all assets
  - [ ] Calculates portfolio-level metrics
  - [ ] Provides recommendations

### Step 15: Test Error Handling

- [ ] Stop your n8n workflow (deactivate it)
- [ ] Ask Claude a crypto question
- [ ] Verify you get a clear error message about webhook being unreachable
- [ ] Reactivate your n8n workflow

**✅ Full integration is working!**

---

## Phase 5: Optimization & Iteration

### Step 16: Refine n8n Agent Prompts

- [ ] Test various portfolio scenarios
- [ ] Note where the agent could be more helpful
- [ ] Iterate on the AI Agent prompt in n8n
- [ ] Test changes in Claude (no code rebuild needed!)

### Step 17: Add Error Handling in n8n

- [ ] Add **Error Trigger** node in n8n
- [ ] Add error response formatting
- [ ] Test error scenarios (invalid assets, API failures)

### Step 18: Monitor Performance

- [ ] Check n8n execution logs
- [ ] Note average response times
- [ ] Identify slow queries
- [ ] Consider caching strategies

**✅ System is optimized!**

---

## Troubleshooting Checklist

### If Claude doesn't show the MCP tool:

- [ ] Check `claude_desktop_config.json` syntax (valid JSON?)
- [ ] Verify file path to `build/index.js` is correct
- [ ] Restart Claude Desktop
- [ ] Check Claude logs: `~/Library/Logs/Claude/mcp*.log`
- [ ] Try running MCP server manually: `npm start`

### If webhook returns 404:

- [ ] Is n8n workflow activated?
- [ ] Is webhook path correct (`/webhook/crypto-advisory`)?
- [ ] Test webhook with curl directly
- [ ] Check n8n Cloud URL is correct

### If requests timeout:

- [ ] Check n8n execution logs for errors
- [ ] Verify AI Agent has OpenAI API key
- [ ] Verify CoinGecko MCP is connected
- [ ] Increase timeout in `.env`: `WEBHOOK_TIMEOUT_MS=120000`

### If responses are malformed:

- [ ] Check "Format Response" node output in n8n
- [ ] Verify "Respond to Webhook" node is at the end
- [ ] Check n8n execution logs for actual response
- [ ] Test webhook with curl to see raw response

---

## Success Criteria

You'll know everything is working when:

- ✅ n8n webhook responds to curl requests
- ✅ MCP server starts without errors
- ✅ Claude Desktop shows crypto-advisory tool
- ✅ Claude can answer crypto questions using real data
- ✅ Portfolio analysis returns meaningful metrics
- ✅ Error messages are clear and helpful

---

## Next Steps After Setup

### Immediate:
- [ ] Test with 5-10 different portfolio scenarios
- [ ] Document any issues or limitations
- [ ] Share with team/users for feedback

### Short-term:
- [ ] Add more sophisticated analysis in n8n
- [ ] Implement caching for common queries
- [ ] Add more specific MCP tools (optional)

### Medium-term:
- [ ] Decide: Keep n8n or migrate to native MCP?
- [ ] Start Phase 2: Index Rebalancing Module
- [ ] Integrate NEAR Intents 1Click API

---

## Resources

- **Quick Start**: `QUICK_START.md`
- **n8n Setup**: `N8N_WEBHOOK_SETUP.md`
- **Architecture**: `ARCHITECTURE.md`
- **Full Docs**: `README.md`

---

## Status Tracking

**Current Phase**: _______________

**Completed Steps**: ___ / 18

**Blockers**: _______________

**Notes**: _______________

---

**Good luck! 🚀**

Once you complete this checklist, you'll have a fully functional crypto advisory agent accessible through Claude Desktop!

