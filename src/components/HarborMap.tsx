import {useEffect, useMemo, useRef, useState} from 'react'
import L from '../lib/leafletSetup'
import 'leaflet.markercluster'
import {MapContainer, ScaleControl, TileLayer, useMap, ZoomControl} from 'react-leaflet'
import {categories} from '../data/categories'
import {kindLabels, type Harbor} from '../data/harbors'
import type {UserLocation} from '../lib/geo'
import Icon from './Icon'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import './Map.css'

type Props = {viewRequest: number; harbors: Harbor[]; selected: Harbor | null; onSelect: (h: Harbor) => void; userLoc: UserLocation | null}
const point = (h: Harbor): L.LatLngTuple => [h.latitude, h.longitude]
const located = (h: Harbor) => Number.isFinite(h.latitude) && Number.isFinite(h.longitude)
  && h.latitude >= 32 && h.latitude <= 39 && h.longitude >= 124 && h.longitude <= 133
const icons = Object.fromEntries(categories.map(c => [c.name, L.divIcon({
  className: `coast-pin port-${c.style}`, iconSize: [26, 26], iconAnchor: [13, 13],
  html: `<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round"><circle cx="10" cy="4" r="2"/><path d="M10 6v11 M7 9h6 M3 12q1 4 7 5 6-1 7-5"/></svg>`
})]))

