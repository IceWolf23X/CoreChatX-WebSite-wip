/** Verify the bundled catalog has field-level guidance independent of imported content. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const context = vm.createContext({ TextEncoder });
context.window = context;
for (const name of ['generated/config-files','editor/syntax','editor/model','editor/guidance']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../assets/js/'+name+'.js'),'utf8'),context);
}
const {CCX_Model:model,CCX_Guide:guide,COREX_CONFIG_FILES:{files}}=context;

// All catalog nodes must have meaningful help. Do not silently classify a missing caption as an extension.
test('guided settings cover every shipped scalar, list and map with exact file identity',()=>{
  assert.deepEqual(Object.keys(guide.files).sort(),Object.keys(files).sort());
  let count=0, scalars=0;
  for (const [id,file] of Object.entries(files)) {
    const doc=model.parse(file.content,file.format);
    assert.ok(guide.files[id][1].length>40);
    for(const node of [...doc.index.values()].slice(1)) {
      const field=guide.describe(id,node,doc);
      const label=id+' '+node.path.join('.');
      assert.notEqual(field.source,'extension',label);
      assert.ok(field.title.length>=3 && field.description.length>=28,label);
      if (field.options) {
        assert.ok(Object.hasOwn(field.options,node.value),label);
        for(const [caption,detail] of Object.values(field.options)) assert.ok(caption && detail.length>=12,label);
      }
      if (!node.children) scalars++;
      count++;
    }
  }
  assert.equal(count,904);
  assert.equal(scalars,694);
});

// Use exact typed paths, not just joined strings which can collide with extension keys.
test('unknown paths, shadowing keys and arbitrary imported comments are never trusted guidance',()=>{
  const id='paper/config.yml', original=model.parse(files[id].content,'yaml');
  const doc=model.parse('# invented help\n"deployment.mode": "fake"\n__proto__: false\ndeployment:\n  # invented help\n  mode: "STANDALONE"\n  other: 3','yaml');
  for (const key of [['deployment.mode'],['__proto__'],['deployment','other']]) {
    const node=doc.index.get(JSON.stringify(key));
    const info=guide.describe(id,node,original);
    assert.equal(info.source,'extension');
    assert.match(info.description,/config\.yml/);
    assert.equal(info.options,undefined);
    assert.doesNotMatch(info.description,/invented help/);
  }
  const known=guide.describe(id,doc.index.get('["deployment","mode"]'),original);
  assert.equal(known.options.PROXY[0],'Velocity network');
  assert.match(known.lifecycle,/Restart Paper/);
  assert.doesNotMatch(known.description,/invented help/);
});

// Topology setup must only change keys documented in the single-group network example.
test('proxy setup example keeps all unrelated bytes, gates and local settings intact',()=>{
  const doc=model.parse(files['paper/config.yml'].content,'yaml');
  const mode=model.change(doc,doc.index.get('["deployment","mode"]'),'string','PROXY');
  const connected=model.change(mode,mode.index.get('["deployment","network-features-allowed"]'),'boolean','true');
  assert.equal(connected.text,doc.text.replace('mode: "STANDALONE"','mode: "PROXY"')
    .replace('network-features-allowed: false','network-features-allowed: true'));
  const groups=model.parse(files['velocity/velocity-config.properties'].content,'properties');
  assert.equal(connected.index.get('["deployment","network-channel"]').value,groups.index.get('["network-channel"]').value);
});

// Document only the supported mapping families. Other extension properties stay unclassified.
test('Velocity mapping guidance distinguishes chat groups, advancement groups and credential references',()=>{
  const proxy='velocity/velocity-config.properties', service='generated/velocity-advancements.properties';
  const extra='backend-groups.survival=corechatx:survival\nbackend.lobby.group=corechatx:main\nbackend.lobby.token=\nother.key=blue\n';
  const doc=model.parse(extra,'properties');
  /** Read help against the shipped file, never against the extension itself. */
  function info(id,key){
    const base=model.parse(files[id].content,'properties');
    return guide.describe(id,doc.index.get(JSON.stringify([key])),base);
  }
  assert.equal(info(proxy,'backend-groups.survival').source,'mapping');
  assert.match(info(proxy,'backend-groups.survival').description,/multiple groups/);
  assert.match(info(service,'backend.lobby.group').description,/backend-groups.lobby/);
  assert.match(info(service,'backend.lobby.token').description,/unique reference/);
  assert.equal(info(service,'other.key').source,'extension');
  assert.equal(info(proxy,'backend.lobby.token').source,'extension');
  assert.equal(info(service,'backend-groups.survival').source,'extension');
});
