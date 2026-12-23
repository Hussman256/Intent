import { Platform } from 'react-native'
import { Problem, type ProblemKind } from './errors'
import type { PasskeyDevice } from './flow'
const BASE = String(process.env.EXPO_PUBLIC_API_URL)
const FAIL: Record<string, ProblemKind> = { cancel: 'cancelled', nolock: 'no-screen-lock', nopasskey: 'no-passkey' }
async function mode() { return ((await (await fetch(`${BASE}/__mode`)).json()) as { mode: string }).mode }
const reg = (id: string) => ({ id, rawId: id, response: { clientDataJSON: 'c', attestationObject: 'a' } })
export const passkeyDevice: PasskeyDevice = {
  async ensureReady() { if ((await mode()) === 'nolock') throw new Problem('no-screen-lock') },
  async createMain() { const f = FAIL[await mode()]; if (f) throw new Problem(f); return reg(`main-${Platform.OS}`) },
  async createRecovery() { const f = FAIL[await mode()]; if (f) throw new Problem(f); return reg('second') },
  async sign(_c, id) { const f = FAIL[await mode()]; if (f) throw new Problem(f); return { id: id ?? `main-${Platform.OS}`, response: { authenticatorData: 'd', clientDataJSON: 'c', signature: 's' } } },
}
