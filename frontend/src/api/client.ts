import axios from 'axios'

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'))
  return match ? decodeURIComponent(match[2]) : null
}

export const apiClient = axios.create({
  // In dev, '' + the Vite proxy keeps everything same-origin. In production,
  // set VITE_API_URL to your deployed backend's URL (see docs/DEPLOYMENT.md).
  baseURL: import.meta.env.VITE_API_URL ?? '',
  withCredentials: true, // send the Django session cookie
})

// Django's CSRF protection expects the token from the csrftoken cookie
// echoed back in this header on unsafe methods.
apiClient.interceptors.request.use((config) => {
  const csrfToken = getCookie('csrftoken')
  if (csrfToken && config.headers) {
    config.headers['X-CSRFToken'] = csrfToken
  }
  return config
})

if (import.meta.env.PROD && import.meta.env.VITE_API_URL) {
  // Cross-origin API calls need CORS + third-party cookies. On Vercel, leave VITE_API_URL empty
  // so the /api proxy in vercel.json keeps everything same-origin.
  console.warn(`[ponos] VITE_API_URL is set (${import.meta.env.VITE_API_URL}); requests go cross-origin.`)
}

/** Pull the array out of a DRF response, tolerating anything unexpected (e.g. an HTML error page). */
export function asList<T>(data: unknown): T[] {
  const results = (data as { results?: unknown } | null)?.results
  if (Array.isArray(results)) return results as T[]
  return Array.isArray(data) ? (data as T[]) : []
}
