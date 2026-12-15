import {useState} from 'react'
import Icon from './Icon'
import {kindLabels,registryDate,harbors,type Harbor} from '../data/harbors'
import {categories} from '../data/categories'
import {typeCounts} from '../data/locations'
export const regions=['강원','경기','경남','경북','부산','인천','울산','전남','전북','충남','제주']
export const statuses:Record<string,string>=kindLabels
interface Props{items:Harbor[],query:string,setQuery:(s:string)=>void,region:string,setRegion:(s:string)=>void,
  category:string,setCategory:(s:string)=>void,
  status:string,setStatus:(s:string)=>void,onSelect:(h:Harbor)=>void,reset:()=>void,favorites:string[],toggle:(id:string)=>void}
export default function SearchPanel(p:Props){
 const [sort,setSort]=useState(false)
 const results=sort?[...p.items].sort((a,b)=>a.name.localeCompare(b.name,'ko')):p.items
 return <aside className="search-panel card" id="search-panel"><div className="filter-area">
   <div className="section-heading"><span className="icon-title"><Icon name="compass" size={22}/>어항 탐색</span>
   <button className="text-button" onClick={p.reset}><Icon name="reset" size={13}/>초기화</button></div>
   <div className="search-type-row"><div className="searchbox"><Icon name="search" size={19}/><input id="harbor-search" value={p.query}
     onChange={e=>p.setQuery(e.target.value)} placeholder="어항명 또는 지역 검색" aria-label="어항명 또는 지역 검색"/>
     {p.query&&<button onClick={()=>p.setQuery('')} aria-label="검색어 지우기"><Icon name="close" size={14}/></button>}</div>
     <label className="type-picker"><select aria-label="어항 종류" value={p.category} onChange={e=>p.setCategory(e.target.value)}>
       <option value="">모든 어항</option>{categories.map(c=><option value={c.name} key={c.name}>{c.name} · {typeCounts[c.name] ? `${typeCounts[c.name]}곳` : '위치 자료 미연결'}</option>)}
     </select><Icon name="down" size={12}/></label></div>
   <div className="selects"><label><Icon name="pin" size={15}/><select aria-label="지역 선택" value={p.region}
     onChange={e=>p.setRegion(e.target.value)}><option value="">전국 지역</option>{regions.map(r=><option key={r}>{r}</option>)}</select>
     <Icon name="down" size={12}/></label><label><Icon name="filter" size={15}/><select aria-label="낚시 상태" value={p.status}
     onChange={e=>p.setStatus(e.target.value)}><option value="">전체 상태</option>{Object.entries(statuses).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select>
     <Icon name="down" size={12}/></label></div></div>
   <div className="results-bar"><span>검색 결과 <b>{results.length}</b></span><button onClick={()=>setSort(!sort)}>
   {sort?'가나다순':'기본순'} <Icon name="down" size={12}/></button></div>
   <div className="results-list">{results.map((h)=><div className="result-row" key={h.id}>
     <button className="result-item" onClick={()=>p.onSelect(h)}><span className={'harbor-icon color-'+(['강원','부산','전남'].includes(h.region)?0:['경북','제주','울산'].includes(h.region)?1:2)}>
     <Icon name="anchor" size={21}/></span><span className="result-text"><strong>{h.name}</strong><small>{h.category} · {h.region} {h.district}</small></span>
     <span className={'status-chip status-'+h.status}><i/>{h.status==='unknown'&&h.notices.length?'공고 이력':statuses[h.status]}</span></button>
     <button className={'row-save '+(p.favorites.includes(h.id)?'saved':'')} onClick={()=>p.toggle(h.id)}
     aria-label={`${h.name} 즐겨찾기 ${p.favorites.includes(h.id)?'해제':'추가'}`}><Icon name="bookmark" size={15}/></button></div>)}
     {!results.length&&<div className="empty"><Icon name="search" size={28}/><h3>검색 결과가 없습니다</h3><p>{p.category&&!harbors.some(h=>h.category===p.category)?`${p.category} 위치 자료가 아직 등록되지 않았습니다.`:'어항명이나 필터를 변경해 보세요.'}</p><button onClick={p.reset}>필터 초기화</button></div>}</div>
   <div className="panel-note"><Icon name="info" size={14}/>목록 닻 색은 지역, 지도 마커 색은 어항 종류입니다.</div></aside>
}
