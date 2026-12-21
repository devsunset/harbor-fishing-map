import type { CSSProperties } from 'react'
const paths: Record<string,string> = {
  anchor:'M12 8v13M7 11h10M3 14c1 5 4 7 9 7s8-2 9-7M3 14l-1 4m1-4 4 1m14-1 1 4m-1-4-4 1M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  search:'m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  bookmark:'M6 3h12v18l-6-4-6 4Z',chevron:'m9 5 7 7-7 7',down:'m6 9 6 6 6-6',
  filter:'M3 7h18M3 17h18M8 4v6m8 4v6', reset:'M4 10a8 8 0 1 1 1 8M4 4v6h6',
  map:'m3 5 6-3 6 3 6-3v17l-6 3-6-3-6 3ZM9 2v17m6-14v17',
  book:'M4 3h12l4 4v14H4ZM8 11h8m-8 4h6',bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4Zm6 3h4',
  menu:'M3 6h18M3 12h18M3 18h18',close:'m6 6 12 12M6 18 18 6',
  info:'M12 11v6m0-10v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  lighthouse:'M8 19 10 9h4l2 10ZM7 20h10M8 9h8M9 5l3-3 3 3Zm1 0v4m4-4v4M2 6l4-1m12 0 4 1M2 22q3-2 5 0t5 0 5 0 5 0',
  waves:'M2 7q3-3 6 0t6 0 6 0M2 12q3-3 6 0t6 0 6 0M2 17q3-3 6 0t6 0 6 0',
  flag:'M5 22V3m0 1q4-3 8 0t7 0v9q-3 3-7 0t-8 0',external:'M14 3h7v7m0-7L11 13M10 5H4v15h15v-6',
  boat:'m2 14 10-3 10 3-4 6H6ZM6 12V7h12v5M10 7V3h4v4',
  compass:'m15 8-2 6-5 2 2-6ZM22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
  key:'M14 4a5 5 0 1 1-2 9L5 20H2v-3l8-8a5 5 0 0 1 4-5Z',check:'m4 12 5 5L20 6',shield:'m12 2 8 4v6q0 6-8 10-8-4-8-10V6Z',
  locate:'M12 2v3m0 14v3M2 12h3m14 0h3M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  copy:'M9 9h11v11H9zM5 15H4V4h11v1',
  navigation:'m3 11 19-9-9 19-2-8-8-2Z',
  wind:'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7a2.5 2.5 0 1 1-2.5 2.5',
  sort:'M7 4v16m0 0-3-3m3 3 3-3M17 20V4m0 0-3 3m3-3 3 3'
}
export default function Icon({name,size=18,style}:{name:string;size?:number;style?:CSSProperties}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={style}>
    <path d={paths[name] ?? paths.info} /></svg>
}
