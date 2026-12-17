import pool from '../config/database.js';
import logger from '../utils/logger.js';
import { validateUserMessage, detectPromptInjection, REFUSAL_MESSAGE } from '../utils/promptGuard.js';
import {
  detectContextType,
  extractSymbol,
  getStockAnalysisContext,
  getPortfolioComplianceContext,
  getPurificationContext,
  getPortfolioAnalysisContext,
  getMarketInsightContext,
  generateAIResponse,
  saveConversation,
  getConversationHistory,
  createConversation,
  getUserConversations,
  getTokenUsageStats
} from '../utils/aiService.js';
import { checkRateLimit, getRateLimitStatus } from '../utils/rateLimiter.js';

/**
 * POST /api/ai/chat
 * Send message to AI and get response
 */
export const chatWithAI = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId, portfolioId } = req.body;

    // Validate input: length limit and invisible/control characters stripped
    const validation = validateUserMessage(req.body.message);
    if (!validation.ok) {
      return res.status(400).json({ success: false, message: validation.error });
    }
    const message = validation.message;

    // Check rate limit
    const rateLimitCheck = await checkRateLimit(userId, 'ai_chat');
    if (!rateLimitCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded. Please try again later.',
        retryAfter: rateLimitCheck.retryAfter,
        resetTime: new Date(rateLimitCheck.resetTime)
      });
    }

    // Screen for prompt-injection attempts before any context is loaded or the model is called.
    // Flagged messages are refused and never stored, so they can't be replayed via history.
    const injection = detectPromptInjection(message);
    if (injection.flagged) {
      logger.warn('Prompt injection attempt blocked', { userId, reason: injection.reason, preview: message.slice(0, 80) });
      return res.status(200).json({
        success: true,
        data: { conversationId: conversationId || null, message: REFUSAL_MESSAGE, source: 'guard', blocked: true }
      });
    }

    // A conversation may only be continued by its owner; otherwise another user's history
    // would be sent to the model and could be echoed back.
    if (conversationId) {
      const owned = await pool.query(
        'SELECT 1 FROM ai_conversations WHERE id = $1 AND user_id = $2',
        [conversationId, userId]
      );
      if (owned.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Conversation not found' });
      }
    }

    // Detect context type
    const contextType = detectContextType(message);
    let context = null;
    let finalConversationId = conversationId;

    // Get context based on type
    switch (contextType) {
      case 'stock_analysis': {
        const symbol = extractSymbol(message);
        if (symbol) {
          context = await getStockAnalysisContext(symbol);
        }
        break;
      }

      case 'portfolio_compliance': {
        if (portfolioId) {
          context = await getPortfolioComplianceContext(userId, portfolioId);
        } else {
          // Get user's first portfolio
          const portfolioResult = await pool.query(
            `SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false LIMIT 1`,
            [userId]
          );
          if (portfolioResult.rows.length > 0) {
            context = await getPortfolioComplianceContext(userId, portfolioResult.rows[0].id);
          }
        }
        break;
      }

      case 'purification_calculation': {
        if (portfolioId) {
          context = await getPurificationContext(userId, portfolioId);
        } else {
          // Get user's first portfolio
          const portfolioResult = await pool.query(
            `SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false LIMIT 1`,
            [userId]
          );
          if (portfolioResult.rows.length > 0) {
            context = await getPurificationContext(userId, portfolioResult.rows[0].id);
          }
        }
        break;
      }

      case 'portfolio_analysis': {
        if (portfolioId) {
          context = await getPortfolioAnalysisContext(userId, portfolioId);
        } else {
          // Get user's first portfolio
          const portfolioResult = await pool.query(
            `SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false LIMIT 1`,
            [userId]
          );
          if (portfolioResult.rows.length > 0) {
            context = await getPortfolioAnalysisContext(userId, portfolioResult.rows[0].id);
          }
        }
        break;
      }

      case 'market_insight': {
        context = await getMarketInsightContext();
        break;
      }

      case 'investment_advice':
      case 'risk_assessment': {
        // For investment advice and risk assessment, get portfolio context if available
        if (portfolioId) {
          context = await getPortfolioAnalysisContext(userId, portfolioId);
        } else {
          // Get user's first portfolio
          const portfolioResult = await pool.query(
            `SELECT id FROM portfolios WHERE user_id = $1 AND is_deleted = false LIMIT 1`,
            [userId]
          );
          if (portfolioResult.rows.length > 0) {
            context = await getPortfolioAnalysisContext(userId, portfolioResult.rows[0].id);
          }
        }
        break;
      }
    }

    // Get conversation history if conversation exists
    let conversationHistory = [];
    if (finalConversationId) {
      conversationHistory = await getConversationHistory(finalConversationId, 5);
    } else {
      // Create new conversation
      const newConversation = await createConversation(
        userId,
        `Chat - ${new Date().toLocaleString()}`,
        contextType,
        context
      );
      finalConversationId = newConversation.id;
    }

    // Generate AI response
    const aiResponse = await generateAIResponse(message, contextType, context, conversationHistory);

    if (!aiResponse.success) {
      return res.status(500).json({
        success: false,
        message: 'Error generating response'
      });
    }

    // Save user message
    await saveConversation(userId, finalConversationId, 'user', message, contextType, context);

    // Save AI response
    await saveConversation(userId, finalConversationId, 'assistant', aiResponse.message, contextType, context);

    // Update conversation timestamp
    await pool.query(
      `UPDATE ai_conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [finalConversationId]
    );

    res.status(200).json({
      success: true,
      data: {
        conversationId: finalConversationId,
        message: aiResponse.message,
        contextType: aiResponse.contextType,
        context: aiResponse.context,
        source: aiResponse.source,
        rateLimit: {
          remaining: rateLimitCheck.remaining,
          resetTime: new Date(rateLimitCheck.resetTime)
        }
      }
    });
  } catch (error) {
    console.error('Chat with AI error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing chat request'
    });
  }
};

/**
 * GET /api/ai/conversations
 * Get user's conversation history
 */
export const getConversations = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { limit = 20 } = req.query;

    const conversations = await getUserConversations(userId, parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        conversations,
        count: conversations.length
      }
    });
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching conversations'
    });
  }
};

/**
 * GET /api/ai/conversations/:conversationId
 * Get specific conversation with all messages
 */
export const getConversationDetail = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId } = req.params;

    // Verify conversation belongs to user
    const conversationResult = await pool.query(
      `SELECT id, title, context_type, context_data, created_at, updated_at
       FROM ai_conversations
       WHERE id = $1 AND user_id = $2`,
      [conversationId, userId]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    const conversation = conversationResult.rows[0];

    // Get all messages
    const messagesResult = await pool.query(
      `SELECT id, role, message, context, response_type, created_at
       FROM ai_messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [conversationId]
    );

    res.status(200).json({
      success: true,
      data: {
        conversation: {
          id: conversation.id,
          title: conversation.title,
          contextType: conversation.context_type,
          contextData: conversation.context_data,
          createdAt: conversation.created_at,
          updatedAt: conversation.updated_at
        },
        messages: messagesResult.rows.map(msg => ({
          id: msg.id,
          role: msg.role,
          message: msg.message,
          context: msg.context,
          responseType: msg.response_type,
          createdAt: msg.created_at
        })),
        messageCount: messagesResult.rows.length
      }
    });
  } catch (error) {
    console.error('Get conversation detail error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching conversation'
    });
  }
};

