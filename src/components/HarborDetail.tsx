import {useCallback, useEffect, useRef, useState} from 'react'
import {kindLabels,phase,type Harbor} from '../data/harbors'
import Icon from './Icon'
import {formatDistance,haversineMeters,windDirectionName,type UserLocation} from '../lib/geo'
import {fetchCurrentWeather,formatObservedTime,weatherInfo,type CurrentWeather} from '../lib/weather'
import './Detail.css'

type Props = {
  harbor: Harbor
  onClose: () => void
  onMap: () => void
  favorite: boolean
  onToggleFavorite: () => void
  userLoc: UserLocation | null
}
type WeatherState = {loading: boolean; data: CurrentWeather | null; error: boolean}

function copyTextFallback(text: string): boolean {
  const area = document.createElement('textarea')
  area.value = text
  area.setAttribute('readonly', '')
  area.style.position = 'fixed'
  area.style.top = '0'
  area.style.left = '-9999px'
  area.style.opacity = '0'
  document.body.appendChild(area)
  area.select()
  let ok = false
  try { ok = document.execCommand('copy') } catch { ok = false }
  document.body.removeChild(area)
  return ok
}

export default function HarborDetail({harbor, onClose, onMap, favorite, onToggleFavorite, userLoc}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const active = dialog.current
    if (active && !active.open) active.showModal()
    return () => { if (active?.open) active.close() }
  }, [])

  const [feedback, setFeedback] = useState('')
  const feedbackTimer = useRef<number | undefined>(undefined)
  const flash = useCallback((text: string) => {
    setFeedback(text)
    window.clearTimeout(feedbackTimer.current)
    feedbackTimer.current = window.setTimeout(() => setFeedback(''), 2400)
  }, [])
  useEffect(() => () => window.clearTimeout(feedbackTimer.current), [])

  const [weather, setWeather] = useState<WeatherState>({loading: true, data: null, error: false})
  const [weatherAttempt, setWeatherAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setWeather({loading: true, data: null, error: false})
    fetchCurrentWeather(harbor.latitude, harbor.longitude, {signal: controller.signal, force: weatherAttempt > 0})
      .then(data => { if (!controller.signal.aborted) setWeather({loading: false, data, error: false}) })
      .catch(error => {
        if (controller.signal.aborted || (error && error.name === 'AbortError')) return
        setWeather({loading: false, data: null, error: true})
      })
    return () => controller.abort()
  }, [harbor.id, harbor.latitude, harbor.longitude, weatherAttempt])

  const copyCoordinates = async () => {
    const text = `${harbor.latitude}, ${harbor.longitude}`
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text)
      else if (!copyTextFallback(text)) throw new Error('copy fallback failed')
      flash(`좌표를 복사했습니다. (${text})`)
    } catch {
      if (copyTextFallback(text)) flash(`좌표를 복사했습니다. (${text})`)
      else flash('좌표를 복사하지 못했습니다. 직접 길게 눌러 복사해 주세요.')
    }
  }

  const toggleFavorite = () => {
    onToggleFavorite()
    flash(favorite ? '즐겨찾기에서 해제했습니다.' : '즐겨찾기에 저장했습니다.')
  }

  const distance = userLoc
    ? haversineMeters(userLoc.latitude, userLoc.longitude, harbor.latitude, harbor.longitude)
    : Number.NaN
  const kakaoUrl = `https://map.kakao.com/link/to/${encodeURIComponent(harbor.name)},${harbor.latitude},${harbor.longitude}`
  const naverQuery = `${harbor.name} ${harbor.address}`.trim()
  const naverUrl = `https://map.naver.com/v5/search/${encodeURIComponent(naverQuery)}?c=${harbor.longitude},${harbor.latitude},15,0,0,0,dh`

  return <dialog ref={dialog} className="harbor-detail native-detail" onCancel={onClose}
    aria-labelledby="harbor-detail-title" onClick={e => { if (e.target === dialog.current) onClose() }}>
    <header className="harbor-detail-top">
      <div className="harbor-detail-title-wrap"><span className="harbor-detail-eyebrow">HARBOR INFORMATION</span>
        <h2 id="harbor-detail-title">{harbor.name} 상세정보</h2></div>
      <div className="harbor-detail-actions">
        <button type="button" className={'harbor-detail-fav' + (favorite ? ' active' : '')} onClick={toggleFavorite}
          aria-pressed={favorite} aria-label={`${harbor.name} 즐겨찾기 ${favorite ? '해제' : '추가'}`}>
          <Icon name="bookmark" size={16}/><span>{favorite ? '저장됨' : '즐겨찾기'}</span></button>
        <button type="button" className="harbor-detail-close" onClick={onClose} aria-label="상세정보 닫기">
          <Icon name="close"/></button>
      </div>
    </header>
    <div className="harbor-detail-body">
      <div className="harbor-detail-tags"><span>{harbor.category}</span><span>{harbor.region} · {harbor.district}</span></div>
      <div className="harbor-detail-heading"><h3>{harbor.name}</h3>
        <p className="harbor-detail-location"><Icon name="pin" size={16}/>{harbor.address}</p>
        {Number.isFinite(distance) && <p className="harbor-detail-distance"><Icon name="locate" size={15}/>
          내 위치에서 약 <strong>{formatDistance(distance)}</strong></p>}</div>

      <section className="harbor-detail-section">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">DIRECTIONS</span>
          <h4>길찾기 · 위치</h4></div><Icon name="navigation" size={20}/></div>
        <div className="detail-action-grid">
          <a className="detail-action" href={kakaoUrl} target="_blank" rel="noopener noreferrer"
            aria-label={`${harbor.name} 카카오맵 길찾기 (새 창)`}><Icon name="navigation" size={16}/>카카오맵 길찾기<Icon name="external" size={12}/></a>
          <a className="detail-action" href={naverUrl} target="_blank" rel="noopener noreferrer"
            aria-label={`${harbor.name} 네이버지도에서 보기 (새 창)`}><Icon name="map" size={16}/>네이버지도 길찾기<Icon name="external" size={12}/></a>
          <button type="button" className="detail-action" onClick={copyCoordinates}><Icon name="copy" size={16}/>좌표 복사</button>
        </div>
        <p className="harbor-detail-caption">좌표는 {harbor.latitude}, {harbor.longitude}입니다. 카카오맵·네이버지도 버튼은 새 창에서 길찾기를 엽니다.</p>
      </section>

      <section className="harbor-detail-section">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">LIVE WEATHER</span>
          <h4>지금 바다 날씨</h4></div><Icon name="waves" size={21}/></div>
        <div className="weather-panel" aria-live="polite" aria-busy={weather.loading}>
          {weather.loading && <p className="weather-status">날씨 정보를 불러오는 중…</p>}
          {weather.error && <p className="weather-status weather-error">날씨 정보를 불러오지 못했습니다.
            <button type="button" onClick={() => setWeatherAttempt(v => v + 1)}><Icon name="reset" size={13}/>다시 시도</button></p>}
          {weather.data && (() => {
            const [label, emoji] = weatherInfo(weather.data.weatherCode)
            return <>
              <div className="weather-main">
                <span className="weather-emoji" aria-hidden="true">{emoji}</span>
                <strong className="weather-temp">{weather.data.temperature.toFixed(1)}°</strong>
                <span className="weather-label">{label}</span>
              </div>
              <dl className="weather-facts">
                <div><dt>풍속</dt><dd>{weather.data.windSpeed.toFixed(1)} m/s</dd></div>
                <div><dt>풍향</dt><dd>{windDirectionName(weather.data.windDirection)}풍 ({Math.round(weather.data.windDirection)}°)</dd></div>
                <div><dt>관측 시각</dt><dd>{formatObservedTime(weather.data.time)}</dd></div>
              </dl>
            </>
          })()}
        </div>
        <p className="harbor-detail-caption">실시간 날씨는 <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a> 데이터로
          어항 좌표 기준 현재 값을 표시합니다. 참고용이므로 출조 전 기상특보를 함께 확인하세요.</p>
      </section>

      <section className="harbor-detail-section">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">TIDE &amp; SEA</span>
          <h4>물때 · 조석 정보</h4></div><Icon name="waves" size={21}/></div>
        <div className="harbor-detail-links harbor-detail-tide-links">
          <a href="https://www.badatime.com/" target="_blank" rel="noopener noreferrer">바다타임 물때 확인 <Icon name="external" size={13}/></a>
          <a href="https://www.khoa.go.kr/oceangrid/grid/realtime/observed.do" target="_blank" rel="noopener noreferrer">국립해양조사원 해양관측 <Icon name="external" size={13}/></a>
        </div>
        <p className="harbor-detail-caption">물때는 어항 인근 조석 예보 지점과 날짜에 따라 달라집니다. 새 창에서 가까운 관측소를 선택해 확인하세요.</p>
      </section>

      <section className="harbor-detail-section">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">ZONE NOTICES</span>
          <h4>구역별 낚시·출입 공고</h4></div><Icon name="shield" size={21}/></div>
        {harbor.notices.map(n => <article className="zone-record" key={n.zoneName + n.sourceUrl + n.kind}>
          <small>{phase(n)} · {kindLabels[n.kind]}</small><h4>{n.zoneName}</h4><p>{n.summary}</p>
          <dl><dt>적용 기간</dt><dd>{n.periodText}</dd><dt>근거</dt><dd>{n.legalBasis}</dd>
            <dt>원문 확인</dt><dd>{n.checkedAt}</dd></dl>
          <a href={n.sourceUrl} target="_blank" rel="noopener noreferrer">{n.sourceName} · 원문 보기 ↗</a>
        </article>)}
        {!harbor.active.some(n => n.kind !== 'access') && <div className="harbor-detail-notice">
          <Icon name="info"/><p><strong>현재 적용되는 낚시통제구역 공고가 수록되지 않았습니다</strong><br/>
          위치 자료만으로 낚시 가능 여부를 판단하지 않습니다. 출입통제는 낚시 제한과 별도로 표시합니다.</p></div>}
        <p className="harbor-detail-caption">공고는 명시된 구간에만 적용됩니다. 확인된 좌표 경계가 없어 지도에 구역을 그리지 않았습니다.</p>
      </section>

      <section className="harbor-detail-section harbor-detail-source">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">LOCATION SOURCE</span>
          <h4>어항 위치 자료</h4></div></div>
        <dl><div><dt>지정 종류</dt><dd>{harbor.category}</dd></div>
          <div><dt>좌표 (위도, 경도)</dt><dd>{harbor.latitude}, {harbor.longitude}</dd></div>
          <div><dt>공식 목록</dt><dd><a href={harbor.source.url} target="_blank" rel="noopener noreferrer">{harbor.source.name} ↗</a></dd></div>
          <div><dt>자료 기준일</dt><dd>{harbor.referenceDate || '원문에 별도 표기 없음'}</dd></div>
          <div><dt>목록 확인일</dt><dd>{harbor.locationCheckedAt}</dd></div></dl>
      </section>
    </div>
    <div className="harbor-detail-footer">
      <button type="button" className={'harbor-detail-footer-fav' + (favorite ? ' active' : '')} onClick={toggleFavorite} aria-pressed={favorite}>
        <Icon name="bookmark" size={17}/>{favorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}</button>
      <button type="button" className="harbor-detail-footer-map" onClick={onMap}><Icon name="map" size={18}/> 지도에서 보기</button>
    </div>
    {feedback && <div className="harbor-detail-feedback" role="status" aria-live="polite">{feedback}</div>}
  </dialog>
}
