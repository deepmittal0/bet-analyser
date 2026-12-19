"""Optional public data retrieval for the reproducible research benchmark.
This contacts public data sources only, never a gambling site or account.
No raw source data is committed; honor the source terms before redistribution.
"""
import argparse
import subprocess
import time
from pathlib import Path

URLS={
 'football2.csv':'https://www.football-data.co.uk/mmz4281/2425/E0.csv',
 'random.txt':'https://www.random.org/integers/?num=1000&min=0&max=36&col=1&base=10&format=plain&rnd=new',
 'mines.txt':'https://www.random.org/integers/?num=1000&min=1&max=25&col=1&base=10&format=plain&rnd=new',
 'telemetry.json':'https://api.openf1.org/v1/car_data?session_key=9158&driver_number=1&date%3E2023-09-15T09:35:00&date%3C2023-09-15T09:36:00',
 **{('races.json' if i==0 else f'races{i}.json'):f'https://api.jolpi.ca/ergast/f1/2024/results/?limit=100&offset={i}' for i in range(0,500,100)},
}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('directory',type=Path);a=p.parse_args()
    a.directory.mkdir(parents=True,exist_ok=True)
    for name,url in URLS.items():
        target=a.directory/name
        if target.exists():continue
        print('Downloading',name,flush=True)
        subprocess.run(['curl','--fail','--location','--silent','--show-error','--max-time','60','--retry','1','--output',str(target)+'.tmp',url],check=True)
        Path(str(target)+'.tmp').replace(target)
        time.sleep(1)
