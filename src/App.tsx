import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {harbors,hasStatus,type Harbor} from './data/harbors'
import Masthead,{type Page} from './components/Masthead'
import SearchPanel,{type SortMode} from './components/SearchPanel'
import HarborMap from './components/HarborMap'
import HarborDetail from './components/HarborDetail'
import Dialogs from './components/Dialogs'
import Icon from './components/Icon'
import {haversineMeters,type UserLocation} from './lib/geo'
const fmt=(n:number)=>n.toLocaleString('ko-KR')
import './index.css'
import './responsive.css'

const FAVORITES_KEY='harbor-fishing-map:favorites'

function loadFavorites():string[]{
  try {
    const saved=localStorage.getItem(FAVORITES_KEY)
    const parsed=saved?JSON.parse(saved):[]
    return Array.isArray(parsed)?parsed.filter((id):id is string=>typeof id==='string'):[]
  } catch { return [] }
}

function geoErrorMessage(err:GeolocationPositionError|undefined){
  switch(err?.code){
    case 1: return '위치 권한이 거부되었습니다. 브라우저·기기 설정에서 이 사이트의 위치 접근을 허용해 주세요.'
    case 2: return '현재 위치를 확인할 수 없습니다. 위치 서비스를 켠 뒤 다시 시도해 주세요.'
    case 3: return '위치 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.'
    default: return '위치를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.'
  }
}

