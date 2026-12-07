// Optional polish with an open-source model. Two free ways to run one:
//   1. In the browser with WebLLM (WebGPU). Model weights download once
//      (~0.9 GB), then it runs offline on the user's own GPU. No server, no key.
//   2. A local Ollama server (`ollama run llama3.2`) if the user already has one.
// The template email is always the fallback. The model may only rephrase:
// checkFacts() rejects output that adds names, numbers or companies that are
// not in the original draft, so the email stays true.

export const WEBLLM_MODEL = 'Llama-3.2-1B-Instruct-q4f16_1-MLC'
let engine = null

const PROMPT = (draft) => `Rewrite this cold email so it reads naturally and warmly, like a real person wrote it.
Rules: keep it under 130 words. Keep the greeting, the ask and the signature.
Do NOT add any fact, name, number, company, school or claim that is not already in the email.
Return only the email body, nothing else.

EMAIL:
${draft}`

export function hasWebGPU() {
  return typeof navigator !== 'undefined' && 'gpu' in navigator
}

export async function polishWithWebLLM(draft, onProgress) {
  if (!engine) {
    const webllm = await import('@mlc-ai/web-llm')
    engine = await webllm.CreateMLCEngine(WEBLLM_MODEL, {
      initProgressCallback: (p) => onProgress?.(p.text || ''),
    })
  }
  const res = await engine.chat.completions.create({
    messages: [{ role: 'user', content: PROMPT(draft) }],
    temperature: 0.4,
    max_tokens: 300,
  })
  return res.choices[0].message.content.trim()
}

export async function polishWithOllama(draft, model = 'llama3.2') {
  const r = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt: PROMPT(draft), stream: false, options: { temperature: 0.4 } }),
  })
  if (!r.ok) throw new Error('Ollama is not running on localhost:11434')
  return (await r.json()).response.trim()
}

// Words that start with a capital letter (not at sentence start) and numbers.
function factTokens(text) {
  const tokens = new Set()
  for (const m of text.matchAll(/(?<![.!?]\s|^|\n)\b([A-Z][a-zA-Z0-9&.-]+)/g)) tokens.add(m[1].replace(/[.,]$/, ''))
  for (const m of text.matchAll(/\b\d[\d,.%]*\b/g)) tokens.add(m[0])
  return tokens
}

export function checkFacts(original, rewritten) {
  const allowed = new Set([...factTokens(original)].map((t) => t.toLowerCase()))
  const originalLower = original.toLowerCase()
  const added = [...factTokens(rewritten)].filter((t) => !allowed.has(t.toLowerCase()) && !originalLower.includes(t.toLowerCase()))
  const tooLong = (rewritten.match(/\S+/g) || []).length > 160
  return { ok: added.length === 0 && !tooLong && rewritten.length > 40, added, tooLong }
}
