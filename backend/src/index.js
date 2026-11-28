import { Resend } from 'resend';
import validator from 'validator';

const MAX_BODY = 10 * 1024;

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'X-Content-Type-Options': 'nosniff',
    };
    const json = (body, status = 200) =>
      Response.json(body, { status, headers: cors });

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...cors,
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    if (new URL(request.url).pathname !== '/contact' || request.method !== 'POST') {
      return json({ error: 'Not found.' }, 404);
    }

    let body;
    try {
      if (Number(request.headers.get('content-length')) > MAX_BODY) throw 0;
      const text = await request.text();
      if (text.length > MAX_BODY) throw 0;
      body = JSON.parse(text) ?? {};
    } catch {
      return json({ error: 'Invalid request.' }, 400);
    }

    const { name, email, message, website } = body;

    // Honeypot: real users leave this blank; bots fill it
    if (website) return json({ success: true });

    if (!name || !email || !message) {
      return json({ error: 'All fields are required.' }, 400);
    }

    const cleanName    = validator.trim(String(name));
    const cleanEmail   = validator.trim(String(email));
    const cleanMessage = validator.trim(String(message));

    if (!validator.isLength(cleanName, { min: 1, max: 100 })) {
      return json({ error: 'Name must be 1–100 characters.' }, 400);
    }
    if (!validator.isEmail(cleanEmail)) {
      return json({ error: 'Invalid email address.' }, 400);
    }
    if (!validator.isLength(cleanMessage, { min: 1, max: 2000 })) {
      return json({ error: 'Message must be 1–2000 characters.' }, 400);
    }

    // Checked after validation so typos don't use up the slot
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.CONTACT_LIMITER.limit({ key: ip });
    if (!success) {
      return json({ error: 'Please wait 10 seconds before submitting again.' }, 429);
    }

    try {
      const { error } = await new Resend(env.RESEND_API_KEY).emails.send({
        from:    'Portfolio Contact <onboarding@resend.dev>',
        to:      env.CONTACT_TO_EMAIL,
        replyTo: cleanEmail,
        subject: `Portfolio Contact - ${cleanName}`,
        text:    `Name: ${cleanName}\nEmail: ${cleanEmail}\n\nMessage:\n${cleanMessage}`,
      });
      if (error) throw error;
      return json({ success: true, message: 'Your message has been sent!' });
    } catch (err) {
      console.error('Mail error:', err);
      return json({ error: 'Failed to send message. Please try again later.' }, 500);
    }
  },
};
