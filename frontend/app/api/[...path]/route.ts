import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:8000';

async function handler(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> | { path: string[] } }
) {
  const resolvedParams = await Promise.resolve(context.params);
  const pathStr = resolvedParams?.path ? resolvedParams.path.join('/') : '';
  const search = req.nextUrl.search || '';
  const targetUrl = `${BACKEND_URL}/api/${pathStr}${search}`;

  const headers = new Headers();
  req.headers.forEach((val, key) => {
    if (key !== 'host' && key !== 'content-length') {
      headers.set(key, val);
    }
  });

  const init: RequestInit = {
    method: req.method,
    headers,
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    init.body = await req.arrayBuffer();
  }

  try {
    const res = await fetch(targetUrl, init);
    const data = await res.arrayBuffer();
    return new NextResponse(data, {
      status: res.status,
      headers: {
        'Content-Type': res.headers.get('Content-Type') || 'application/json',
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { detail: `Next.js proxy to backend failed: ${err?.message || err}` },
      { status: 502 }
    );
  }
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
export const PATCH = handler;
export const OPTIONS = handler;
