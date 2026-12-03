const BASE = '/api'

async function request(path, options = {}) {
  const { headers = {}, ...rest } = options
  let response

  try {
    response = await fetch(`${BASE}${path}`, {
      ...rest,
      headers: { 'Content-Type': 'application/json', ...headers }
    })
  } catch {
    throw new Error('无法连接服务器')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('服务器响应格式异常')
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || `请求失败 (${response.status})`)
  }
  return payload.data
}

export const http = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: (path) => request(path, { method: 'DELETE' })
}
