import { useCallback, useEffect, useRef, useState } from 'react';

export class ApiError extends Error {
  constructor(message, { code = 'server_error', status = 0, payload = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.payload = payload;
  }
}

export async function apiFetch(path, { method = 'GET', body } = {}) {
  // Callers pass API paths such as '/api/clubs'; uploads are absolute too.
  const url = /^(\/api\/|\/uploads\/|https?:\/\/)/.test(path) ? path : `/api${path}`;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError('network', { code: 'network' });
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(payload?.error || 'Request failed', {
      code: payload?.code || 'server_error',
      status: response.status,
      payload,
    });
  }
  return payload;
}

export function useApi(path, { skip = false } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const counter = useRef(0);

  const load = useCallback(async () => {
    if (skip || !path) return;
    const current = counter.current + 1;
    counter.current = current;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch(path);
      if (counter.current === current) setData(result);
    } catch (err) {
      if (counter.current === current) setError(err);
    } finally {
      if (counter.current === current) setLoading(false);
    }
  }, [path, skip]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}
