import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root='public/assets/franka-egg-sorting/';
const read=name=>readFileSync(root+name,'utf8');

test('sourced shell atlas does not move any triangle of the physical egg',()=>{
  const source=read('assets/egg.obj').split('\n'),shell=read('assets/egg-shell.obj').split('\n');
  for(const prefix of ['v ','f ']){
    const a=source.filter(l=>l.startsWith(prefix)),b=shell.filter(l=>l.startsWith(prefix));
    assert.deepEqual(prefix==='v '?b:b.map(l=>l.replace(/\/\d+/g,'')),a);
  }
  const uv=shell.filter(l=>l.startsWith('vt ')),uvCount=uv.length;
  assert.ok(uvCount>4000);
  for(const l of shell.filter(l=>l.startsWith('f ')))for(const word of l.slice(2).split(' ')){
    const t=Number(word.split('/')[1]);assert.ok(t>=1&&t<=uvCount);
  }
  const xml=read('scene.xml');
  for(let i=0;i<16;i++){
    assert.match(xml,new RegExp(`name="egg_${i}_shell"[^>]*group="3"`));
    assert.match(xml,new RegExp(`name="pack_egg${i}"[^>]*group="2"[^>]*mass="0"[^>]*contype="0"[^>]*conaffinity="0"`));
  }
});
