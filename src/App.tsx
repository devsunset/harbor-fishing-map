import {useEffect,useMemo,useState} from 'react'
import {harbors,hasStatus,fishingCovered,type Harbor} from './data/harbors'
import Masthead,{type Page} from './components/Masthead'
import SearchPanel from './components/SearchPanel'
import HarborMap from './components/HarborMap'
import HarborDetail from './components/HarborDetail'
import Dialogs from './components/Dialogs'
import Icon from './components/Icon'
import './index.css'
import './responsive.css'
export default function App(){
 const [query,setQuery]=useState(''), [region,setRegion]=useState(''),[status,setStatus]=useState('')
 const [category,setCategory]=useState('')
 const [selected,setSelected]=useState<Harbor|null>(null),[detail,setDetail]=useState(false)
 const [page,setPage]=useState<Page>(null),[favorites,setFavorites]=useState<string[]>(()=>{
   try {
     const saved=localStorage.getItem('harbor-fishing-map:favorites')
     const parsed=saved?JSON.parse(saved):[]
     return Array.isArray(parsed)?parsed.filter((id):id is string=>typeof id==='string'):[]
   } catch { return [] }
 })
 const [message,setMessage]=useState(''),[mobileList,setMobileList]=useState(false)
 const [viewRequest,requestView]=useState(0)
 useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),3000);return()=>clearTimeout(t)},[message])
 const toggle=(id:string)=>{
   const had=favorites.includes(id)
   const next=had?favorites.filter(x=>id!==x):[...favorites,id]
   try {
     localStorage.setItem('harbor-fishing-map:favorites',JSON.stringify(next))
     setFavorites(next)
     setMessage(had?'즐겨찾기에서 해제했습니다.':'즐겨찾기에 저장했습니다.')
   } catch { setMessage('브라우저 저장 공간에 저장하지 못했습니다.') }
 }
 const items=useMemo(()=>harbors.filter(h=>{
   const text=[h.name,h.region,h.district,h.address,...h.notices.map(n=>n.zoneName)].join('').replace(/\s/g,'')
   return (!category || h.category===category) && text.includes(query.trim().replace(/\s/g,''))
     && (!region||region===h.region) && hasStatus(h,status)
 }),[query,region,status,category])
 const reset=()=>{requestView(v=>v+1);setCategory('');setQuery('');setRegion('');setStatus('');setSelected(null);setDetail(false)}
 const select=(h:Harbor)=>{requestView(v=>v+1);setSelected(h);setDetail(true)}
 const focusSearch=()=>{setMobileList(true);requestAnimationFrame(()=>document.getElementById('harbor-search')?.focus())}
 return <><Masthead open={setPage} reset={()=>{reset();setMobileList(false);window.scrollTo({top:0,behavior:'smooth'})}} focusSearch={focusSearch}/>
 <main className="main-wrap"><div className="workspace-heading"><div className="workspace-label"><span className="live-dot"/>
 어항 탐색 <span className="heading-divider"/> <span className="muted">전국 해역</span></div>
 <button className="sample-pill" onClick={()=>setPage('about')}>공식 위치 자료 {harbors.length}곳 · 수록 범위 <Icon name="info" size={12}/></button></div>
 <div className={'workbench '+(mobileList?'show-list':'')}>
 <SearchPanel items={items} query={query} setQuery={setQuery} region={region} setRegion={setRegion} status={status}
   category={category} setCategory={setCategory} setStatus={setStatus} reset={reset} onSelect={select} favorites={favorites} toggle={toggle}/>
 <section className="map-card card" aria-label="전국 어항 지도"><div className="map-header"><span className="icon-title"><Icon name="map" size={20}/>전국 어항 지도</span>
 <span className="map-header-note"><span className="indicator"/>{category || '전체 어항'} <b>{items.length}</b>개소</span></div>
 <HarborMap viewRequest={viewRequest} harbors={items} selected={items.includes(selected)?selected:null} onSelect={select}/>
 </section></div><button className="mobile-switch" onClick={()=>setMobileList(!mobileList)}>
 <Icon name={mobileList?'map':'search'} size={17}/>{mobileList?'지도 보기':`어항 목록 보기 · ${items.length}개`}</button>
 <button className="notice-strip" onClick={()=>setPage('law')}><span className="notice-icon"><Icon name="book" size={21}/></span>
 <span className="notice-copy"><span className="notice-kicker">법령 안내</span><strong>개정 어촌·어항법 시행 예정 안내</strong>
 <span className="notice-sub">2027년 4월 22일 시행 예정인 어항구역 내 포획·채취 규정을 확인하세요.</span></span>
 <span className="notice-arrow">자세히 보기 <Icon name="chevron" size={14}/></span></button>
 </main><footer><div><span className="footer-name"><Icon name="anchor" size={15}/>어항낚시맵</span><span>대한민국 바다낚시를 위한 어항 정보 서비스</span></div>
 <span>출조 전 관할기관의 최신 공고와 현장 안내를 확인하세요.</span></footer>
 {selected&&detail&&<HarborDetail harbor={selected} onClose={()=>setDetail(false)} onMap={()=>{setDetail(false);setMobileList(false);
 document.querySelector('.map-card')?.scrollIntoView({block:'nearest'})}}/>}
 <Dialogs page={page} close={()=>setPage(null)} favorites={harbors.filter(h=>favorites.includes(h.id))}
 select={select}/>{message&&<div className="toast" role="status">{message}</div>}</>
}
