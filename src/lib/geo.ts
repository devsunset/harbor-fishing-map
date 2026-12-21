export type UserLocation = {
  latitude: number
  longitude: number
  accuracy?: number | null
}

const EARTH_RADIUS_M = 6371008.8
const toRad = (deg: number) => (deg * Math.PI) / 180

/** 두 위경도 지점 사이의 대권 거리(미터). Haversine 공식. */
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return Number.NaN
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** 거리 표시: 1km 미만은 m(10m 단위), 10km 미만은 소수 1자리 km, 그 이상은 정수 km */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return ''
  if (meters < 1000) return `${Math.max(10, Math.round(meters / 10) * 10).toLocaleString('ko-KR')}m`
  if (meters < 10000) return `${(meters / 1000).toFixed(1)}km`
  return `${Math.round(meters / 1000).toLocaleString('ko-KR')}km`
}

const COMPASS_16 = [
  '북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동',
  '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서',
]

/** 풍향 각도(도)를 16방위 한글 이름으로 변환 */
export function windDirectionName(deg: number): string {
  if (!Number.isFinite(deg)) return ''
  const index = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16
  return COMPASS_16[index]
}
