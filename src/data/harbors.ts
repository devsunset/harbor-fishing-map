import {locations} from './locations'
import notices from './notices.json'
export type Kind = 'allowed' | 'conditional' | 'restricted' | 'access'
export type Notice = {
  harborName: string; harborId?: string; zoneName: string; kind: Kind; summary: string
  sourceName: string; sourceUrl: string; checkedAt: string; effectiveDate: string | null
  expirationDate: string | null; periodText: string; legalBasis: string; pending?: boolean
}
export type Harbor = {
  id: string; name: string; region: string; district: string; address: string; category: string
  locationCheckedAt: string; referenceDate?: string | null; latitude: number; longitude: number; source: {name: string; url: string}
  notices: Notice[]; active: Notice[]; status: Kind | 'unknown'
}
export const kindLabels = {
  allowed: '낚시 허용구역', conditional: '조건부 허용', restricted: '낚시 제한구역', access: '출입통제구역', unknown: '낚시 근거 미등록'
}
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date())
export function phase(n: Notice) {
  if (n.expirationDate && n.expirationDate < today) return '기간 종료'
  if (n.effectiveDate && n.effectiveDate > today) return '시행 예정'
  if (n.pending || !n.effectiveDate) return '효력 확인 필요'
  return '적용 중'
}
const registry = notices as Notice[]
export const harbors: Harbor[] = locations.map<Harbor>(h => {
  const records = registry.filter(n => n.harborId === h.id || (!n.harborId && n.harborName === h.name && locations.filter(l => l.name === h.name).length === 1))
  const active = records.filter(n => phase(n) === '적용 중')
  const status = (['restricted','conditional','allowed','access'] as const).find(k => active.some(n => n.kind === k)) || 'unknown'
  return {...h, notices: records, active, status}
}).sort((a,b) => b.active.length - a.active.length || b.notices.length - a.notices.length)
export const registryDate = harbors[0]?.locationCheckedAt || '—'
export const covered = harbors.filter(h => h.active.length > 0).length
export const fishingCovered = harbors.filter(h => h.active.some(n => n.kind !== 'access')).length
export const hasStatus = (h: Harbor, status: string) => !status || (status === 'unknown'
  ? !h.active.some(n => n.kind !== 'access') : h.active.some(n => n.kind === status))
