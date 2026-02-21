import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { message, history } = await request.json();
    if (!message) return NextResponse.json({ success: false, error: 'Message is required' }, { status: 400 });

    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ success: true, data: { reply: 'Chatbot jest tymczasowo niedostępny. Prosimy o kontakt telefoniczny: +48 91 433 69 81' } });
    }

    if (process.env.GEMINI_API_KEY) {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            ...(history || []).map((h: { role: string; content: string }) => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: h.content }] })),
            { role: 'user', parts: [{ text: message }] },
          ],
          systemInstruction: { parts: [{ text: 'Jesteś asystentem Art Medical Center w Szczecinie - kliniki chirurgii plastycznej i medycyny estetycznej. Odpowiadaj po polsku, profesjonalnie i pomocnie. Nie udzielaj porad medycznych - kieruj pacjentów na konsultację. Telefon: +48 91 433 69 81, email: recepcja@artmedicalcenter.pl' }] },
        }),
      });
      const data = await res.json();
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'Przepraszam, nie mogę teraz odpowiedzieć.';
      return NextResponse.json({ success: true, data: { reply } });
    }

    if (process.env.OPENAI_API_KEY) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'Jesteś asystentem Art Medical Center w Szczecinie - kliniki chirurgii plastycznej i medycyny estetycznej. Odpowiadaj po polsku, profesjonalnie i pomocnie. Nie udzielaj porad medycznych - kieruj pacjentów na konsultację. Telefon: +48 91 433 69 81, email: recepcja@artmedicalcenter.pl' },
            ...(history || []).map((h: { role: string; content: string }) => ({ role: h.role, content: h.content })),
            { role: 'user', content: message },
          ],
          max_tokens: 500,
        }),
      });
      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content || 'Przepraszam, nie mogę teraz odpowiedzieć.';
      return NextResponse.json({ success: true, data: { reply } });
    }

    return NextResponse.json({ success: true, data: { reply: 'Chatbot jest tymczasowo niedostępny.' } });
  } catch (error) {
    console.error('Chatbot error:', error);
    return NextResponse.json({ success: false, error: 'Chatbot error' }, { status: 500 });
  }
}
