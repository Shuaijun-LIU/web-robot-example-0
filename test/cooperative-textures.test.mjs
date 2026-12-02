import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {installCooperativeTextures} from '../src/cooperativeTextures.js';

test('hardware finishes are opt-in, limited to fixture geoms and reversible',()=>{
  const m={geom_matid:[0,0],geom_dataid:[-1,-1],geom_group:[1,0],mat_roughness:[.63],mat_metallic:[.27]};
  const scene=new THREE.Scene();
  const parts=[0,1].map(g=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial());
    mesh.userData.geomID=g;scene.add(mesh);return mesh;
  });
  installCooperativeTextures(scene,m).dispose();
  assert.deepEqual(parts.map(p=>p.material.metalness),[0,0]);
  const installed=installCooperativeTextures(scene,m,true);
  assert.deepEqual(parts.map(p=>[p.material.roughness,p.material.metalness]),[[.63,.27],[1,0]]);
  installed.dispose();
  assert.deepEqual(parts.map(p=>[p.material.roughness,p.material.metalness]),[[1,0],[1,0]]);
  for(const p of parts){p.geometry.dispose();p.material.dispose();}
});

test('pantry veneer preserves geometry and uses a consistent physical grain scale',()=>{
  const m={nmat:1,geom_matid:[0],geom_dataid:[-1],geom_group:[1],mat_roughness:[.59],mat_metallic:[0],
    mat_texid:[-1,0],tex_width:[1],tex_height:[1],tex_nchannel:[3],tex_adr:[0],tex_data:Uint8Array.of(140,113,85)};
  const g=new THREE.BoxGeometry(.34,.17,.012),material=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(g,material),scene=new THREE.Scene();
  mesh.userData.geomID=0;scene.add(mesh);const applied=installCooperativeTextures(scene,m,true,true);
  assert.equal(applied.count,1);assert.equal(mesh.material.map.wrapS,THREE.RepeatWrapping);
  const uv=mesh.geometry.attributes.uv,n=mesh.geometry.attributes.normal,top=[];
  for(let i=0;i<uv.count;i++)if(n.getZ(i)>.5)top.push([uv.getX(i),uv.getY(i)]);
  const span=j=>Math.max(...top.map(p=>p[j]))-Math.min(...top.map(p=>p[j]));
  assert.ok(Math.abs(span(0)-.5)<1e-6&&Math.abs(span(1)-1)<1e-6);
  applied.dispose();assert.equal(mesh.geometry,g);assert.equal(mesh.material,material);g.dispose();material.dispose();
});

test('source texture and per-face UV seams reach the rendered mesh and clean up',()=>{
  const m={nmat:1,geom_matid:[0],geom_dataid:[0],mat_texid:[-1,0,-1,-1,-1,-1,-1,-1,-1,-1],
    mesh_faceadr:[0],mesh_facenum:[2],mesh_facetexcoord:[0,1,2,3,2,1],mesh_texcoordadr:[0],
    mesh_texcoord:[0,0,1,0,0,1,.2,.3],tex_width:[1],tex_height:[1],tex_nchannel:[3],tex_adr:[0],tex_data:new Uint8Array([120,40,20])};
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1,1,0],3));geometry.setIndex([0,1,2,3,2,1]);
  const material=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(geometry,material),scene=new THREE.Scene();
  mesh.userData.geomID=0;scene.add(mesh);
  const installed=installCooperativeTextures(scene,m);
  assert.equal(installed.count,1);
  assert.deepEqual(Array.from(mesh.material.map.image.data),[120,40,20,255]);
  assert.equal(mesh.geometry.getAttribute('uv').count,6);
  assert.ok(Math.abs(mesh.geometry.getAttribute('uv').getX(3)-.2)<1e-6);
  assert.deepEqual(Array.from(mesh.geometry.getAttribute('position').array).slice(9,12),[1,1,0]);
  installed.dispose();assert.equal(mesh.geometry,geometry);assert.equal(mesh.material,material);
});
