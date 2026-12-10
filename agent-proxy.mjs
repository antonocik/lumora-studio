const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const MODEL = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
const MAX_BODY = 120_000;
const API_BASE = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/+$/, '');
const API_URL = `${API_BASE}/v1/messages`;
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT = 20;
const hits = new Map();

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function isRateLimited(request) {
  const key = request.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  if (hits.size > 1000) {
    for (const [ip, entry] of hits) if (now > entry.reset) hits.delete(ip);
  }
  const entry = hits.get(key);
  if (!entry || now > entry.reset) {
    hits.set(key, { count: 1, reset: now + RATE_WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_LIMIT;
}

export function agentHealth() {
  return { configured: Boolean(process.env.ANTHROPIC_API_KEY), model: MODEL };
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('Body too large'));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    request.on('error', reject);
  });
}

function extractJson(text) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('JSON not found');
  return JSON.parse(raw.slice(start, end + 1));
}

function buildPlanPrompt(body) {
  const brief = String(body.brief || '').replace(/\s+/g, ' ').slice(0, 1200);
  const count = clamp(Number(body.sceneCount) || 6, 3, 8);
  const target = clamp(Number(body.target) || 30, 10, 120);
  const style = String(body.styleName || body.styleId || 'Sinematik').slice(0, 80);
  const genre = String(body.genreName || body.genre || 'Drama').slice(0, 80);
  const aspect = String(body.aspect || '16:9').slice(0, 8);
  const lang = body.lang === 'en' ? 'English' : 'Indonesian';

  const system = [
    'You are a senior creative director and screenwriter for short-form films.',
    'You think in visual beats, not generic advertising copy.',
    'You write concise, specific, production-ready direction that a real editor could execute.',
    'You understand Wikimedia Commons: visualQuery must be concrete, searchable English nouns.',
    'Reply with VALID JSON only. No markdown, no commentary.',
  ].join(' ');

  const user = [
    `Brief: ${brief}`,
    `Visual style: ${style}`,
    `Genre: ${genre}`,
    `Format: ${aspect}, ${target} seconds total`,
    `Scene count: exactly ${count}`,
    `Caption language: ${lang}`,
    '',
    'Creative standard:',
    '- Build a clear arc: hook, context, turn, resolution. Every scene must earn its place.',
    '- Captions are on-screen lines, not descriptions. One sentence, max 100 characters.',
    '- Avoid clichés, generic adjectives, quotation marks, ellipses, hashtags, and emoji.',
    '- Prompts are English visual direction: subject, action, location, light, lens, composition, mood.',
    '- visualQuery is 2-5 concrete English words for Commons (e.g. "rainy Tokyo street", "Joglo house").',
    '- visualQuery must not contain style names, camera terms, brands, or abstract feelings.',
    '- Do not add scenes beyond the requested count.',
    '',
    'JSON schema:',
    '{"name":"2-5 word project title","scenes":[{"title":"2-4 words","caption":"on-screen line","prompt":"English visual direction","visualQuery":"concrete English search phrase"}]}',
  ].join('\n');

  return { system, user };
}

function buildRefinePrompt(body) {
  const instruction = String(body.instruction || '').replace(/\s+/g, ' ').slice(0, 800);
  const project = body.project && typeof body.project === 'object' ? body.project : {};
  const scenes = Array.isArray(project.scenes) ? project.scenes.slice(0, 12) : [];
  const payload = {
    name: String(project.name || '').slice(0, 80),
    brief: String(project.brief || '').slice(0, 1200),
    style: String(project.styleName || project.styleId || '').slice(0, 80),
    genre: String(project.genreName || project.genre || '').slice(0, 80),
    aspect: String(project.aspect || '').slice(0, 10),
    scenes: scenes.map((scene) => ({
      id: String(scene.id || ''),
      title: String(scene.title || '').slice(0, 80),
      caption: String(scene.caption || '').slice(0, 200),
      prompt: String(scene.prompt || '').slice(0, 500),
      visualQuery: String(scene.visualQuery || '').slice(0, 100),
    })),
  };

  const system = [
    'You are a senior film editor and creative director.',
    'You improve only what the instruction asks for, without flattening the director voice.',
    'You preserve structure and continuity. You never add generic filler.',
    'Reply with VALID JSON only. No markdown, no commentary.',
  ].join(' ');

  const user = [
    `Instruction: ${instruction}`,
    '',
    'Current project:',
    JSON.stringify(payload),
    '',
    'Rewrite the captions, prompts, and visual queries to satisfy the instruction.',
    'Keep every id, scene count, duration, shot, move, aspect, style, and genre unchanged.',
    'Captions: one on-screen sentence, max 100 characters, no quotes or ellipses.',
    'Prompts: English visual direction, 1-2 sentences, no text/watermark/logo.',
    'visualQuery: 2-5 concrete English words for Wikimedia Commons; no style or camera terms.',
    'Return only changed fields where possible, but always include each scene id.',
    'JSON: {"scenes":[{"id":"...","caption":"...","prompt":"...","visualQuery":"..."}]}',
  ].join('\n');

  return { system, user };
}

export async function handleAgent(request, response) {
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'method_not_allowed' });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    sendJson(response, 503, {
      error: 'claude_not_configured',
      message: 'Set ANTHROPIC_API_KEY di server untuk mengaktifkan Claude.',
    });
    return;
  }

  if (isRateLimited(request)) {
    response.setHeader('Retry-After', '600');
    sendJson(response, 429, {
      error: 'rate_limited',
      message: 'Batas 20 permintaan per 10 menit. Coba lagi nanti.',
    });
    return;
  }

  let body;
  try {
    body = JSON.parse(await readBody(request));
  } catch {
    sendJson(response, 400, { error: 'invalid_json' });
    return;
  }

  if (!body || typeof body !== 'object' || !['plan', 'refine'].includes(body.task)) {
    sendJson(response, 400, { error: 'invalid_task' });
    return;
  }

  if (body.task === 'refine' && !String(body.instruction || '').trim()) {
    sendJson(response, 400, { error: 'missing_instruction' });
    return;
  }

  const prompt = body.task === 'plan' ? buildPlanPrompt(body) : buildRefinePrompt(body);

  try {
    const upstream = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4000,
        temperature: 0.65,
        system: prompt.system,
        messages: [{ role: 'user', content: prompt.user }],
      }),
      signal: AbortSignal.timeout(60_000),
    });

    if (!upstream.ok) {
      const detail = (await upstream.text()).slice(0, 500);
      sendJson(response, 502, {
        error: 'claude_error',
        status: upstream.status,
        detail,
      });
      return;
    }

    const data = await upstream.json();
    const text = Array.isArray(data.content)
      ? data.content
          .filter((part) => part && part.type === 'text')
          .map((part) => part.text)
          .join('\n')
      : '';

    let parsed;
    try {
      parsed = extractJson(text);
    } catch {
      sendJson(response, 502, { error: 'claude_invalid_json' });
      return;
    }

    sendJson(response, 200, { ok: true, model: MODEL, data: parsed });
  } catch {
    sendJson(response, 504, { error: 'claude_timeout' });
  }
}
