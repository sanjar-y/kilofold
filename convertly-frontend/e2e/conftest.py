import os, subprocess, time, urllib.request
import pytest
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(__file__)
PORT = os.environ.get('E2E_PORT', '4173')
BASE = f'http://localhost:{PORT}'
BROWSER = os.environ.get('E2E_BROWSER', 'chromium')


@pytest.fixture(scope='session')
def server():
    proc = subprocess.Popen(['node', os.path.join(HERE, 'serve.mjs')], env={**os.environ, 'PORT': PORT}, stdout=subprocess.PIPE)
    for _ in range(50):
        try:
            urllib.request.urlopen(BASE, timeout=1)
            break
        except Exception:
            time.sleep(0.1)
    yield BASE
    proc.terminate()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        b = getattr(p, BROWSER).launch()
        yield b
        b.close()


@pytest.fixture
def page(browser, server):
    ctx = browser.new_context(accept_downloads=True, viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.problems = []
    pg.on('pageerror', lambda e: pg.problems.append(f'pageerror: {e}'))
    pg.on('console', lambda m: m.type == 'error' and pg.problems.append(f'console: {m.text}'))
    yield pg
    ctx.close()


def fixture(name):
    return os.path.join(HERE, 'fixtures', name)