const userLocationIcon = L.divIcon({
  className: 'user-loc-marker',
  html: '<span class="user-loc-dot" aria-hidden="true"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

/** 어항 수에 따라 클러스터 원 크기를 키우고, 숫자를 표시한다. */
function clusterIcon(cluster: L.MarkerCluster) {
  const count = cluster.getChildCount()
  const size = count < 10 ? 34 : count < 100 ? 42 : count < 500 ? 48 : 56
  const tier = count < 10 ? 'sm' : count < 100 ? 'md' : count < 500 ? 'lg' : 'xl'
  const label = count.toLocaleString('ko-KR')
  return L.divIcon({
    className: 'coast-cluster',
    html: `<span class="coast-cluster-inner ${tier}" role="img" aria-label="어항 ${label}곳 묶음"><span>${label}</span></span>`,
    iconSize: L.point(size, size),
    iconAnchor: L.point(size / 2, size / 2),
  })
}

/** 필터 결과나 '전체 위치 보기'에 맞춰 지도 영역을 맞춘다. */
function Viewport({harbors, fitRequest}: {harbors: Harbor[]; fitRequest: number}) {
  const map = useMap()
  useEffect(() => {
    function frame() {
      const el = map.getContainer()
      if (!el.clientHeight || !el.clientWidth) return
      map.invalidateSize({pan: false})
      if (harbors.length) map.fitBounds(L.latLngBounds(harbors.map(point)), {
        padding: [30, 35], maxZoom: 13, animate: false
      })
    }
    frame()
    const resize = new ResizeObserver(frame)
    resize.observe(map.getContainer())
    return () => resize.disconnect()
  }, [map, harbors, fitRequest])
  return null
}

type ClusterProps = {
  pins: Harbor[]; colocated: Map<string, Harbor[]>; selected: Harbor | null; onSelect: (h: Harbor) => void
}
type ClusterGroupLayer = L.MarkerClusterGroup | L.LayerGroup

/**
 * leaflet.markercluster(UMD)가 전역 L 또는 모듈 L에 붙인 클러스터 팩토리를
 * 어떤 번들러/호스팅 환경에서도 안전하게 찾아 생성한다.
 * 팩토리·생성자가 모두 없으면 일반 LayerGroup으로 폴백해 크래시 없이 핀을 표시한다.
 */
function createClusterGroup(options: L.MarkerClusterGroupOptions): ClusterGroupLayer {
  const localL = L as unknown as Record<string, unknown>
  const globalL = typeof window !== 'undefined'
    ? (window as unknown as { L?: Record<string, unknown> }).L
    : undefined
  const pick = (key: string): unknown =>
    typeof localL[key] === 'function' ? localL[key]
      : typeof globalL?.[key] === 'function' ? globalL[key]
      : undefined

  const factory = pick('markerClusterGroup') as
    | ((this: unknown, o: L.MarkerClusterGroupOptions) => ClusterGroupLayer)
    | undefined
  if (factory) {
    try {
      return factory.call(localL.markerClusterGroup === factory ? L : globalL, options)
    } catch { /* 아래 생성자/레이어 그룹 폴백 시도 */ }
  }

  const Ctor = pick('MarkerClusterGroup') as
    | (new (o: L.MarkerClusterGroupOptions) => ClusterGroupLayer)
    | undefined
  if (Ctor) {
    try { return new Ctor(options) } catch { /* 아래 레이어 그룹 폴백 */ }
  }

  return L.layerGroup()
}

function isClusterGroup(group: ClusterGroupLayer): group is L.MarkerClusterGroup {
  return typeof (group as Partial<L.MarkerClusterGroup>).zoomToShowLayer === 'function'
}

/** 1,026개 핀을 zoom 단계에 따라 숫자 클러스터로 묶어 렌더링한다. */
function ClusterLayer({pins, colocated, selected, onSelect}: ClusterProps) {
  const map = useMap()
  const groupRef = useRef<ClusterGroupLayer | null>(null)
  const markersRef = useRef<Map<string, L.Marker>>(new Map())
  const onSelectRef = useRef(onSelect)
  const selectedRef = useRef(selected)
  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])
  useEffect(() => { selectedRef.current = selected }, [selected])

  useEffect(() => {
    const group = createClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: (zoom: number) => (zoom >= 11 ? 44 : 62),
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      disableClusteringAtZoom: 16,
      animate: true,
      animateAddingMarkers: false,
      chunkedLoading: false,
      removeOutsideVisibleBounds: true,
      iconCreateFunction: clusterIcon,
    })
    groupRef.current = group
    map.addLayer(group)
    return () => { map.removeLayer(group); groupRef.current = null; markersRef.current.clear() }
  }, [map])

  useEffect(() => {
    const group = groupRef.current
    if (!group) return
    group.clearLayers()
    const markers = new Map<string, L.Marker>()
    const layers: L.Layer[] = []
    for (const h of pins) {
      const key = point(h).join(',')
      const same = colocated.get(key) ?? [h]
      const marker = L.marker(point(h), {
        icon: icons[h.category],
        title: `${h.name} · ${h.category} · ${kindLabels[h.status]}`,
        alt: `${h.name} · ${kindLabels[h.status]} 상세정보`,
        keyboard: true,
        riseOnHover: true,
      })
      if (same.length > 1) {
        const popup = document.createElement('div')
        popup.className = 'shared-location-popup'
        const heading = document.createElement('strong')
        heading.textContent = '같은 공개 좌표에 있는 어항'
        popup.appendChild(heading)
        for (const a of same) {
          const button = document.createElement('button')
          button.type = 'button'
          button.className = 'shared-location'
          button.textContent = `${a.name} · ${a.category} ›`
          button.addEventListener('click', () => { map.closePopup(); onSelectRef.current(a) })
          popup.appendChild(button)
        }
        marker.bindPopup(popup, {closeButton: true, autoPan: true})
        marker.on('click', () => { marker.openPopup() })
      } else {
        marker.on('click', () => onSelectRef.current(h))
      }
      markers.set(h.id, marker)
      layers.push(marker)
    }
    if (isClusterGroup(group)) group.addLayers(layers)
    else for (const layer of layers) group.addLayer(layer)
    const currentSelected = selectedRef.current
    if (currentSelected) markers.get(currentSelected.id)?.setZIndexOffset(500)
    markersRef.current = markers
  }, [pins, colocated, map])

  useEffect(() => {
    if (!selected) return
    const marker = markersRef.current.get(selected.id)
    const group = groupRef.current
    if (!marker || !group) return
    const targetZoom = Math.max(map.getZoom(), 13)
    marker.setZIndexOffset(500)
    if (map.getZoom() !== targetZoom || !map.getBounds().contains(marker.getLatLng())) {
      map.setView(marker.getLatLng(), targetZoom, {animate: false})
    }
    if (isClusterGroup(group)) group.zoomToShowLayer(marker, () => {})
  }, [selected, map])

  return null
}

