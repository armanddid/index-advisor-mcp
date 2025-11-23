#!/usr/bin/env node

/**
 * MCP Bridge to n8n Crypto Advisory Agent
 * 
 * This MCP server acts as a bridge between LLMs (ChatGPT/Claude) and your n8n workflow.
 * It exposes your n8n advisory agent as MCP tools that can be called by the LLM.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Configuration
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "https://your-n8n-cloud.app.n8n.cloud/webhook/crypto-advisory";
const WEBHOOK_TIMEOUT_MS = parseInt(process.env.WEBHOOK_TIMEOUT_MS || "60000"); // 60 seconds default

// Initialize MCP server
const server = new Server(
  {
    name: "crypto-advisory-agent",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * List available MCP tools
 * These tools will be visible to the LLM (ChatGPT/Claude)
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "ask_advisory_agent",
        description: `Consult the crypto advisory agent for portfolio analysis, asset research, and investment recommendations.
        
The agent has access to:
- Historical price data from CoinGecko
- Portfolio performance calculations
- Risk metrics (volatility, drawdown, Sharpe ratio)
- Asset comparisons and correlations

Use this tool for:
- Analyzing proposed portfolio allocations
- Researching individual crypto assets
- Calculating historical returns and risk metrics
- Getting investment recommendations
- Comparing different portfolio strategies`,
        inputSchema: {
          type: "object",
          properties: {
            query: {
              type: "string",
              description: "Your question or request for the advisory agent. Be specific about what you want to analyze (e.g., 'Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR over the past year')"
            },
            context: {
              type: "object",
              description: "Optional structured context for the agent (e.g., assets, ratios, time period)",
              properties: {
                assets: {
                  type: "array",
                  items: { type: "string" },
                  description: "Array of crypto asset symbols (e.g., ['bitcoin', 'ethereum', 'solana'])"
                },
                ratios: {
                  type: "array",
                  items: { type: "number" },
                  description: "Allocation percentages (must sum to 100)"
                },
                period: {
                  type: "string",
                  enum: ["7d", "30d", "90d", "1y", "2y"],
                  description: "Time period for historical analysis"
                },
                analysisType: {
                  type: "string",
                  enum: ["quick", "detailed"],
                  description: "Depth of analysis requested"
                }
              }
            }
          },
          required: ["query"]
        }
      }
    ]
  };
});

/**
 * Handle tool execution
 * Forwards requests to n8n webhook and returns results
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name !== "ask_advisory_agent") {
    return {
      content: [
        {
          type: "text",
          text: `Unknown tool: ${name}`
        }
      ],
      isError: true
    };
  }

  if (!args) {
    return {
      content: [
        {
          type: "text",
          text: "Missing arguments for ask_advisory_agent tool"
        }
      ],
      isError: true
    };
  }

  try {
    // Log the request (to stderr so it doesn't interfere with MCP protocol)
    console.error(`[MCP Bridge] Forwarding request to n8n webhook...`);
    console.error(`[MCP Bridge] Query: ${args.query}`);
    if (args.context) {
      console.error(`[MCP Bridge] Context: ${JSON.stringify(args.context)}`);
    }

    // Call n8n webhook
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tool: name,
        query: args.query,
        context: args.context || {},
        timestamp: new Date().toISOString()
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`n8n webhook returned ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();

    console.error(`[MCP Bridge] Received response from n8n`);

    // Return the result to the LLM
    return {
      content: [
        {
          type: "text",
          text: typeof result === 'string' ? result : JSON.stringify(result, null, 2)
        }
      ]
    };

  } catch (error: any) {
    console.error(`[MCP Bridge] Error: ${error.message}`);

    // Handle different error types
    let errorMessage = `Error communicating with advisory agent: ${error.message}`;
    
    if (error.name === 'AbortError') {
      errorMessage = `Advisory agent request timed out after ${WEBHOOK_TIMEOUT_MS / 1000} seconds. The analysis may be taking longer than expected.`;
    } else if (error.message.includes('fetch failed')) {
      errorMessage = `Could not reach n8n webhook at ${N8N_WEBHOOK_URL}. Please check that:\n1. The webhook URL is correct\n2. Your n8n instance is running\n3. The webhook is properly configured`;
    }

    return {
      content: [
        {
          type: "text",
          text: errorMessage
        }
      ],
      isError: true
    };
  }
});

/**
 * Start the MCP server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  
  // Log to stderr (stdout is reserved for MCP protocol)
  console.error("=".repeat(60));
  console.error("Crypto Advisory MCP Bridge Started");
  console.error("=".repeat(60));
  console.error(`n8n Webhook URL: ${N8N_WEBHOOK_URL}`);
  console.error(`Timeout: ${WEBHOOK_TIMEOUT_MS / 1000}s`);
  console.error("=".repeat(60));
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

