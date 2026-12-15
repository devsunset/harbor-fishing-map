"""Import only public harbor fields; fishing rules are not inferred from designation."""
from __future__ import annotations
import html
import json
import math
import os
import re
import shutil
import sys
import urllib.request
from datetime import date, datetime
from pathlib import Path
SOURCE = 'https://www.fipa.or.kr/fipa/cntnts/i-148/dir.do'
OUTPUT_PATH = Path('src/data/official.json')
BACKUP_DIR = Path('data/backups')
REGIONS = {
    '부산광역시': '부산',
    '부산': '부산',
    '인천광역시': '인천',
    '인천': '인천',
    '울산광역시': '울산',
    '울산': '울산',
    '경기도': '경기',
    '경기': '경기',
    '강원특별자치도': '강원',
    '강원도': '강원',
    '강원': '강원',
    '충청남도': '충남',
    '충남': '충남',
    '충청북도': '충북',
    '충북': '충북',
    '전북특별자치도': '전북',
    '전라북도': '전북',
    '전북': '전북',
    '전라남도': '전남',
    '전남': '전남',
    '경상북도': '경북',
    '경북': '경북',
    '경상남도': '경남',
    '경남': '경남',
    '제주특별자치도': '제주',
    '제주도': '제주',
    '제주': '제주',
}
REQUIRED_FIELDS = ('title', 'harbrSn', 'harbrAdres', 'lat', 'lng', 'harbrKind')
PRIORITY_ORDER = ['대변항', '방어진항', '격포항', '위미항', '강릉항', '홍원항']
def fetch_source_html(url: str = SOURCE) -> str:
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'Mozilla/5.0 (compatible; HarborFishingMap/1.0)'},
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        charset = resp.headers.get_content_charset() or 'utf-8'
        return resp.read().decode(charset, errors='strict')
def parse_harbor_blocks(page_html: str) -> list[dict[str, str]]:
    """Parse each JS harbor object block independently to prevent field misalignment."""
    blocks = re.split(r'(?=\b(?:var\s+)?obj\s*=\s*(?:new\s+Object\b|\{))', page_html)
    parsed: list[dict[str, str]] = []
    assign_re = re.compile(
        r'''obj\.(title|harbrSn|harbrAdres|lat|lng|harbrKind)\s*=\s*(['"])(.*?)\2'''
    )
    for block in blocks:
        item: dict[str, str] = {}
        for field, _, raw_val in assign_re.findall(block):
            item[field] = html.unescape(raw_val).strip()
        if not item:
            continue
        missing = [f for f in REQUIRED_FIELDS if not item.get(f)]
        if missing:
            raise ValueError(
                f"Incomplete harbor entry ({item.get('title') or item.get('harbrSn') or 'unknown'}): missing {missing}"
            )
        parsed.append(item)
    if not parsed:
        raise ValueError('No harbor objects found in FIPA source page; review changed source.')
    return parsed
def validate_and_transform(items: list[dict[str, str]], checked_at: str) -> list[dict]:
    if len(items) < 100:
        raise ValueError(
            f'Expected at least 100 national harbors from FIPA source, got {len(items)}; review changed source.'
        )
    rows: list[dict] = []
    seen_ids: set[str] = set()
    seen_coords: dict[tuple[float, float], str] = {}
    for item in items:
        name = item['title']
        sn = item['harbrSn']
        addr = ' '.join(item['harbrAdres'].split())
        kind = item['harbrKind']
        # FIPA groups national harbors into mainland (1) and island (2).
        if kind not in {'1', '2'}:
            raise ValueError(f'Unexpected harbrKind={kind!r} for {name} (fipa-{sn})')
        parts = addr.split()
        if len(parts) < 2:
            raise ValueError(f'Unexpected address format for {name} (fipa-{sn}): {addr!r}')
        region_short = REGIONS.get(parts[0])
        if not region_short:
            raise ValueError(f'Unknown region prefix {parts[0]!r} for {name} (fipa-{sn})')
        district = parts[1]
        try:
            lat = float(item['lat'])
            lon = float(item['lng'])
        except ValueError as exc:
            raise ValueError(f'Invalid coordinate for {name} (fipa-{sn})') from exc
        if not (math.isfinite(lat) and math.isfinite(lon) and 32 < lat < 39 and 124 < lon < 133):
            raise ValueError(f'Coordinate out of South Korea bounds for {name} (fipa-{sn}): ({lat}, {lon})')
        harbor_id = f'fipa-{sn}'
        if harbor_id in seen_ids:
            raise ValueError(f'Duplicate harbor id detected: {harbor_id}')
        seen_ids.add(harbor_id)
        coord_key = (lat, lon)
        if coord_key in seen_coords:
            raise ValueError(
                f'Duplicate coordinates ({lat}, {lon}) for {name} and {seen_coords[coord_key]}'
            )
        seen_coords[coord_key] = name
        rows.append(
            {
                'id': harbor_id,
                'name': name,
                'region': region_short,
                'district': district,
                'address': addr,
                'category': '국가어항',
                'latitude': lat,
                'longitude': lon,
                'status': 'unknown',
                'source': {
                    'name': '한국어촌어항공단 · 국가어항 현황',
                    'url': SOURCE,
                },
                'locationCheckedAt': checked_at,
                'verification': {
                    'status': 'unverified',
                    'checkedAt': None,
                    'note': '공식 낚시 규제 근거 미등록',
                },
                'allowedZones': [],
                'restrictedZones': [],
                'accessRestrictions': [],
            }
        )
    rows.sort(key=lambda h: PRIORITY_ORDER.index(h['name']) if h['name'] in PRIORITY_ORDER else 99)
    return rows
def write_snapshot_preserving_last_valid(rows: list[dict], target: Path = OUTPUT_PATH) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        BACKUP_DIR.mkdir(parents=True, exist_ok=True)
        backup_name = f"harbors-{datetime.now().strftime('%Y%m%d%H%M%S')}.json"
        shutil.copy2(target, BACKUP_DIR / backup_name)
    tmp_path = target.with_suffix('.json.tmp')
    tmp_path.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    os.replace(tmp_path, target)
def main() -> int:
    checked_at = date.today().isoformat()
    try:
        page_html = fetch_source_html(SOURCE)
        items = parse_harbor_blocks(page_html)
        rows = validate_and_transform(items, checked_at)
        write_snapshot_preserving_last_valid(rows, OUTPUT_PATH)
    except Exception as exc:
        print(f'ERROR: refresh failed; existing snapshot preserved if present ({exc})', file=sys.stderr)
        return 1
    print(f'{len(rows)} 개소 ({checked_at} 확인), 중복 식별자 및 좌표 오류 없음. 낚시 상태는 미확인.')
    return 0
if __name__ == '__main__':
    raise SystemExit(main())