/**
 * DELETE /api/ai/conversations/:conversationId
 * Delete a conversation
 */
export const deleteConversation = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId } = req.params;

    // Verify conversation belongs to user
    const conversationResult = await pool.query(
      `SELECT id FROM ai_conversations WHERE id = $1 AND user_id = $2`,
      [conversationId, userId]
    );

    if (conversationResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    // Delete messages first (cascade)
    await pool.query(
      `DELETE FROM ai_messages WHERE conversation_id = $1`,
      [conversationId]
    );

    // Delete conversation
    await pool.query(
      `DELETE FROM ai_conversations WHERE id = $1`,
      [conversationId]
    );

    res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully'
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting conversation'
    });
  }
};

/**
 * GET /api/ai/rate-limit
 * Get current rate limit status
 */
export const getRateLimitInfo = async (req, res) => {
  try {
    const userId = req.user.userId;

    const status = await getRateLimitStatus(userId, 'ai_chat');

    res.status(200).json({
      success: true,
      data: {
        endpoint: 'ai_chat',
        used: status.used,
        limit: status.limit,
        remaining: status.remaining,
        resetTime: status.resetTime,
        resetIn: status.resetIn
      }
    });
  } catch (error) {
    console.error('Get rate limit error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching rate limit info'
    });
  }
};

