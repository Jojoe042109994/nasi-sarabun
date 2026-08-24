// Netlify EDGE Function (runs on Deno at the edge) instead of a classic
// serverless Function, specifically to avoid the 10-second timeout that
// classic Functions have on Netlify's free tier — AI document analysis
// (especially with scanned-page images) can easily take longer than that.
//
// The Anthropic API key is read from the ANTHROPIC_API_KEY environment
// variable you set once in Netlify's Site settings — it never reaches the
// visitor's browser.

export default async (request, context) => {
  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ error: { message: 'Method Not Allowed' } }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return new Response(JSON.stringify({
      error: { message: 'ยังไม่ได้ตั้งค่า ANTHROPIC_API_KEY บนเซิร์ฟเวอร์ Netlify — ไปที่ Site settings > Environment variables แล้วเพิ่มค่านี้ จากนั้น Deploy ใหม่อีกครั้ง' }
    }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

  let payload;
  try {
    payload = await request.json();
  } catch (e) {
    return new Response(JSON.stringify({ error: { message: 'รูปแบบคำขอไม่ถูกต้อง' } }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    return new Response(JSON.stringify(data), {
      status: response.status,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: { message: 'เรียก Anthropic API ไม่สำเร็จ: ' + err.message } }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const config = { path: '/api/analyze' };
