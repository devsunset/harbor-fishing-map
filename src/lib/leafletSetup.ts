import * as L from 'leaflet'

// leaflet.markercluster는 UMD 플러그인이라 전역 L을 기대한다.
// 이 모듈을 플러그인 import보다 먼저 불러와 전역 L을 보장한다.
if (typeof window !== 'undefined') {
  const w = window as unknown as { L?: typeof L }
  if (!w.L) w.L = L
}

export default L
