export type CurrentWeather = {
  time: string
  temperature: number
  windSpeed: number
  windDirection: number
  weatherCode: number
}

const CACHE_TTL_MS = 10 * 60 * 1000
const REQUEST_TIMEOUT_MS = 9000
const cache = new Map<string, { at: number; data: CurrentWeather }>()

/**
 * Open-Meteo 무료 현재 날씨(API 키 불필요).
 * 같은 좌표(소수 3자리) 결과는 10분간 재사용한다.
 */
export async function fetchCurrentWeather(
  latitude: number,
  longitude: number,
  options: { signal?: AbortSignal; force?: boolean } = {},
): Promise<CurrentWeather> {
  const key = `${latitude.toFixed(3)},${longitude.toFixed(3)}`
  const cached = cache.get(key)
  if (!options.force && cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data

  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,wind_speed_10m,wind_direction_10m,weather_code',
    wind_speed_unit: 'ms',
    timezone: 'Asia/Seoul',
  })

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const forwardAbort = () => controller.abort()
  options.signal?.addEventListener('abort', forwardAbort, { once: true })

  let response: Response
  try {
    response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      signal: controller.signal,
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new Error('weather request failed or timed out')
  } finally {
    clearTimeout(timer)
    options.signal?.removeEventListener('abort', forwardAbort)
  }
  if (!response.ok) throw new Error(`weather http ${response.status}`)

  const json = (await response.json()) as { current?: Record<string, unknown> }
  const current = json?.current
  const data: CurrentWeather = {
    time: typeof current?.time === 'string' ? current.time : '',
    temperature: Number(current?.temperature_2m),
    windSpeed: Number(current?.wind_speed_10m),
    windDirection: Number(current?.wind_direction_10m),
    weatherCode: Number(current?.weather_code),
  }
  if (!Number.isFinite(data.temperature) || !Number.isFinite(data.windSpeed)) {
    throw new Error('weather response missing values')
  }
  cache.set(key, { at: Date.now(), data })
  return data
}

const WMO: Record<number, [label: string, emoji: string]> = {
  0: ['맑음', '☀️'],
  1: ['대체로 맑음', '🌤️'],
  2: ['구름 조금', '⛅'],
  3: ['흐림', '☁️'],
  45: ['안개', '🌫️'],
  48: ['서리 안개', '🌫️'],
  51: ['약한 이슬비', '🌦️'],
  53: ['이슬비', '🌦️'],
  55: ['강한 이슬비', '🌦️'],
  56: ['어는 이슬비', '🌧️'],
  57: ['어는 이슬비', '🌧️'],
  61: ['약한 비', '🌦️'],
  63: ['비', '🌧️'],
  65: ['강한 비', '🌧️'],
  66: ['어는 비', '🌧️'],
  67: ['어는 비', '🌧️'],
  71: ['약한 눈', '🌨️'],
  73: ['눈', '🌨️'],
  75: ['강한 눈', '🌨️'],
  77: ['눈 알갱이', '🌨️'],
  80: ['약한 소나기', '🌦️'],
  81: ['소나기', '🌧️'],
  82: ['강한 소나기', '⛈️'],
  85: ['소낙눈', '🌨️'],
  86: ['강한 소낙눈', '🌨️'],
  95: ['뇌우', '⛈️'],
  96: ['우박 동반 뇌우', '⛈️'],
  99: ['강한 우박 동반 뇌우', '⛈️'],
}

/** WMO 날씨 코드 → [한글 상태, 이모지] */
export function weatherInfo(code: number): [label: string, emoji: string] {
  return WMO[code] ?? ['날씨 확인 중', '🌥️']
}

/** Open-Meteo 관측 시각("2026-12-21T16:45")을 "12.21 16:45"로 표시 */
export function formatObservedTime(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso || '')
  if (!match) return ''
  return `${Number(match[2])}.${Number(match[3])} ${match[4]}:${match[5]}`
}
