"""Actual browser smoke test of the standalone extension UI served on loopback.
For a full packaged extension/side panel integration test use qa/browser.py."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root/'ext')))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':360,'height':850})
        errors=[];page.on('pageerror',lambda error:errors.append(str(error)))
        requests=[];page.on('request',lambda r:requests.append(r.url))
        page.goto(url+'/index.html');page.click('[data-view=replay]')
        assert '2.70%' in page.inner_text('#ra-results')
        assert page.locator('#ra-wheel span').count()==37
        page.select_option('#ra-pockets','38')
        assert page.locator('#ra-wheel span').count()==38
        page.select_option('#ra-module','mines')
        assert page.locator('#ra-board button').count()==25
        assert '88.00%' in page.inner_text('#ra-results')
        page.click('#ra-board button:nth-child(1)')
        assert 'safe tiles revealed' in page.inner_text('#ra-board-state') or 'Round over' in page.inner_text('#ra-board-state')
        page.click('#ra-reset')
        assert '88.00%' in page.inner_text('#ra-results')
        page.select_option('#ra-module','football');assert 'Remaining-time scenario' in page.inner_text('#ra-results')
        page.click('#ra-foot-test');assert 'Held-out football evaluation' in page.inner_text('#ra-evaluation')
        page.select_option('#ra-module','f1');assert '5-second gap scenario' in page.inner_text('#ra-results')
        page.click('#ra-f1-test');assert 'Held-out F1 evaluation' in page.inner_text('#ra-evaluation')
        optional=os.environ.get('PUBLIC_INPUTS')
        if optional:
            d=Path(optional)
            page.locator('#ra-races').set_input_files(d/'f1-normalized.json')
            page.wait_for_function("document.getElementById('ra-f1-source').textContent.includes('24 races')")
            page.locator('#ra-telemetry').set_input_files(d/'telemetry.json')
            page.wait_for_function("document.getElementById('ra-telemetry-result').textContent.includes('282 km/h')")
            page.select_option('#ra-module','football')
            page.locator('#ra-csv').set_input_files(d/'football-normalized.csv')
            page.wait_for_function("document.getElementById('ra-football-source').textContent.includes('380 matches')")
        for width in [260,310,360,410]:
            page.set_viewport_size({'width':width,'height':850})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        assert not errors,errors
        assert all(r.startswith(url) or r.startswith('blob:') or r.startswith('data:') for r in requests),requests
        print('Actual Chromium UI: all four modules, board interactions, sports backtests, narrow layouts, online data imports (if supplied) and no external extension requests passed.')
        browser.close()
finally:server.shutdown()
