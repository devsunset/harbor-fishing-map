"""Rebuild the point snapshot from the two official FIPA harbor lists."""
import csv, html, json, re
from pathlib import Path
from collections import Counter
from datetime import date
from refresh_harbors import REGIONS, fetch_source_html

rows, review = [], []
national = json.loads(Path('src/data/official.json').read_text())
existing = {(h['name'], ''.join(h['address'].split())): h for h in national}
for page, category in [(149,'지방어항'), (150,'어촌정주어항')]:
    url = f'https://www.fipa.or.kr/fipa/cntnts/i-{page}/dir.do'
    cache = Path(f'data/fipa{page}.html')
    text = cache.read_text() if cache.exists() else fetch_source_html(url)
    chunks = text.split('var obj = new Object')[1:]
    assert len(chunks)>200, 'Incomplete source'
    for chunk in chunks:
        obj = dict(re.findall(r'''obj\.(\w+)\s*=\s*['"]([^'"\n]*)''',chunk.split('objList.push')[0]))
        name, sn = html.unescape(obj['title']).strip(), obj['harbrSn']
        address = html.unescape(obj['harbrAdres']).strip()
        address = address.replace('전라남도여수시돌산읍','전라남도 여수시 돌산읍')
        lat, lng = float(obj['lat']), float(obj['lng'])
        key = (name, ''.join(address.split()))
        reason = ''
        if not 32 < lat < 39 or not 124 < lng < 133: reason='좌표 누락 또는 범위 오류'
        elif key in existing: reason='동일 이름·주소 중복 또는 지정 종류 재확인 필요'
        else:
            row = dict(id='fipa-'+sn, name=name, category=category, region=REGIONS[address.split()[0]], district=address.split()[1], address=address, latitude=lat, longitude=lng, source=dict(name='한국어촌어항공단 · '+category, url=url), locationCheckedAt=date.today().isoformat(), referenceDate=None)
            rows.append(row); existing[key]=row
        review.append([category,name,address,sn,lat,lng,'제외' if reason else '표시',reason or '공단 공개 대표점 · 현장 정밀도 미검증',url])
assert len({h['id'] for h in national+rows})==len(national+rows)
Path('src/data/regional.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1)+'\n')
with open('public/fipa-review.csv','w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f);writer.writerow(['종류','이름','주소','공단 식별번호','위도','경도','지도 표시','검증 상태','원문']);writer.writerows(review)
print(Counter(h['category'] for h in rows));print([r[:2]+[r[7]] for r in review if r[6]=='제외'])
