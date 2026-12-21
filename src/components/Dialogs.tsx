import {useEffect, useRef} from 'react'
import type {Page} from './Masthead'
import {harbors,covered,fishingCovered,type Harbor} from '../data/harbors'
import Icon from './Icon'
import {categories} from '../data/categories'
import {typeCounts} from '../data/locations'
type Props={page:Page,close:()=>void,favorites:Harbor[],select:(h:Harbor)=>void}
export default function Dialogs({page,close,favorites,select}:Props){
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
   const node=dialog.current
   if(!node) return
   if(page){ if(!node.open) node.showModal() } else if(node.open) node.close()
 },[page])
 useEffect(()=>{
   const node=dialog.current
   if(!node) return
   const onClose=()=>close()
   node.addEventListener('close',onClose)
   return ()=>node.removeEventListener('close',onClose)
 },[close])
 const titleId='app-dialog-title'
 const title=page==='law'?'법령 및 공지':page==='favorites'?'즐겨찾기':'서비스 소개'
 return <dialog ref={dialog} className="app-dialog" aria-labelledby={titleId} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
 <div className="dialog-inner"><div className="dialog-header"><span className="mini-label">HARBOR FISHING MAP</span>
 <button type="button" onClick={close} aria-label="닫기"><Icon name="close"/></button></div><h2 id={titleId}>{title}</h2>
 {page==='law'&&<><span className="gold-tag">시행 예정</span><h3>2027년 개정 어촌·어항법</h3>
 <p>2027년 4월 22일 시행 예정인 개정 규정은 현재 적용되는 제한과 구분해서 확인해야 합니다.</p>
 <div className="info-box"><b>제45조 · 어항에서의 금지행위</b><p>어항구역 내 포획·채취와 허용 예외는 법령 원문 및 관할기관 공고의 적용 범위를 확인하세요.</p></div>
 <div className="info-box"><b>제46조의2 · 어항구역 내 출입통제</b><p>방파제 등 특정 구역에 대한 출입통제는 낚시 제한과 별도입니다.</p></div>
 <p className="minor">어항별로 수록된 공고의 적용 범위와 원문은 해당 어항 상세정보에서 확인하세요. 낚시통제구역은 주로 「낚시 관리 및 육성법」 제6조, 해경·항만 출입통제는 「연안사고 예방에 관한 법률」 제10조 등에 근거합니다.</p>
 <a className="link-btn" href="https://www.law.go.kr/법령/어촌ㆍ어항법" target="_blank" rel="noopener noreferrer">국가법령정보센터 원문 <Icon name="external" size={15}/></a></>}
 {page==='about'&&<><p>공식 자료에 지정 종류와 좌표가 함께 수록된 어항을 표시합니다. 지도에서 어항을 선택하면 자료 출처와 확인일을 볼 수 있습니다.</p>
 <div className="info-box"><b>공식 위치 자료 · {harbors.length}곳 수록</b>{categories.map(c=><p key={c.name}>{c.name} · {typeCounts[c.name] ? `${typeCounts[c.name]}곳` : '위치 자료 미연결'}</p>)}<p>수록 건수는 전국 지정 총수가 아닙니다. 현재 적용 중인 낚시통제·제한 공고가 연결된 어항은 {fishingCovered}곳, 출입통제 공고까지 포함하면 {covered}곳입니다.</p></div>
 <h3>정보 표시 기준</h3><p>자료가 없는 어항을 허용이나 금지로 단정하지 않습니다. 구역 경계는 공식 자료가 확인된 경우에만 표시합니다. 날씨는 Open-Meteo, 지도 배경은 OpenStreetMap을 사용합니다. 내 위치는 브라우저 안에서만 거리 계산에 쓰며 서버로 보내지 않습니다.</p>
 <a href="https://www.fipa.or.kr/" className="link-btn" target="_blank" rel="noopener noreferrer">한국어촌어항공단 <Icon name="external" size={15}/></a></>}
 {page==='favorites'&&(favorites.length?<div className="favorite-list">{favorites.map(h=><button type="button" key={h.id} onClick={()=>{close();select(h)}}>
 <Icon name="anchor"/><strong>{h.name}</strong><small>{h.region} · {h.district}</small><Icon name="chevron" size={15}/></button>)}</div>:
 <div className="empty"><Icon name="bookmark" size={32}/><h3>저장한 어항이 없습니다</h3><p>검색 결과의 북마크를 눌러 관심 어항을 저장하세요.</p></div>)}
 </div></dialog>
}
