
import { auth, clearSession } from './store'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export async function api(path, { method = 'GET', body, raw = false } = {}) {
  const headers = {}

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  if (auth.token) {
    headers.Authorization = `Bearer ${auth.token}`
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  const res = await fetch(`${API_BASE_URL}/api/v1${normalizedPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  if (res.status === 401 && path !== '/auth/login') {
    clearSession()

    if (location.pathname !== '/login') {
      location.href = '/login'
    }

    throw new Error('Sesi berakhir. Silakan masuk kembali.')
  }

  if (!res.ok) {
    let msg = 'Terjadi kesalahan. Coba lagi.'

    try {
      const data = await res.json()

      if (typeof data.detail === 'string') {
        msg = data.detail
      } else if (Array.isArray(data.detail)) {
        msg = data.detail.map((d) => d.msg).join(', ')
      }
    } catch {
      /* respons bukan JSON */
    }

    throw new Error(msg)
  }

  if (raw) return res
  if (res.status === 204) return null

  return res.json()
}

export async function download(path, filename) {
  const res = await api(path, { raw: true })
  const url = URL.createObjectURL(await res.blob())

  const a = document.createElement('a')
  a.href = url
  a.download = filename

  document.body.appendChild(a)
  a.click()
  a.remove()

  URL.revokeObjectURL(url)
}