/**
 * GET /api/ai/token-usage
 * Get token usage statistics
 */
export const getTokenUsageStatistics = async (req, res) => {
  try {
    const { period = 'day' } = req.query;

    // Check if user is admin (in a real app, you'd have admin role check)
    // For now, allow any authenticated user to view their own usage
    
    const stats = await getTokenUsageStats(period);

    res.status(200).json({
      success: true,
      data: {
        period,
        statistics: stats,
        estimatedCost: stats.total_cost,
        averageTokensPerRequest: stats.avg_total_tokens,
        efficiency: stats.total_tokens > 0 
          ? (stats.total_completion_tokens / stats.total_tokens) * 100 
          : 0
      }
    });
  } catch (error) {
    console.error('Get token usage statistics error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching token usage statistics'
    });
  }
};

/**
 * POST /api/ai/analyze-stock/:symbol
 * Analyze a specific stock
 */
export const analyzeStock = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { symbol } = req.params;

    // Check rate limit
    const rateLimitCheck = await checkRateLimit(userId, 'ai_chat');
    if (!rateLimitCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded',
        retryAfter: rateLimitCheck.retryAfter
      });
    }

    // Get stock context
    const context = await getStockAnalysisContext(symbol);

    if (!context) {
      return res.status(404).json({
        success: false,
        message: `Stock ${symbol} not found`
      });
    }

    // Generate analysis
    const message = `Analyze ${symbol}`;
    const aiResponse = await generateAIResponse(message, 'stock_analysis', context, []);

    res.status(200).json({
      success: true,
      data: {
        symbol: symbol.toUpperCase(),
        analysis: aiResponse.message,
        context: aiResponse.context,
        rateLimit: {
          remaining: rateLimitCheck.remaining,
          resetTime: new Date(rateLimitCheck.resetTime)
        }
      }
    });
  } catch (error) {
    console.error('Analyze stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Error analyzing stock'
    });
  }
};

/**
 * POST /api/ai/check-compliance/:portfolioId
 * Check portfolio compliance
 */
export const checkCompliance = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;

    // Check rate limit
    const rateLimitCheck = await checkRateLimit(userId, 'ai_chat');
    if (!rateLimitCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded',
        retryAfter: rateLimitCheck.retryAfter
      });
    }

    // Get compliance context
    const context = await getPortfolioComplianceContext(userId, portfolioId);

    if (!context) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Generate compliance report
    const message = `Check portfolio compliance`;
    const aiResponse = await generateAIResponse(message, 'portfolio_compliance', context, []);

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        complianceReport: aiResponse.message,
        context: aiResponse.context,
        rateLimit: {
          remaining: rateLimitCheck.remaining,
          resetTime: new Date(rateLimitCheck.resetTime)
        }
      }
    });
  } catch (error) {
    console.error('Check compliance error:', error);
    res.status(500).json({
      success: false,
      message: 'Error checking compliance'
    });
  }
};

/**
 * POST /api/ai/calculate-purification/:portfolioId
 * Calculate purification needed
 */
export const calculatePurification = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { portfolioId } = req.params;

    // Check rate limit
    const rateLimitCheck = await checkRateLimit(userId, 'ai_chat');
    if (!rateLimitCheck.allowed) {
      return res.status(429).json({
        success: false,
        message: 'Rate limit exceeded',
        retryAfter: rateLimitCheck.retryAfter
      });
    }

    // Get purification context
    const context = await getPurificationContext(userId, portfolioId);

    if (!context) {
      return res.status(404).json({
        success: false,
        message: 'Portfolio not found'
      });
    }

    // Generate purification calculation
    const message = `Calculate purification`;
    const aiResponse = await generateAIResponse(message, 'purification_calculation', context, []);

    res.status(200).json({
      success: true,
      data: {
        portfolioId,
        purificationCalculation: aiResponse.message,
        context: aiResponse.context,
        rateLimit: {
          remaining: rateLimitCheck.remaining,
          resetTime: new Date(rateLimitCheck.resetTime)
        }
      }
    });
  } catch (error) {
    console.error('Calculate purification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error calculating purification'
    });
  }
};
