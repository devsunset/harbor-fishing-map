import L from 'leaflet'

// leaflet.markercluster는 UMD 플러그인이라 로드될 때 전역 `L`(window.L)에
// MarkerClusterGroup·markerClusterGroup을 붙인다.
// `import * as L`의 ESM Module Namespace는 동결된 읽기 전용 객체라서
// 프로덕션 번들에서 플러그인이 프로퍼티를 추가하지 못한다
// (TypeError: L.markerClusterGroup is not a function).
// 기본 export(default export)는 실제 가변 Leaflet 객체이므로 이를 전역에 항상 보장한다.
if (typeof window !== 'undefined') {
  const w = window as unknown as { L?: typeof L }
  w.L = L
}

export default L
