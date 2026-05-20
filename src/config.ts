import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 4000,
  databaseUrl: process.env.DATABASE_URL ?? 'mysql://appuser:apppassword@localhost:3306/question_bank',
  ollamaApiUrl: process.env.OLLAMA_API_URL ?? '',
  ollamaModel: process.env.OLLAMA_MODEL ?? 'gemma4-e2b'
};
