import type { LanguageCode } from '../data/languages'

export interface GoogleResult {
  text: string
  from: LanguageCode
}

interface Endpoint {
  url: string
  params: Record<string, string>
  parse: (data: any) => { text: string; from?: string }
}

// 兩個都不需要 token；前者被限流時改用後者
const endpoints: Endpoint[] = [
  {
    url: 'https://translate.googleapis.com/translate_a/single',
    params: { client: 'gtx', dt: 't', dj: '1' },
    parse: data => ({
      text: data.sentences.map((s: { trans?: string }) => s.trans ?? '').join(''),
      from: data.src,
    }),
  },
  {
    url: 'https://clients5.google.com/translate_a/t',
    params: { client: 'dict-chrome-ex' },
    // 指定來源語言時回 ["譯文"]，自動偵測時回 [["譯文", "en"]]
    parse: ([first]) => Array.isArray(first)
      ? { text: first[0], from: first[1] }
      : { text: first },
  },
]

async function request({ url, params, parse }: Endpoint, text: string, from: LanguageCode, to: LanguageCode): Promise<GoogleResult> {
  const query = new URLSearchParams({ ...params, sl: from, tl: to, ie: 'UTF-8', oe: 'UTF-8' })
  const response = await fetch(`${url}?${query}`, {
    method: 'POST',
    body: new URLSearchParams({ q: text }),
    signal: AbortSignal.timeout(8000),
  })
  if (response.status === 429)
    throw new Error('Google is rate limiting this network, please try again later')
  // 被擋時 Google 會回 HTML，不能直接當 JSON 解析
  if (!response.ok || !response.headers.get('content-type')?.includes('json'))
    throw new Error(`Google Translate is unavailable (HTTP ${response.status})`)

  const result = parse(await response.json())
  if (typeof result.text !== 'string')
    throw new Error('Unexpected response from Google Translate')
  return { text: result.text, from: (result.from ?? from) as LanguageCode }
}

export async function googleTranslate(text: string, from: LanguageCode, to: LanguageCode): Promise<GoogleResult> {
  let firstError: unknown
  for (const endpoint of endpoints) {
    try {
      return await request(endpoint, text, from, to)
    }
    catch (e) {
      console.error(endpoint.url, e)
      firstError ??= e
    }
  }
  throw firstError
}
