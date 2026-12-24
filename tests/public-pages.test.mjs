import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';
const { publicPath } = createRequire(import.meta.url)('../assets/js/utils.js');
const read = file => readFile(new URL('../'+file,import.meta.url),'utf8');

test('legacy routes map to directory URLs, preserving headings and release tags',()=>{
  assert.equal(publicPath('#/docs/paper/chat-yml~purpose'),'/docs/paper/chat-yml/#purpose');
  assert.equal(publicPath('#/docs'),'/docs/overview/');
  assert.equal(publicPath('#/releases/v1%2Fbeta'),'/releases/#/releases/v1%2Fbeta');
  assert.equal(publicPath('#/setup'),'/#setup');
  assert.equal(publicPath('#/docs/../../private'),'#/docs/../../private');
});

test('each public route has independent initial HTML and crawlable links',async()=>{
  const context = vm.createContext({window:{}});
  for(const name of ['site-config','landing-content','docs-content']){
    vm.runInContext(await read('assets/js/data/'+name+'.js'),context);
  }
  const {COREX_SITE,COREX_DOCS,COREX_LANDING} = context.window;
  const paths=['','privacy.html','releases/','features/','docs/overview/','docs/instructions/',
    ...COREX_DOCS.articles.map(a=>'docs/'+a.id+'/'),
    ...COREX_LANDING.showcase.features.map(f=>'features/'+f.slug+'/')];
  const base=COREX_SITE.links.official;
  const urls=[...(await read('sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(urls.sort(),paths.map(p=>base+p).sort());
  const titles=new Set(), descriptions=new Set(), pages=new Map();
  for(const p of paths){
    const html=await read(p.endsWith('.html')?p:p+'index.html');
    pages.set('/'+p,html);
    assert.equal((html.match(/<h1\b/g)||[]).length,1,p);
    assert.equal((html.match(/rel="canonical"/g)||[]).length,1,p);
    assert.ok(html.includes('rel="canonical" href="'+base+p+'"'),p);
    const title=html.match(/<title>(.+?)<\/title>/)?.[1];
    const desc=html.match(/name="description" content="([^"]+)"/)?.[1];
    assert.ok(title && !titles.has(title),p);
    assert.ok(desc && !descriptions.has(desc),p);
    titles.add(title);
    descriptions.add(desc);
    assert.ok(html.includes('property="og:url" content="'+base+p+'"'),p);
    assert.ok(html.includes('name="twitter:card"'),p);
    const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    assert.equal(schema.url,base+p);
    assert.doesNotMatch(html,/<img[^>]+\ssrc="[^"]+\.gif"/i);
    if(p.startsWith('docs/')) assert.ok(html.includes('<article')||html.includes('<ul>'),p);
  }
  for(const [from,html] of pages){
    for(const [,href] of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)){
      const {pathname,hash,origin}=new URL(href,new URL(from,base));
      if(origin!==new URL(base).origin || ['/reference.html','/index.html'].includes(pathname)) continue;
      assert.ok(pages.has(pathname),from+' → '+href);
      if(hash)assert.ok(pages.get(pathname).includes('id="'+hash.slice(1)+'"'),from+' → '+href);
    }
  }
  assert.match(await read('reference.html'),/name="robots" content="noindex,follow"/);
});
