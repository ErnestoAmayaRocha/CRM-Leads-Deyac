import axios from 'axios'

/**
 * Cliente compartido compatible con OpenAI Chat Completions (Groq, xAI Grok, OpenRouter).
 */
export async function callAiCompletion({ prompt, temperature = 0.3 }) {
  const apiKey = (process.env.AI_API_KEY || process.env.XAI_API_KEY || '').trim()
  const isGroqKey = apiKey.startsWith('gsk_')

  let baseUrl = (
    process.env.AI_BASE_URL ||
    process.env.XAI_BASE_URL ||
    'https://api.groq.com/openai/v1'
  ).replace(/\/$/, '')

  let model = process.env.AI_MODEL || process.env.XAI_MODEL || 'openai/gpt-oss-120b'

  // Si la clave es de Groq (gsk_...) pero .env aún tiene valores de xAI, corregir automáticamente
  if (isGroqKey && baseUrl.includes('api.x.ai')) {
    baseUrl = 'https://api.groq.com/openai/v1'
  }
  if (isGroqKey && model.startsWith('grok-')) {
    model = 'openai/gpt-oss-120b'
  }

  if (!apiKey) {
    throw new Error('API key de IA no configurada (XAI_API_KEY / AI_API_KEY)')
  }

  try {
    const response = await axios.post(
      `${baseUrl}/chat/completions`,
      {
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 60_000,
      },
    )

    return {
      content: response.data.choices[0]?.message?.content ?? '{}',
      tokensUsed: response.data.usage?.total_tokens ?? 0,
      model,
      provider: baseUrl.includes('groq.com') ? 'groq' : 'xai',
    }
  } catch (err) {
    const upstreamMsg = err.response?.data?.error?.message ?? err.message
    const error = new Error(`Error de IA (${baseUrl}): ${upstreamMsg}`)
    error.status = 502
    throw error
  }
}
