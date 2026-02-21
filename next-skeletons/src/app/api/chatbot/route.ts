/**
 * NEXT.JS PREP: Chatbot API Route Handler
 * Replaces: server/routes/chatbot.js + server/controllers/chatbotController.js (43K)
 * 
 * MIGRATION NOTES:
 * - POST /message: Public — RAG-based chat with OpenAI
 * - GET /status: Public — check if chatbot is enabled
 * - GET /config: Admin — get chatbot configuration
 * - PUT /config: Admin — update chatbot configuration
 * - GET /conversations: Admin — list conversations
 * - DELETE /conversations: Admin — clear conversations
 * 
 * RAG ARCHITECTURE:
 * - getClinicContext() queries staff, procedures, services, settings
 * - Context injected into OpenAI system prompt
 * - Config stored in site_settings table as JSON
 * 
 * SECURITY:
 * - OPENAI_API_KEY is server-only (never exposed to client)
 * - Rate limit: 15 messages per minute
 * - export const runtime = 'nodejs' (for OpenAI SDK)
 */

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  return NextResponse.json({ message: 'Chatbot POST — skeleton' });
}

export async function GET(request: NextRequest) {
  return NextResponse.json({ message: 'Chatbot GET — skeleton' });
}
