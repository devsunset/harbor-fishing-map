import {useEffect, useMemo, useState} from 'react'
import {divIcon, latLngBounds, type LatLngTuple} from 'leaflet'
import {MapContainer, Marker, Popup, ScaleControl, TileLayer, useMap, ZoomControl} from 'react-leaflet'
import {categories} from '../data/categories'
import {kindLabels, type Harbor} from '../data/harbors'
import Icon from './Icon'
import 'leaflet/dist/leaflet.css'
import './Map.css'
type Props = {viewRequest: number; harbors: Harbor[]; selected: Harbor | null; onSelect: (h: Harbor) => void}
const point = (h: Harbor): LatLngTuple => [h.latitude, h.longitude]
const located = (h: Harbor) => Number.isFinite(h.latitude) && Number.isFinite(h.longitude)
  && h.latitude >= 32 && h.latitude <= 39 && h.longitude >= 124 && h.longitude <= 133
const icons = Object.fromEntries(categories.map(c => [c.name, divIcon({
  className: `coast-pin port-${c.style}`, iconSize: [26, 26], iconAnchor: [13, 13],
  html: `<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round"><circle cx="10" cy="4" r="2"/><path d="M10 6v11 M7 9h6 M3 12q1 4 7 5 6-1 7-5"/></svg>`
})]))
function Viewport({harbors, selected, overview}: Pick<Props, 'harbors' | 'selected'> & {overview: number}) {
  const map = useMap()
  useEffect(() => {
    function frame() {
      const el = map.getContainer()
      if (!el.clientHeight || !el.clientWidth) return
      map.invalidateSize({pan: false})
      if (selected && located(selected)) map.setView(point(selected), 13, {animate: false})
      else if (harbors.length) map.fitBounds(latLngBounds(harbors.map(point)), {
        padding: [30, 35], maxZoom: 13, animate: false
      })
    }
    frame()
    const resize = new ResizeObserver(frame)
    resize.observe(map.getContainer())
    return () => resize.disconnect()
  }, [map, harbors, selected, overview])
  return null
}
export default function HarborMap({harbors, selected, onSelect, viewRequest}: Props) {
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
  const [legend, setLegend] = useState(true)
  const [ignoredSelection, setIgnoredSelection] = useState<Harbor | null>(null)
  useEffect(() => setIgnoredSelection(null), [selected, viewRequest])
  return <div className="coast-map">
    <MapContainer className="coast-canvas" center={[36, 128]} zoom={7} zoomSnap={0.25} zoomControl={false}>
      <TileLayer key={tileAttempt} url="https://tiles.osm.kr/hot/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
        eventHandlers={{tileerror: () => setTileError(true)}} />
      <Viewport harbors={pins} selected={ignoredSelection === selected ? null : selected} overview={overview + viewRequest} />
      <ZoomControl position="topright" zoomInTitle="확대" zoomOutTitle="축소" />
      <ScaleControl imperial={false} position="bottomright" />
      {pins.map(h => <Marker key={h.id} position={point(h)} icon={icons[h.category]}
        title={`${h.name} · ${h.category} · ${kindLabels[h.status]}`} alt={`${h.name} · ${kindLabels[h.status]} 상세정보`} zIndexOffset={selected === h ? 500 : 0}
        eventHandlers={{click: () => {setIgnoredSelection(null); if (colocated.get(point(h).join(','))!.length === 1) onSelect(h)}}}>
        {colocated.get(point(h).join(','))!.length > 1 && <Popup><strong>같은 공개 좌표에 있는 어항</strong>
          {colocated.get(point(h).join(','))!.map(a => <button className="shared-location" key={a.id}
            onClick={()=>onSelect(a)}>{a.name} · {a.category} ›</button>)}</Popup>}
      </Marker>)}
    </MapContainer>
    <button className="coast-control coast-overview" onClick={() => {
      setIgnoredSelection(selected); setOverview(v => v + 1)
    }}><Icon name="compass" size={15}/>전체 위치 보기</button>
    <div className="coast-key"><button className="coast-control" aria-expanded={legend}
      onClick={() => setLegend(v => !v)}><Icon name="map" size={15}/>지도 범례<Icon name="down" size={12}/></button>
      {legend && <div className="coast-statuses"><b>어항 종류 · 표시 개소</b>{categories.map(c =>
        <span key={c.name}><i className={`port-${c.style}`}/>{c.name}<strong>{pins.filter(h=>h.category===c.name).length}</strong></span>)}</div>}
    </div>
    {!pins.length && <div className="coast-notice" role="status">표시할 어항 위치가 없습니다.</div>}
    {tileError && <div className="coast-error" role="status">배경지도를 일부 불러오지 못했습니다.
      <button onClick={() => {setTileError(false); setTileAttempt(v => v + 1)}}>다시 시도</button></div>}
  </div>
}