export default function App(){
 const [query,setQuery]=useState(''), [region,setRegion]=useState(''),[status,setStatus]=useState('')
 const [category,setCategory]=useState('')
 const [favOnly,setFavOnly]=useState(false)
 const [sortMode,setSortMode]=useState<SortMode>('default')
 const [userLoc,setUserLoc]=useState<UserLocation|null>(null)
 const [locating,setLocating]=useState(false)
 const locatingRef=useRef(false)
 const [selected,setSelected]=useState<Harbor|null>(null),[detail,setDetail]=useState(false)
 const [page,setPage]=useState<Page>(null),[favorites,setFavorites]=useState<string[]>(loadFavorites)
 const [message,setMessage]=useState(''),[mobileList,setMobileList]=useState(false)
 const [viewRequest,requestView]=useState(0)
 const toastTimer=useRef<number|undefined>(undefined)
 useEffect(()=>{if(!message)return;window.clearTimeout(toastTimer.current);toastTimer.current=window.setTimeout(()=>setMessage(''),3200);return()=>window.clearTimeout(toastTimer.current)},[message])

 const toggle=useCallback((id:string,silent=false)=>{
   setFavorites(prev=>{
     const had=prev.includes(id)
     const next=had?prev.filter(x=>id!==x):[...prev,id]
     try {
       localStorage.setItem(FAVORITES_KEY,JSON.stringify(next))
       if(!silent) setMessage(had?'즐겨찾기에서 해제했습니다.':'즐겨찾기에 저장했습니다.')
     } catch { setMessage('브라우저 저장 공간에 저장하지 못했습니다.') }
     return next
   })
 },[setMessage])

 const locate=useCallback(()=>{
   if(typeof navigator==='undefined'||!('geolocation' in navigator)||!navigator.geolocation){
     setMessage('이 브라우저에서는 위치 기능을 사용할 수 없습니다.')
     return
   }
   if(locatingRef.current) return
   locatingRef.current=true
   setLocating(true)
   navigator.geolocation.getCurrentPosition(pos=>{
     locatingRef.current=false
     setLocating(false)
     const {latitude,longitude,accuracy}=pos.coords
     if(!Number.isFinite(latitude)||!Number.isFinite(longitude)){
       setMessage('위치 좌표를 읽지 못했습니다. 잠시 후 다시 시도해 주세요.')
       return
     }
     setUserLoc({latitude,longitude,accuracy:Number.isFinite(accuracy)?accuracy:null})
     setSortMode('distance')
     setMessage('현재 위치를 확인했습니다. 가까운 어항부터 거리순으로 표시합니다.')
   },err=>{
     locatingRef.current=false
     setLocating(false)
     setMessage(geoErrorMessage(err))
   },{enableHighAccuracy:true,timeout:12000,maximumAge:60000})
 },[setMessage])

 const cycleSort=useCallback(()=>{
   if(sortMode==='default') setSortMode('name')
   else if(sortMode==='name'){
     if(userLoc) setSortMode('distance')
     else locate()
   } else setSortMode('default')
 },[sortMode,userLoc,locate])

 const items=useMemo(()=>{
   const q=query.trim().replace(/\s+/g,'')
   const filtered=harbors.filter(h=>{
     const text=[h.name,h.region,h.district,h.address,...h.notices.map(n=>n.zoneName)].join('').replace(/\s+/g,'')
     return (!category||h.category===category)&&text.includes(q)
       &&(!region||region===h.region)&&hasStatus(h,status)
       &&(!favOnly||favorites.includes(h.id))
   })
   if(sortMode==='name') return [...filtered].sort((a,b)=>a.name.localeCompare(b.name,'ko'))
   if(sortMode==='distance'&&userLoc){
     return filtered.map(h=>({h,d:haversineMeters(userLoc.latitude,userLoc.longitude,h.latitude,h.longitude)}))
       .sort((a,b)=>a.d-b.d||a.h.name.localeCompare(b.h.name,'ko')).map(x=>x.h)
   }
   return filtered
 },[query,region,status,category,favOnly,favorites,sortMode,userLoc])

 const reset=()=>{requestView(v=>v+1);setCategory('');setQuery('');setRegion('');setStatus('');setFavOnly(false);setSortMode('default');setSelected(null);setDetail(false)}
 const select=useCallback((h:Harbor)=>{setSelected(h);setDetail(true)},[])
 const focusSearch=()=>{setMobileList(true);requestAnimationFrame(()=>document.getElementById('harbor-search')?.focus())}
 const selectedHarbor=selected&&items.includes(selected)?selected:null
 return <><Masthead open={setPage} reset={()=>{reset();setMobileList(false);window.scrollTo({top:0,behavior:'smooth'})}} focusSearch={focusSearch}/>
 <main className="main-wrap"><div className="workspace-heading"><div className="workspace-label"><span className="live-dot"/>
 어항 탐색 <span className="heading-divider"/> <span className="muted">전국 해역</span></div>
 <button type="button" className="sample-pill" onClick={()=>setPage('about')}>공식 위치 자료 {fmt(harbors.length)}곳 · 수록 범위 <Icon name="info" size={12}/></button></div>
 <div className={'workbench '+(mobileList?'show-list':'')}>
 <SearchPanel items={items} query={query} setQuery={setQuery} region={region} setRegion={setRegion} status={status}
   category={category} setCategory={setCategory} setStatus={setStatus} reset={reset} onSelect={select} favorites={favorites} toggle={toggle}
   favOnly={favOnly} setFavOnly={setFavOnly} sortMode={sortMode} onCycleSort={cycleSort} userLoc={userLoc} locating={locating} onLocate={locate}/>
 <section className="map-card card" aria-label="전국 어항 지도"><div className="map-header"><span className="icon-title"><Icon name="map" size={20}/>전국 어항 지도</span>
 <div className="map-header-tools">
   <button type="button" className={'nearby-btn'+(userLoc?' active':'')} onClick={locate} disabled={locating} aria-busy={locating}
     aria-label="현재 위치 기준 내 주변 어항 찾기" title="현재 위치를 기준으로 가까운 어항과 거리를 표시합니다">
     <Icon name="locate" size={14}/>{locating?'위치 확인 중…':'내 주변'}</button>
   <span className="map-header-note"><span className="indicator"/>{category || '전체 어항'} <b>{fmt(items.length)}</b>개소</span></div></div>
 <HarborMap viewRequest={viewRequest} harbors={items} selected={selectedHarbor} onSelect={select} userLoc={userLoc}/></section></div>
 <button type="button" className="mobile-switch" onClick={()=>setMobileList(!mobileList)} aria-label={mobileList?'지도 보기로 전환':'어항 목록 보기로 전환'}>
 <Icon name={mobileList?'map':'search'} size={17}/>{mobileList?'지도 보기':`어항 목록 보기 · ${fmt(items.length)}개`}</button>
 <button type="button" className="notice-strip" onClick={()=>setPage('law')}><span className="notice-icon"><Icon name="book" size={21}/></span>
 <span className="notice-copy"><span className="notice-kicker">법령 안내</span><strong>개정 어촌·어항법 시행 예정 안내</strong>
 <span className="notice-sub">2027년 4월 22일 시행 예정인 어항구역 내 포획·채취 규정을 확인하세요.</span></span>
 <span className="notice-arrow">자세히 보기 <Icon name="chevron" size={14}/></span></button>
 </main><footer><div><span className="footer-name"><Icon name="anchor" size={15}/>어항낚시맵</span><span>대한민국 바다낚시를 위한 어항 정보 서비스</span></div>
 <span>출조 전 관할기관의 최신 공고와 현장 안내를 확인하세요.</span></footer>
 {selected&&detail&&<HarborDetail harbor={selected} onClose={()=>setDetail(false)} onMap={()=>{setDetail(false);setMobileList(false);
 document.querySelector('.map-card')?.scrollIntoView({block:'nearest'})}} favorite={favorites.includes(selected.id)}
 onToggleFavorite={()=>toggle(selected.id,true)} userLoc={userLoc}/>}
 <Dialogs page={page} close={()=>setPage(null)} favorites={harbors.filter(h=>favorites.includes(h.id))}
 select={select}/>{message&&<div className="toast" role="status" aria-live="polite">{message}</div>}</>
}
