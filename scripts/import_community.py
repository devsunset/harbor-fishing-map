"""Stage explicitly cross-checked community harbor rows from the official CSV.
Example: python scripts/import_community.py official.csv verified.json
Add --write only after reviewing the printed summary. Never downloads data or
infers designation, jurisdiction or coordinate reference system.
verified.json is an object keyed by the CSV 공간정보일련번호. Each entry:
  name: exact CSV 어촌정주어항명칭
  category: 마을공동어항
  designationUrl: official designation/current-status evidence URL
  coordinateUrl: official coordinate/CRS evidence URL
  coordinateSystem: EPSG:4326 (confirmed for the ORIGINAL CSV fields)
  region, district, address: individually checked jurisdiction/address
  checkedAt: ISO date of manual cross-check
  referenceDate: ISO date of the evidence's actual reference date, or null
  accuracy: description of source precision/validation status
Missing evidence excludes a row; this script cannot verify the evidence itself.
"""
from __future__ import annotations
import argparse
import csv
import io
import json
import math
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse
SOURCE = 'https://www.data.go.kr/data/15144585/fileData.do'
TARGET = Path('src/data/port-source-community.json')
REQUIRED_COLUMNS = {'공간정보일련번호', '어촌정주어항위도', '어촌정주어항경도', '어촌정주어항종류', '어촌정주어항명칭'}
REGIONS = {'강원', '경기', '경남', '경북', '부산', '인천', '울산', '전남', '전북', '충남', '제주'}
def official_url(value):
    if not isinstance(value, str):
        return False
    u = urlparse(value)
    host = (u.hostname or '').lower()
    return u.scheme == 'https' and (host.endswith('.go.kr') or host == 'fipa.or.kr' or host.endswith('.fipa.or.kr'))
def iso_date(value):
    try:
        return isinstance(value, str) and date.fromisoformat(value).isoformat() == value
    except ValueError:
        return False
def read_csv(path):
    blob = path.read_bytes()
    for encoding in ('utf-8-sig', 'cp949'):
        try:
            text = blob.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:
        raise ValueError('CSV 인코딩을 읽을 수 없습니다.')
    reader = csv.DictReader(io.StringIO(text, newline=''))
    if not REQUIRED_COLUMNS.issubset(set(reader.fieldnames or [])):
        raise ValueError('공식 CSV의 필수 열을 찾지 못했습니다. 원본과 열 이름을 확인하세요.')
    return list(reader)
def prepare(records, evidence):
    if not isinstance(evidence, dict):
        raise ValueError('검증 자료는 일련번호를 키로 하는 객체여야 합니다.')
    rows, skipped, seen = [], [], set()
    for record in records:
        sn = (record.get('공간정보일련번호') or '').strip()
        name = (record.get('어촌정주어항명칭') or '').strip()
        if not re.fullmatch(r'[A-Za-z0-9_-]+', sn) or sn in seen:
            raise ValueError(f'잘못되었거나 중복된 일련번호: {sn!r}')
        seen.add(sn)
        proof = evidence.get(sn)
        if not isinstance(proof, dict):
            skipped.append((sn, name, '개별 검증 근거 없음'))
            continue
        if proof.get('name') != name or not name:
            skipped.append((sn, name, '원문 명칭과 검증 명칭 불일치'))
            continue
        if proof.get('category') != '마을공동어항' or proof.get('coordinateSystem') != 'EPSG:4326':
            skipped.append((sn, name, '공식 지정 또는 원본 좌표계 미확인'))
            continue
        if not all(official_url(proof.get(k)) for k in ('designationUrl', 'coordinateUrl')):
            skipped.append((sn, name, '공식 지정·좌표 근거 링크 미확인'))
            continue
        if proof.get('region') not in REGIONS or not all(isinstance(proof.get(k), str) and proof[k].strip() for k in ('district', 'address', 'accuracy')):
            skipped.append((sn, name, '관할·주소·정확도 미확인'))
            continue
        if not iso_date(proof.get('checkedAt')) or (proof.get('referenceDate') is not None and not iso_date(proof['referenceDate'])):
            skipped.append((sn, name, '자료 기준일 또는 검증일 불명확'))
            continue
        try:
            lat = float(record['어촌정주어항위도'])
            lon = float(record['어촌정주어항경도'])
        except (ValueError, TypeError):
            skipped.append((sn, name, '원본 좌표 누락 또는 수치 아님'))
            continue
        if not (math.isfinite(lat) and math.isfinite(lon) and 32 <= lat <= 39 and 124 <= lon <= 133):
            skipped.append((sn, name, '원본 위경도 범위 오류'))
            continue
        rows.append({
            'id': f'community-{sn}', 'name': name, 'category': '마을공동어항',
            'latitude': lat, 'longitude': lon, 'region': proof['region'],
            'district': proof['district'], 'address': proof['address'],
            'source': {'name': '해양수산부 · 공동활용체계 마을공동어항', 'url': SOURCE},
            'locationCheckedAt': proof['checkedAt'], 'referenceDate': proof.get('referenceDate'),
            'coordinateSystem': 'EPSG:4326', 'coordinateAccuracy': proof['accuracy'],
            'designationSourceUrl': proof['designationUrl'], 'coordinateSourceUrl': proof['coordinateUrl'],
        })
    return rows, skipped
def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('csv', type=Path)
    parser.add_argument('evidence', type=Path)
    parser.add_argument('--write', action='store_true', help='검토 후 결과를 실제 저장')
    parser.add_argument('--replace-existing', action='store_true', help='기존 위치 자료가 있을 때만 교체 허용')
    args = parser.parse_args()
    try:
        evidence = json.loads(args.evidence.read_text(encoding='utf-8-sig'))
        rows, skipped = prepare(read_csv(args.csv), evidence)
        print(f'검증 자료 연결 {len(rows)}건 / 제외 {len(skipped)}건')
        for sn, name, reason in skipped:
            print(f'제외 {sn} {name}: {reason}')
        if args.write:
            if not rows:
                raise ValueError('검증된 행이 없으므로 기존 파일을 변경하지 않습니다.')
            if TARGET.exists() and json.loads(TARGET.read_text(encoding='utf-8')) and not args.replace_existing:
                raise ValueError('기존 위치 자료가 있습니다. 검토 전 교체하지 않습니다.')
            TARGET.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            print('저장 완료. 다른 공식 목록과 중복·지정 종류를 추가 대조하세요.')
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        print(f'입력 확인 실패: {exc}', file=sys.stderr)
        return 1
    return 0
if __name__ == '__main__':
    raise SystemExit(main())
