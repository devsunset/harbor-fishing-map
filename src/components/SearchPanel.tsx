import Icon from './Icon'
import {kindLabels,harbors,type Harbor} from '../data/harbors'
import {categories} from '../data/categories'
import {typeCounts} from '../data/locations'
import {formatDistance,haversineMeters,type UserLocation} from '../lib/geo'
export const regions=['강원','경기','경남','경북','부산','인천','울산','전남','전북','충남','제주']
export const statuses:Record<string,string>=kindLabels
export type SortMode='default'|'name'|'distance'
interface Props{items:Harbor[],query:string,setQuery:(s:string)=>void,region:string,setRegion:(s:string)=>void,
  category:string,setCategory:(s:string)=>void,
  status:string,setStatus:(s:string)=>void,onSelect:(h:Harbor)=>void,reset:()=>void,favorites:string[],toggle:(id:string)=>void
  favOnly:boolean,setFavOnly:(v:boolean)=>void,sortMode:SortMode,onCycleSort:()=>void
  userLoc:UserLocation|null,locating:boolean,onLocate:()=>void}
const SORT_LABEL:Record<SortMode,string>={default:'기본순',name:'가나다순',distance:'거리순'}
export default function SearchPanel(p:Props){
 const results=p.items
 const distanceOf=(h:Harbor)=>{
   if(!p.userLoc) return null
   const meters=haversineMeters(p.userLoc.latitude,p.userLoc.longitude,h.latitude,h.longitude)
   return Number.isFinite(meters)?formatDistance(meters):null
 }
 const emptyMessage=()=>{
   if(p.favOnly&&!p.favorites.length) return '즐겨찾기한 어항이 없습니다. 목록 오른쪽 북마크를 눌러 저장해 보세요.'
   if(p.favOnly) return '즐겨찾기한 어항 중 조건에 맞는 곳이 없습니다. 필터나 검색어를 조정해 보세요.'
   if(p.category&&!harbors.some(h=>h.category===p.category)) return `${p.category} 위치 자료가 아직 등록되지 않았습니다.`
   return '어항명이나 필터를 변경해 보세요.'
 }
 return <aside className="search-panel card" id="search-panel" aria-label="어항 검색 및 목록"><div className="filter-area">
   <div className="section-heading"><span className="icon-title"><Icon name="compass" size={22}/>어항 탐색</span>
   <button type="button" className="text-button" onClick={p.reset}><Icon name="reset" size={13}/>초기화</button></div>
   <div className="search-type-row"><div className="searchbox"><Icon name="search" size={19}/><input id="harbor-search" value={p.query}
     onChange={e=>p.setQuery(e.target.value)} placeholder="어항명 또는 지역 검색" aria-label="어항명 또는 지역 검색" type="search" autoComplete="off"/>
     {p.query&&<button type="button" onClick={()=>p.setQuery('')} aria-label="검색어 지우기"><Icon name="close" size={14}/></button>}</div>
     <label className="type-picker"><span className="sr-only">어항 종류</span><select aria-label="어항 종류" value={p.category} onChange={e=>p.setCategory(e.target.value)}>
       <option value="">모든 어항</option>{categories.map(c=><option value={c.name} key={c.name}>{c.name} · {typeCounts[c.name] ? `${typeCounts[c.name]}곳` : '위치 자료 미연결'}</option>)}
     </select><Icon name="down" size={12}/></label></div>
   <div className="selects"><label><Icon name="pin" size={15}/><select aria-label="지역 선택" value={p.region}
     onChange={e=>p.setRegion(e.target.value)}><option value="">전국 지역</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
     <Icon name="down" size={12}/></label><label><Icon name="filter" size={15}/><select aria-label="낚시 상태" value={p.status}
     onChange={e=>p.setStatus(e.target.value)}><option value="">전체 상태</option>{Object.entries(statuses).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>
     <Icon name="down" size={12}/></label></div>
   <div className="quick-filters">
     <button type="button" className={'fav-filter'+(p.favOnly?' active':'')} aria-pressed={p.favOnly}
       onClick={()=>p.setFavOnly(!p.favOnly)} title="즐겨찾기한 어항만 표시">
       <Icon name="bookmark" size={14}/>즐겨찾기만 보기 <b>{p.favorites.length}</b></button>
     <button type="button" className={'nearby-btn'+(p.userLoc?' active':'')} onClick={p.onLocate} disabled={p.locating} aria-busy={p.locating}
       title="현재 위치를 기준으로 가까운 어항과 거리를 표시합니다">
       <Icon name="locate" size={15}/>{p.locating?'위치 확인 중…':p.userLoc?'내 위치 갱신':'내 주변'}</button>
   </div>
   {p.userLoc&&<p className="nearby-caption"><Icon name="info" size={12}/>내 위치 기준 거리 표시 중 · {SORT_LABEL[p.sortMode]}<button type="button" className="link-inline" onClick={p.onCycleSort}>정렬 변경</button></p>}
   </div>
   <div className="results-bar"><span>검색 결과 <b>{results.length.toLocaleString('ko-KR')}</b></span>
   <button type="button" onClick={p.onCycleSort} aria-label={`정렬 방식: ${SORT_LABEL[p.sortMode]} (눌러서 변경)`} title="기본순 → 가나다순 → 거리순">
   <Icon name="sort" size={12}/>{SORT_LABEL[p.sortMode]} <Icon name="down" size={12}/></button></div>
   <div className="results-list" id="harbor-results">{results.map((h)=>{const dist=distanceOf(h);return <div className="result-row" key={h.id}>
     <button type="button" className="result-item" onClick={()=>p.onSelect(h)} aria-label={`${h.name} 상세정보 보기${dist?`, 내 위치에서 ${dist}`:''}`}><span className={'harbor-icon color-'+(['강원','부산','전남'].includes(h.region)?0:['경북','제주','울산'].includes(h.region)?1:2)}>
     <Icon name="anchor" size={21}/></span><span className="result-text"><strong>{h.name}{dist&&<span className="result-distance">{dist}</span>}</strong><small>{h.category} · {h.region} {h.district}</small></span>
     <span className={'status-chip status-'+h.status}><i/>{h.status==='unknown'&&h.notices.length?'공고 이력':statuses[h.status]}</span></button>
     <button type="button" className={'row-save '+(p.favorites.includes(h.id)?'saved':'')} onClick={()=>p.toggle(h.id)} aria-pressed={p.favorites.includes(h.id)}
     aria-label={`${h.name} 즐겨찾기 ${p.favorites.includes(h.id)?'해제':'추가'}`}><Icon name="bookmark" size={15}/></button></div>})}
     {!results.length&&<div className="empty"><Icon name="search" size={28}/><h3>검색 결과가 없습니다</h3><p>{emptyMessage()}</p>
       <div className="empty-actions">{p.favOnly&&<button type="button" onClick={()=>p.setFavOnly(false)}>즐겨찾기만 보기 끄기</button>}<button type="button" onClick={p.reset}>필터 초기화</button></div></div>}</div>
   <div className="panel-note"><Icon name="info" size={14}/>지도 마커 색은 어항 종류, 숫자는 묶인 어항 수입니다.</div></aside>
}
