/**
 * REST API Server for ChatGPT Custom GPT Integration
 * 
 * This Express.js server exposes the crypto advisory agent as REST endpoints
 * that can be called by ChatGPT Custom GPTs via Actions.
 */

import express, { Request, Response } from 'express';
import cors from 'cors';

// Configuration
const PORT = process.env.PORT || 3000;
const N8N_WEBHOOK_URL = process.env.N8N_WEBHOOK_URL || "https://your-n8n-cloud.app.n8n.cloud/webhook/crypto-advisory";
const WEBHOOK_TIMEOUT_MS = parseInt(process.env.WEBHOOK_TIMEOUT_MS || "60000");
const API_KEY = process.env.API_KEY; // Optional: for securing the API

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Optional: API Key authentication
const authenticateApiKey = (req: Request, res: Response, next: any) => {
  if (!API_KEY) {
    // No API key configured, skip auth
    return next();
  }

  const providedKey = req.headers['x-api-key'] || req.query.api_key;
  
  if (providedKey !== API_KEY) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or missing API key'
    });
  }
  
  next();
};

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    service: 'crypto-advisory-api',
    timestamp: new Date().toISOString(),
    n8nWebhookConfigured: !!N8N_WEBHOOK_URL && !N8N_WEBHOOK_URL.includes('your-n8n-cloud')
  });
});

// OpenAPI spec endpoint (for ChatGPT Actions)
app.get('/openapi.json', (req: Request, res: Response) => {
  // Force HTTPS for Railway deployments
  const protocol = req.get('host')?.includes('railway.app') ? 'https' : req.protocol;
  const baseUrl = protocol + '://' + req.get('host');
  
  const spec = {
    openapi: '3.1.0',
    info: {
      title: 'Crypto Advisory Agent API',
      description: 'API for analyzing crypto portfolios and providing investment advice using historical data from CoinGecko',
      version: '1.0.0'
    },
    servers: [
      {
        url: baseUrl,
        description: 'Production server'
      }
    ],
    paths: {
      '/api/advisory/ask': {
        post: {
          summary: 'Ask the crypto advisory agent',
          description: 'Consult the crypto advisory agent for portfolio analysis, asset research, and investment recommendations',
          operationId: 'askAdvisoryAgent',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['query'],
                  properties: {
                    query: {
                      type: 'string',
                      description: 'Your question or request for the advisory agent',
                      example: 'Analyze a portfolio with 40% Bitcoin, 30% Ethereum, 20% Solana, 10% NEAR over the past year'
                    },
                    context: {
                      type: 'object',
                      description: 'Optional structured context',
                      properties: {
                        assets: {
                          type: 'array',
                          items: { type: 'string' },
                          description: 'Array of crypto asset symbols',
                          example: ['bitcoin', 'ethereum', 'solana', 'near']
                        },
                        ratios: {
                          type: 'array',
                          items: { type: 'number' },
                          description: 'Allocation percentages (must sum to 100)',
                          example: [40, 30, 20, 10]
                        },
                        period: {
                          type: 'string',
                          enum: ['7d', '30d', '90d', '1y', '2y'],
                          description: 'Time period for analysis',
                          example: '1y'
                        },
                        analysisType: {
                          type: 'string',
                          enum: ['quick', 'detailed'],
                          description: 'Depth of analysis',
                          example: 'detailed'
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': {
              description: 'Successful response from advisory agent',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      success: {
                        type: 'boolean',
                        example: true
                      },
                      query: {
                        type: 'string',
                        example: 'Analyze a portfolio...'
                      },
                      response: {
                        type: 'string',
                        description: 'The advisory agent\'s response'
                      },
                      timestamp: {
                        type: 'string',
                        format: 'date-time'
                      }
                    }
                  }
                }
              }
            },
            '400': {
              description: 'Bad request (missing or invalid parameters)'
            },
            '500': {
              description: 'Server error or n8n webhook error'
            },
            '504': {
              description: 'Request timeout'
            }
          }
        }
      }
    },
    components: {
      schemas: {},
      securitySchemes: API_KEY ? {
        ApiKeyAuth: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      } : {}
    },
    security: API_KEY ? [{ ApiKeyAuth: [] }] : []
  };

  res.json(spec);
});

// Main advisory endpoint
app.post('/api/advisory/ask', authenticateApiKey, async (req: Request, res: Response) => {
  const { query, context } = req.body;

  // Validate input
  if (!query || typeof query !== 'string') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Missing or invalid "query" parameter'
    });
  }

  try {
    console.log(`[API] Received query: ${query}`);
    if (context) {
      console.log(`[API] Context: ${JSON.stringify(context)}`);
    }

    // Call n8n webhook
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tool: 'ask_advisory_agent',
        query: query,
        context: context || {},
        timestamp: new Date().toISOString()
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`n8n webhook returned ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();

    console.log(`[API] Received response from n8n`);

    // Return formatted response
    res.json({
      success: true,
      query: query,
      response: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
      timestamp: new Date().toISOString(),
      data: typeof result === 'object' ? result : null
    });

  } catch (error: any) {
    console.error(`[API] Error: ${error.message}`);

    // Handle different error types
    let statusCode = 500;
    let errorMessage = `Error communicating with advisory agent: ${error.message}`;
    
    if (error.name === 'AbortError') {
      statusCode = 504;
      errorMessage = `Advisory agent request timed out after ${WEBHOOK_TIMEOUT_MS / 1000} seconds`;
    } else if (error.message.includes('fetch failed')) {
      statusCode = 502;
      errorMessage = `Could not reach n8n webhook. Please check configuration.`;
    }

    res.status(statusCode).json({
      error: error.name || 'Error',
      message: errorMessage,
      timestamp: new Date().toISOString()
    });
  }
});

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.json({
    service: 'Crypto Advisory Agent API',
    version: '1.0.0',
    description: 'REST API for crypto portfolio analysis and investment advice',
    endpoints: {
      health: '/health',
      openapi: '/openapi.json',
      advisory: '/api/advisory/ask'
    },
    documentation: 'See /openapi.json for full API specification'
  });
});

// Start server
app.listen(PORT, () => {
  console.log('='.repeat(60));
  console.log('Crypto Advisory REST API Server Started');
  console.log('='.repeat(60));
  console.log(`Port: ${PORT}`);
  console.log(`n8n Webhook URL: ${N8N_WEBHOOK_URL}`);
  console.log(`Timeout: ${WEBHOOK_TIMEOUT_MS / 1000}s`);
  console.log(`API Key Protection: ${API_KEY ? 'Enabled' : 'Disabled'}`);
  console.log('='.repeat(60));
  console.log(`Health Check: http://localhost:${PORT}/health`);
  console.log(`OpenAPI Spec: http://localhost:${PORT}/openapi.json`);
  console.log(`Advisory API: http://localhost:${PORT}/api/advisory/ask`);
  console.log('='.repeat(60));
});

export default app;

