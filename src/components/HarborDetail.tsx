import {useEffect,useRef} from 'react'
import {kindLabels,phase,type Harbor} from '../data/harbors'
import Icon from './Icon'
import './Detail.css'
type Props = {harbor: Harbor; onClose: () => void; onMap: () => void}
export default function HarborDetail({harbor, onClose, onMap}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const active = dialog.current
    active?.showModal()
    return ()=>active?.close()
  },[])
  return <dialog ref={dialog} className="harbor-detail native-detail" onCancel={onClose}
    aria-labelledby="harbor-detail-title" onClick={e=>{if(e.target===dialog.current) onClose()}}>
    <header className="harbor-detail-top">
      <div><span className="harbor-detail-eyebrow">HARBOR INFORMATION</span>
        <h2 id="harbor-detail-title">{harbor.name} 상세정보</h2></div>
      <button type="button" className="harbor-detail-close" onClick={onClose} aria-label="상세정보 닫기">
        <Icon name="close"/></button>
    </header>
    <div className="harbor-detail-body">
      <div className="harbor-detail-tags"><span>{harbor.category}</span><span>{harbor.region} · {harbor.district}</span></div>
      <div className="harbor-detail-heading"><h3>{harbor.name}</h3>
        <p className="harbor-detail-location"><Icon name="pin" size={16}/>{harbor.address}</p></div>
      <section className="harbor-detail-section">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">ZONE NOTICES</span>
          <h4>구역별 낚시·출입 공고</h4></div><Icon name="shield" size={21}/></div>
        {harbor.notices.map(n=><article className="zone-record" key={n.zoneName+n.sourceUrl+n.kind}>
          <small>{phase(n)} · {kindLabels[n.kind]}</small><h4>{n.zoneName}</h4><p>{n.summary}</p>
          <dl><dt>적용 기간</dt><dd>{n.periodText}</dd><dt>근거</dt><dd>{n.legalBasis}</dd>
            <dt>원문 확인</dt><dd>{n.checkedAt}</dd></dl>
          <a href={n.sourceUrl} target="_blank" rel="noreferrer">{n.sourceName} · 원문 보기 ↗</a>
        </article>)}
        {!harbor.active.some(n=>n.kind!=='access')&&<div className="harbor-detail-notice">
          <Icon name="info"/><p><strong>현재 적용되는 낚시 공고가 수록되지 않았습니다</strong><br/>
          위치 자료만으로 낚시 가능 여부를 판단하지 않습니다. 출입통제는 낚시 제한과 별도로 표시합니다.</p></div>}
        <p className="harbor-detail-caption">공고는 명시된 구간에만 적용됩니다. 확인된 좌표 경계가 없어 지도에 구역을 그리지 않았습니다.</p>
      </section>
      <section className="harbor-detail-section harbor-detail-source">
        <div className="harbor-detail-section-heading"><div><span className="harbor-detail-kicker">LOCATION SOURCE</span>
          <h4>어항 위치 자료</h4></div></div>
        <dl><div><dt>지정 종류</dt><dd>{harbor.category}</dd></div>
          <div><dt>좌표 (위도, 경도)</dt><dd>{harbor.latitude}, {harbor.longitude}</dd></div>
          <div><dt>공식 목록</dt><dd><a href={harbor.source.url} target="_blank" rel="noreferrer">{harbor.source.name} ↗</a></dd></div>
          <div><dt>자료 기준일</dt><dd>{harbor.referenceDate || '원문에 별도 표기 없음'}</dd></div>
          <div><dt>목록 확인일</dt><dd>{harbor.locationCheckedAt}</dd></div></dl>
      </section>
    </div>
    <div className="harbor-detail-footer"><button type="button" onClick={onMap}><Icon name="map" size={18}/> 지도에서 보기</button></div>
  </dialog>
}