/** 내 현재 위치(파란 점)와 위치 정확도 원을 표시한다. */
function UserLocationLayer({userLoc}: {userLoc: UserLocation | null}) {
  const map = useMap()
  useEffect(() => {
    if (!userLoc) return
    const layer = L.layerGroup().addTo(map)
    if (userLoc.accuracy && Number.isFinite(userLoc.accuracy) && userLoc.accuracy > 0 && userLoc.accuracy < 3000) {
      L.circle([userLoc.latitude, userLoc.longitude], {
        radius: userLoc.accuracy, interactive: false, className: 'user-loc-accuracy',
        color: '#1b79d0', weight: 1, fillColor: '#2b8fe6', fillOpacity: 0.12,
      }).addTo(layer)
    }
    L.marker([userLoc.latitude, userLoc.longitude], {
      icon: userLocationIcon, interactive: false, keyboard: false, zIndexOffset: 800,
    }).addTo(layer)
    return () => { map.removeLayer(layer) }
  }, [map, userLoc])
  return null
}

export default function HarborMap({harbors, selected, onSelect, viewRequest, userLoc}: Props) {
  const pins = useMemo(() => harbors.filter(located), [harbors])
  const colocated = useMemo(() => {
    const byPoint = new Map<string, Harbor[]>()
    for (const h of pins) {
      const key = point(h).join(',')
      if (!byPoint.has(key)) byPoint.set(key, [])
      byPoint.get(key)!.push(h)
    }
    return byPoint
  }, [pins])
  const [overview, setOverview] = useState(0)
  const [tileError, setTileError] = useState(false)
  const [tileAttempt, setTileAttempt] = useState(0)
  const [legend, setLegend] = useState(() => typeof window === 'undefined' || window.innerWidth > 760)
  const [ignoredSelection, setIgnoredSelection] = useState<Harbor | null>(null)
  useEffect(() => setIgnoredSelection(null), [selected, viewRequest])
  return <div className="coast-map" role="region" aria-label="어항 위치 지도">
    <MapContainer className="coast-canvas" center={[36, 128]} zoom={7} zoomSnap={0.25} zoomControl={false} minZoom={5} maxZoom={18}>
      <TileLayer key={tileAttempt} url="https://tiles.osm.kr/hot/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        eventHandlers={{tileerror: () => setTileError(true)}} />
      <Viewport harbors={pins} fitRequest={overview + viewRequest} />
      <ClusterLayer pins={pins} colocated={colocated} selected={ignoredSelection === selected ? null : selected} onSelect={onSelect} />
      <UserLocationLayer userLoc={userLoc} />
      <ZoomControl position="topright" zoomInTitle="확대" zoomOutTitle="축소" />
      <ScaleControl imperial={false} position="bottomright" />
    </MapContainer>
    <button type="button" className="coast-control coast-overview" onClick={() => {
      setIgnoredSelection(selected); setOverview(v => v + 1)
    }}><Icon name="compass" size={15}/>전체 위치 보기</button>
    <div className="coast-key"><button type="button" className="coast-control" aria-expanded={legend}
      onClick={() => setLegend(v => !v)}><Icon name="map" size={15}/>지도 범례<Icon name="down" size={12}/></button>
      {legend && <div className="coast-statuses"><b>어항 종류 · 표시 개소</b>{categories.map(c =>
        <span key={c.name}><i className={`port-${c.style}`}/>{c.name}<strong>{pins.filter(h=>h.category===c.name).length}</strong></span>)}
        {userLoc && <span><i className="user-loc-legend"/>내 위치</span>}</div>}
    </div>
    {!pins.length && <div className="coast-notice" role="status">표시할 어항 위치가 없습니다.</div>}
    {tileError && <div className="coast-error" role="status">배경지도를 일부 불러오지 못했습니다.
      <button type="button" onClick={() => {setTileError(false); setTileAttempt(v => v + 1)}}>다시 시도</button></div>}
  </div>
}
