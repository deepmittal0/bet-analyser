"""Normalize already-downloaded public data for local replay. No wagers/API keys."""
import csv
import json
from pathlib import Path
import argparse


def normalize(directory):
    races={}
    for file in sorted(directory.glob('races*.json')):
        raw=json.loads(file.read_text())['MRData']['RaceTable']['Races']
        for race in raw:
            row=races.setdefault(race['date'],{'date':race['date'],'name':race['raceName'],'entries':[]})
            for d in race['Results']:
                row['entries'].append({'driver':d['Driver']['driverId'],'team':d['Constructor']['constructorId'],
                                       'grid':int(d['grid']),'finish':int(d['position'])})
    rows=sorted(races.values(),key=lambda r:r['date'])
    if len(rows)!=24 or sum(len(r['entries']) for r in rows)!=479:
        raise ValueError('Incomplete 2024 race pagination')
    (directory/'f1-normalized.json').write_text(json.dumps(rows),encoding='utf8')
    # Use the public results only; discard bookmaker odds and unrelated fields.
    with (directory/'football2.csv').open(encoding='utf-8-sig',newline='') as f:
        data=list(csv.DictReader(f))
    fields=['Date','HomeTeam','AwayTeam','FTHG','FTAG']
    with (directory/'football-normalized.csv').open('w',encoding='utf8',newline='') as f:
        out=csv.DictWriter(f,fields);out.writeheader();out.writerows({k:r[k] for k in fields} for r in data if r.get('FTHG') and r.get('FTAG'))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path)
    normalize(p.parse_args().directory)
