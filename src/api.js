// Calls the mocked back end; ?lang= selects the language of the returned content.
export async function api(path, { method = 'GET', body, token, locale } = {}) {
  const url = `/api${path}${locale ? `${path.includes('?') ? '&' : '?'}lang=${encodeURIComponent(locale)}` : ''}`;
  const res = await fetch(url, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}
