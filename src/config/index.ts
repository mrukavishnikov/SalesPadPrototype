import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  env: process.env.NODE_ENV || 'development',

  ai: {
    mockMode: process.env.AI_MOCK_MODE === 'true',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    temperature: parseFloat(process.env.AI_TEMPERATURE || '0.7')
  },

  queue: {
    processingInterval: 1000, // 1 second
    defaultMaxAttempts: 3
  }
};
