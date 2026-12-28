import { reactive } from 'vue'

export const auth = reactive({
  token: localStorage.getItem('gatherly_token') || '',
  user: JSON.parse(localStorage.getItem('gatherly_user') || 'null'),
})

export const ui = reactive({ crumb: '', toasts: [] })

export function setSession(token, user) {
  auth.token = token
  auth.user = user
  localStorage.setItem('gatherly_token', token)
  localStorage.setItem('gatherly_user', JSON.stringify(user))
}

export function clearSession() {
  auth.token = ''
  auth.user = null
  localStorage.removeItem('gatherly_token')
  localStorage.removeItem('gatherly_user')
}

export function setCrumb(text) {
  ui.crumb = text || ''
}

export function toast(text, tone = 'success') {
  const id = Date.now() + Math.random()
  ui.toasts.push({ id, text, tone })
  setTimeout(() => {
    const i = ui.toasts.findIndex((t) => t.id === id)
    if (i >= 0) ui.toasts.splice(i, 1)
  }, 4000)
}
