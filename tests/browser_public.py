"""Test a local Pages artifact. Optional fixture directory contains original GIFs and chart SVGs."""
from pathlib import Path
from urllib.parse import urlparse
import argparse
import re
import shutil
from playwright.sync_api import sync_playwright, expect

def run(base, media):
    prefix=urlparse(base).path
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which('chromium') or None)
        page = browser.new_page(reduced_motion='reduce', viewport={'width':390,'height':844})
        errors, requests = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('request', lambda r: requests.append(r.url))
        page.on('response', lambda r: errors.append(r.url) if r.url.startswith(base) and r.status>=400 else None)
        if media:
            def fixture(route):
                name = Path(urlparse(route.request.url).path).name.replace('-chart.svg','.svg')
                route.fulfill(path=media/name)
            page.route('https://raw.githubusercontent.com/IceWolf23X/CoreX-Badges/main/gifs/CoreChatX/Loops/1x/*.gif', fixture)
            page.route('https://icewolf23x.github.io/CoreX-Badges/corechatx/*-chart.svg', fixture)
        page.route('https://api.github.com/**', lambda route: route.abort())
        def visit(path):
            page.goto(base+path,wait_until='domcontentloaded')
            expect(page.locator('h1')).to_have_count(1)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), path
            assert not errors, errors
        visit('/')
        page.locator('[data-chart]').first.scroll_into_view_if_needed()
        page.wait_for_function('document.querySelectorAll("[data-chart]").length===2 && [...document.querySelectorAll("[data-chart]")].every(i=>i.naturalWidth>0)')
        for panel in page.locator('.chart-panel').all():
            button = panel.locator('button')
            button.click()
            page.wait_for_function('e=>e.scrollWidth>e.clientWidth && e.scrollLeft>0', arg=panel.locator('.chart-scroll').element_handle(), timeout=3000)
            button.click()
            assert panel.locator('.chart-scroll').evaluate('e=>e.scrollWidth===e.clientWidth')
        page.locator('[data-menu-toggle]').click()
        page.locator('#header-nav [data-nav=features]').click()
        expect(page).to_have_url(base+'/features/')
        features=page.locator('.showcase-grid a').evaluate_all('els=>els.map(e=>e.pathname)')
        assert len(set(features))==8
        for path in features:
            requests.clear()
            assert path.startswith(prefix+'/features/')
            visit(path[len(prefix):])
            expect(page.locator('#header-nav [data-nav=features]')).to_have_attribute('href',prefix+'/features/')
            assert not any(url.endswith('.gif') for url in requests)
            page.wait_for_function('document.querySelector("#demo-image").naturalWidth===1056')
            page.locator('[data-play-demo]').click()
            page.wait_for_function('document.querySelector("#demo-image").src.endsWith(".gif") && document.querySelector("#demo-image").naturalWidth===1056')
            page.locator('[data-play-demo]').click()
            expect(page.locator('#demo-image')).to_have_attribute('src',re.compile(r'\.webp$'))
            page.set_viewport_size({'width':1440,'height':900})
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.set_viewport_size({'width':390,'height':844})
        page.locator('[data-theme-toggle]').click()
        visit('/docs/overview/')
        expect(page.locator('html')).to_have_attribute('data-theme','dark')
        page.keyboard.press('Control+k')
        page.locator('#search-input').fill('discord-images.enabled')
        expect(page.locator('.search-result').first).to_have_attribute('href',re.compile('^'+re.escape(prefix)+'/docs/paper/chatitems-yml/'))
        page.keyboard.press('Enter')
        expect(page.locator('#article-title')).to_have_text('chatitems.yml')
        page.goto(base+'/configuration.html#4-2-chat-yml')
        expect(page).to_have_url(base+'/docs/paper/chat-yml/')
        page.goto(base+'/#/docs/paper/chat-yml~purpose')
        expect(page).to_have_url(base+'/docs/paper/chat-yml/#purpose')
        expect(page.locator('#purpose')).to_be_visible()
        visit('/releases/')
        expect(page.locator('.release-file').first).to_be_visible()
        page.unroute_all()
        page.set_viewport_size({'width':1440,'height':900})
        visit('/docs/instructions/')
        articles=page.evaluate('COREX_DOCS.articles.map(a=>[a.id,a.title])')
        for key,title in articles:
            visit('/docs/'+key+'/')
            expect(page.locator('#article-title')).to_have_text(title)
        assert not errors, errors
        print('PASS',len(features),'demos, charts, navigation, downloads,',len(articles),'articles')
        browser.close()

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('base')
    parser.add_argument('--media', type=Path)
    args=parser.parse_args()
    run(args.base.rstrip('/'),args.media)
