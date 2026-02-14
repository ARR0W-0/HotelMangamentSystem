const BASE_URL = (import.meta.env.VITE_API_URL ?? '').trim()

if (!BASE_URL) {
  throw new Error('VITE_API_URL is not configured. Please set it in your .env file.')
}

function getAuthToken() {
  const user = sessionStorage.getItem('currentUser')
  if (!user) return null
  try {
    const parsed = JSON.parse(user)
    return parsed.token ?? null
  } catch {
    return null
  }
}

/**
 * @param {string} path - API path (e.g. '/rooms'). No leading slash required.
 * @param {RequestInit & { body?: object }} [options] - fetch options. Pass body as object for JSON.
 * @returns {Promise<any>} - Parsed JSON or throws on error
 */
export async function request(path, options = {}) {
  const { body, method = 'GET', ...rest } = options
  const pathOnly = path.replace(/^\//, '')
  const url = `${BASE_URL.replace(/\/$/, '')}/${pathOnly}`
  const token = getAuthToken()
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...(rest.headers ?? {}),
  }
  const config = {
    ...rest,
    method,
    headers,
    ...(body != null && { body: JSON.stringify(body) }),
  }

  const res = await fetch(url, config)
  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    const message = data?.message ?? data?.error ?? res.statusText ?? 'Request failed'
    const err = new Error(message)
    err.status = res.status
    err.data = data
    throw err
  }

  return data
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}
