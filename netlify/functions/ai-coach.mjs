// Netlify Function: Server-side AI Financial Assistant & Savings Coach proxy.
// Reads GEMINI_API_KEY from server environment (never exposed to browser).

export default async (request) => {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ fallback: true, reason: 'GEMINI_API_KEY not configured' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const body = await request.json();
    const { mode = 'assistant', question = '', contextSummary = {}, language = 'en' } = body || {};

    const systemInstruction =
      mode === 'coach'
        ? `You are RupeeRoot's AI Savings Coach for Indian households. Respond in language code "${language}". Using ONLY the provided JSON financial snapshot, give a concise, realistic savings plan with daily and weekly contribution recommendations and goal completion estimates.`
        : `You are RupeeRoot's AI Financial Assistant for Indian households. Respond in language code "${language}". Answer the user's financial question concisely using ONLY the provided JSON financial snapshot. Never invent numbers.`;

    const prompt = `${systemInstruction}\n\nHousehold Financial Snapshot:\n${JSON.stringify(
      contextSummary
    )}\n\nUser Request: ${String(question).slice(0, 600)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 450 },
        }),
      }
    );

    clearTimeout(timeout);

    if (!res.ok) {
      return new Response(JSON.stringify({ fallback: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const data = await res.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';

    if (!text) {
      return new Response(JSON.stringify({ fallback: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ reply: text, provider: 'gemini' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
