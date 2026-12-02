import * as THREE from 'three';

// Scoped adapter: upstream GeomBuilder renders RGB but drops texture maps and
// UV seams. Keep its exact mesh coordinates/body transforms; add only shading.
export function installCooperativeTextures(scene,m,fixtureFinishes=false,pantryMaterials=false,packing) {
  const restores=[],textures=new Map();let count=0;
  scene.traverse(mesh=>{
    const g=mesh.userData.geomID;
    if(!mesh.isMesh||!Number.isInteger(g))return;
    const mat=m.geom_matid[g],id=m.geom_dataid[g];
    if(packing&&(!packing.finishes.has(mat)||m.geom_group[g]===3))return;
    // Relay fixture primitives carry their finish in MJCF. The default
    // geometry builder imports the base colour only.
    const fixture=!!packing||(fixtureFinishes && mat>=0 && m.geom_group[g]===1 && (id<0||pantryMaterials));
    if(fixture){
      const surface=mesh.material;
      const {roughness,metalness}=surface;
      surface.roughness=m.mat_roughness[mat];
      surface.metalness=m.mat_metallic[mat];
      restores.push(()=>{surface.roughness=roughness;surface.metalness=metalness;});
    }
    const fibre=packing?.pulp.has(mat);
    const board=fibre||(pantryMaterials&&fixture&&id<0&&mesh.geometry.type==='BoxGeometry');
    if(mat<0||(!board&&id<0)||!m.mat_texid)return;
    const stride=m.mat_texid.length/m.nmat,tex=m.mat_texid[mat*stride+1];
    if(!(tex>=0)||(!board&&m.mesh_texcoordadr[id]<0))return;
    if(!textures.has(tex)){
      const width=m.tex_width[tex],height=m.tex_height[tex],channels=m.tex_nchannel[tex],start=m.tex_adr[tex];
      const pixels=new Uint8Array(width*height*4);
      for(let i=0;i<width*height;i++){
        for(let c=0;c<3;c++)pixels[i*4+c]=m.tex_data[start+i*channels+Math.min(c,channels-1)];
        pixels[i*4+3]=channels===4?m.tex_data[start+i*channels+3]:255;
      }
      const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
      texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.LinearFilter;
      texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
      textures.set(tex,texture);
    }
    const originalGeometry=mesh.geometry,originalMaterial=mesh.material;
    const geometry=originalGeometry.index?originalGeometry.toNonIndexed():originalGeometry.clone();
    if(board){
      // Metric UVs keep the grain at one scale across the board and its edges.
      const pos=geometry.attributes.position,n=geometry.attributes.normal,uv=[];
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
        const top=Math.abs(n.getZ(i))>.5,side=Math.abs(n.getX(i))>.5;
        const period=fibre ? .035 : .34;
        uv.push(.5+(top?y:z)/period,.5+(side?y:x)/period);
      }
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      textures.get(tex).wrapS=textures.get(tex).wrapT=THREE.RepeatWrapping;
    }else{
      const uv=new Float32Array(m.mesh_facenum[id]*6),face=m.mesh_faceadr[id]*3,adr=m.mesh_texcoordadr[id];
      for(let i=0;i<uv.length/2;i++){
        const t=adr+m.mesh_facetexcoord[face+i];
        uv[i*2]=m.mesh_texcoord[t*2];uv[i*2+1]=m.mesh_texcoord[t*2+1];
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      if(pantryMaterials && m.mesh_facenormal && m.mesh_normalnum[id]!==m.mesh_vertnum[id]){
        // Restore independent normal indices for the panel moulding and the
        // ends of its handle. Averaging across a hard edge dents the flat face.
        const normals=new Float32Array(uv.length/2*3),start=m.mesh_normaladr[id];
        for(let i=0;i<normals.length/3;i++){
          const n=3*(start+m.mesh_facenormal[face+i]);normals.set(m.mesh_normal.subarray(n,n+3),3*i);
        }
        geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));
      }
    }
    const material=originalMaterial.clone();material.map=textures.get(tex);
    if(!fixture){material.roughness=.65;material.metalness=.08;}
    mesh.geometry=geometry;mesh.material=material;count++;
    restores.push(()=>{mesh.geometry=originalGeometry;mesh.material=originalMaterial;geometry.dispose();material.dispose();});
  });
  return {count,dispose(){for(const restore of restores)restore();for(const texture of textures.values())texture.dispose();}};
}
