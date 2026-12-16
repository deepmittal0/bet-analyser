"""Optional integration test. Requires Playwright for Python and local Chromium."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import csv
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as temp, sync_playwright() as playwright:
    folder = Path(temp) / 'extension'
    with ZipFile(root / 'downloads/Bet-Analyser-Chrome.zip') as z:
        z.extractall(folder)
    browser = playwright.chromium.launch_persistent_context(
        str(Path(temp) / 'profile'), executable_path=shutil.which('chromium'),
        headless=True, channel='chromium', ignore_default_args=['--disable-extensions'], args=[
            f'--disable-extensions-except={folder}', f'--load-extension={folder}',
            '--disable-background-networking'])
    try:
        worker = browser.service_workers[0] if browser.service_workers else browser.wait_for_event('serviceworker',timeout=10000)
        page = browser.new_page()
        errors = []
        page.set_default_timeout(5000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') else None)
        page.set_viewport_size({'width':360,'height':840})
        page.goto(worker.url.replace('worker.js','index.html'))
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert page.locator('#game option').count() == 32, errors
        assert '50.00%' in page.inner_text('#game-result')
        fits()
        page.fill('#lookup','dragon tower')
        page.click('#catalog button')
        assert 'Dragon Tower' in page.inner_text('#game-result')
        page.select_option('#game','dice')
        page.click('#compare')
        assert page.locator('#report tbody tr').count() == 6, errors
        assert '49.99%' in page.inner_text('#report')
        for width in (260,310,360,410):
            page.set_viewport_size({'width':width,'height':850})
            fits()
        with page.expect_download() as export:
            page.click('#export-scores')
        with open(export.value.path()) as file:
            assert len(list(csv.DictReader(file))) == 600
        page.click('#save-test')
        page.wait_for_selector('#save-test:text-is("Saved")')
        page.select_option('#scenario','cases')
        assert page.is_hidden('#report-card')
        page.click('#run-tests')
        assert '95.10%' in page.inner_text('#report')
        page.select_option('#scenario','history')
        page.fill('#sequence','bad')
        page.click('#run-tests')
        assert page.is_disabled('#export-scores') and page.is_visible('#report .error')
        page.fill('#sequence','W'*100)
        page.click('#run-tests')
        assert 'N/A' in page.inner_text('#report')
        page.select_option('#scenario','pattern')
        page.click('#run-tests')
        assert '100.00%' in page.inner_text('#report tbody tr:last-child')
        page.click('[data-view="sport"]')
        page.click('#backtest')
        assert '100 scored' in page.inner_text('#backtest-result')
        page.reload()
        page.click('[data-view="notes"]')
        page.wait_for_selector('#entries >> text=Dice')
        page.click('#entries button')
        page.wait_for_selector('#entries >> text=No saved')
        assert not errors, errors
        print('Packaged extension passed in Chromium',browser.browser.version if browser.browser else '')
    finally:
        browser.close()
