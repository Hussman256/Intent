// Throwaway stand-in for #204, #206 and the web routes. Verifies nothing.
import { createServer } from 'node:http'
let mode = 'ok', n = 0, polls = 0, submits = 0
const C = 'CADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQP5KR'
const G = 'GADQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYHA4DQOBYH'
const accounts = new Set()
const quote = (send) => ({ source: 'horizon', kind: 'strict_send', from: { kind: 'classic', code: 'XLM' }, to: { kind: 'classic', code: 'USDC', issuer: 'G' }, sendAmount: String(Math.round(send * 1e7)), destAmount: String(Math.round(send * 1.2e6)), path: [] })
const order = (status) => ({ id: 'o1', status, depositAddress: G, coin: 'usdc', amount: '20.0000000', amountNgn: '29800', rate: '1490', bankName: 'Access Bank', accountName: 'ADA NGOZI OBI', accountMask: '••••6789', createdAt: '2026-12-23T09:00:00Z' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
createServer((req, res) => {
  let raw = ''
  req.on('data', (d) => (raw += d)).on('end', async () => {
    const path = req.url.replace('/api', '').split('?')[0]
    const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)) }
    if (path === '/__mode') {
      const next = new URL(req.url, 'http://x').searchParams.get('set')
      if (next) { mode = next; submits = 0 }
      return send(200, { mode })
    }
    console.log(mode, req.method, req.url, req.headers.authorization ? 'token' : 'NO TOKEN', req.headers['x-intent-network'], req.headers['x-intent-race'] ?? '', raw.slice(0, 400))
    if (mode === 'offline') return req.socket.destroy()
    if (mode === 'down') return send(503, {})
    const body = raw ? JSON.parse(raw) : {}
    if (path === '/auth/passkey/challenge') return send(200, { challenge: 'Y2hhbGxlbmdl' })
    if (path === '/accounts') { accounts.add(body.credential.id); return send(200, {}) }
    if (path === '/auth/passkey/verify') return send(200, { accessToken: `a${++n}`, refreshToken: `r${n}` })
    if (!req.headers.authorization) return send(401, {})
    if (path === '/accounts/me') return send(200, { accounts: [{ chain: 'stellar', address: C }], balanceUsd: '248.5', recoveryDevices: 1 })
    if (path === '/accounts/build') return send(200, { envelope: 'e', payload: 'cGF5bG9hZA' })
    // The first answer is lost on purpose, to show what the app says then.
    if (path === '/accounts/submit') return mode === 'lost' && submits++ === 0 ? req.socket.destroy() : send(200, { ok: true, hash: 'h' })
    if (path === '/prices/market') return send(200, { prices: { XLM: {}, USDC: {}, AQUA: {}, EURC: {}, yXLM: {} } })
    if (path === '/send/resolve') return body.recipient === 'nobody.xlm' ? send(404, { error: 'nobody.xlm is not registered', code: 'not_found' }) : send(200, { input: body.recipient, kind: 'soroban-domain', address: G, resolvedOn: 'stellar-mainnet' })
    if (path === '/swap/quote') return send(200, { best: quote(Number(body.amount)), quotes: [] })
    if (path === '/naira/banks') return send(200, { banks: ['Access Bank', 'Citibank', 'Ecobank Nigeria', 'Fidelity Bank', 'First Bank of Nigeria', 'GTBank', 'Kuda Bank', 'Moniepoint', 'OPay', 'UBA', 'Zenith Bank'].map((name, i) => ({ code: String(i), name })) })
    if (path === '/naira/rate') return mode === 'testnet' ? send(403, { error: 'mainnet_only', message: 'Naira payouts pay real money and run on Stellar mainnet only.' }) : send(200, { ngnPerUsd: 1488.5 })
    if (path === '/naira/verify') return send(200, { accountName: 'ADA NGOZI OBI' })
    if (path === '/naira/orders' && req.method === 'POST') { polls = 0; return send(200, { order: order('waiting') }) }
    if (path === '/naira/orders') return send(200, { orders: [order('paid')] })
    if (path.startsWith('/naira/orders/')) return send(200, { order: order(++polls < 3 ? 'processing' : 'paid') })
    if (path === '/agents/history') return send(200, { hasMore: false, entries: [{ raceId: 'r1', chain: 'stellar', startedAt: '2026-12-22T09:00:00Z', tokenIn: 'XLM', tokenOut: 'USDC', sizeUsd: 6, winner: 'a', winningModel: 'm', reasoning: '', executedHash: 'h' }] })
    if (path === '/intent/orchestrate') {
      const text = body.turns.at(-1).content
      if (/balance/i.test(text)) return send(200, { outcome: 'balance' })
      if (/swap/i.test(text)) return send(200, { outcome: 'act', action: 'swap', tokenIn: 'XLM', tokenOut: 'USDC', amountUsd: 50, amountStated: true, amountIsUsd: false, amountOf: 'sent', followOn: null, style: 'market', instruction: text, context: [], liveAssets: [] })
      return send(200, { outcome: 'help', reply: 'I can swap, send and off-ramp for you.' })
    }
    if (path === '/agents/compete') {
      res.writeHead(200, { 'content-type': 'text/event-stream' })
      const frame = (f) => res.write(`data: ${JSON.stringify({ competitionId: 'race-1', ...f })}\n\n`)
      const names = [['deepseek', 'Kestrel'], ['qwen', 'Orchid'], ['gemma', 'Basalt']]
      frame({ type: 'competition:started', windowSeconds: 30, agents: names.map(([key, name]) => ({ key, name, model: key, gradient: '' })) })
      const plan = (agent, reasoning, price, off, executionMode) => frame({ type: 'competition:proposal', proposal: { agent, reasoning, projectedAvgPriceUsd: price, projectedSlippagePct: off, executionMode, venues: [], sliceCount: 1 }, route: quote(50) })
      await wait(6000); plan('deepseek', 'The Stellar DEX has enough depth for 50 XLM, so filling now keeps the price tight.', 0.12, -0.3, 'fill')
      await wait(1500); plan('qwen', 'I would wait for a slightly better price before selling.', 0.121, -1.1, 'rest')
      await wait(1000); frame({ type: 'competition:failed', agent: 'gemma', error: 'timeout' })
      frame({ type: 'competition:winner', winner: 'deepseek', scores: {}, unanimous: false })
      return res.end()
    }
    return send(200, {})
  })
}).listen(4010, '0.0.0.0')
