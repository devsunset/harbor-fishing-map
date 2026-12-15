import national from './official.json'
import {categories} from './categories'
export type Location = {
  id: string; name: string; category: string; latitude: number; longitude: number
  region: string; district: string; address: string; source: {name: string; url: string}
  locationCheckedAt: string; referenceDate?: string | null
}
const additional = import.meta.glob<Location[]>('./{regional,supplement,port-source-*}.json', {
  eager: true, import: 'default',
})
const validTypes = new Set<string>(categories.map(c => c.name))
const normalize = (v: string) => v.normalize('NFC').replace(/\s+/g, '')
const rows: Location[] = [...national, ...Object.values(additional).flat()]
export const omitted: {row: Location; reason: string}[] = []
const kept: Location[] = []
const nationalIds = new Set(national.map(h => h.id))
const conflicts = new Set<Location>()
const byId = new Map<string, Location>()
const byArea = new Map<string, Location[]>()
for (const row of rows) {
  if (!validTypes.has(row.category) || !row.id || !row.name || !row.region || !row.district ||
      !row.locationCheckedAt || !/^https?:\/\//.test(row.source?.url || '') || !row.source?.name ||
      !Number.isFinite(row.latitude) || row.latitude < 32 || row.latitude > 39 ||
      !Number.isFinite(row.longitude) || row.longitude < 124 || row.longitude > 133) {
    omitted.push({row, reason: '좌표·지정 종류·출처 필수 항목 부족'})
    continue
  }
  const key = [normalize(row.region), normalize(row.district), normalize(row.name)].join('|')
  const group = byArea.get(key) || []
  const match = byId.get(row.id) || group.find(h => row.address && normalize(h.address) === normalize(row.address))
  if (match) {
    if (match.category !== row.category) {
      const reason = '자료 간 지정 종류 불일치'
      omitted.push({row, reason})
      if (!nationalIds.has(match.id) && !conflicts.has(match)) {
        omitted.push({row: match, reason})
        conflicts.add(match)
      }
    } else {
      omitted.push({row, reason: '동일 어항 중복 수록'})
    }
    continue
  }
  byId.set(row.id, row)
  byArea.set(key, [...group, row])
  kept.push(row)
}
export const locations = kept.filter(h => !conflicts.has(h))
export const typeCounts = Object.fromEntries(categories.map(c => [c.name,
  locations.filter(h => h.category === c.name).length]))
