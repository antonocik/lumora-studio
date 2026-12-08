const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export async function handleAiImage(request, response, url) {
  const prompt = (url.searchParams.get('prompt') || 'cinematic film still').slice(0, 900);
  const width = clamp(Number(url.searchParams.get('width')) || 960, 256, 1536);
  const height = clamp(Number(url.searchParams.get('height')) || 540, 256, 1536);
  const seed = Number(url.searchParams.get('seed')) || 1;

  const target = new URL(`https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`);
  target.searchParams.set('width', String(width));
  target.searchParams.set('height', String(height));
  target.searchParams.set('seed', String(seed));

  try {
    const upstream = await fetch(target, {
      signal: AbortSignal.timeout(120_000),
      headers: { 'User-Agent': 'Lumora/1.0' },
    });
    if (!upstream.ok) {
      const body = await upstream.text();
      response.writeHead(upstream.status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(body);
      return;
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    response.writeHead(200, {
      'Content-Type': upstream.headers.get('content-type') || 'image/jpeg',
      'Content-Length': buffer.length,
      'Cache-Control': 'public, max-age=86400',
    });
    response.end(buffer);
  } catch {
    response.writeHead(504, { 'Content-Type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ error: 'AI image timeout' }));
  }
}
