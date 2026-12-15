import Icon from './Icon'
export type Page = 'law'|'about'|'favorites'|null
interface Props {open:(p:Page)=>void;focusSearch:()=>void;reset:()=>void}
export default function Masthead({open,focusSearch,reset}:Props) {
  return <><header className="topbar"><div className="bar-inner"><button className="brand" onClick={reset}>
    <span className="brandmark"><Icon name="anchor" size={28}/></span><span>전국 어항 지도<small>HARBOR FISHING MAP</small></span></button>
    <nav aria-label="주 메뉴"><button className="active" onClick={reset}>전국 지도</button>
    <button onClick={focusSearch}>어항 찾기</button><button onClick={()=>open('law')}>법령 및 공지</button>
    <button onClick={()=>open('about')}>서비스 소개</button></nav>
    <button className="fav-nav" onClick={()=>open('favorites')}><Icon name="bookmark" size={16}/> 즐겨찾기</button></div></header>
    <section className="hero"><div className="hero-art"/><div className="hero-inner">
    <div className="eyebrow"><i/> KOREA HARBOR ATLAS</div><h1>전국 어항 지도</h1>
    <p>출조 전, 어항별 낚시 허용·제한 정보를 한눈에 확인하세요.</p></div></section></>
}
