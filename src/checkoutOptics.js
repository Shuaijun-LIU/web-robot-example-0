// EAN-8 line reader. '?' means a ray first hit something other than
// paper or ink. A checksum alone is not enough: require guards and margins.
const digits=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
export function decodeCheckoutLine(samples){
  const lo=samples.indexOf('1'),hi=samples.lastIndexOf('1')+1,pitch=(hi-lo)/67,q=Math.round(5*pitch);
  if(lo<0||pitch<2||lo<q||hi+q>samples.length||samples.slice(lo-q,lo)!=='0'.repeat(q)||samples.slice(hi,hi+q)!=='0'.repeat(q)||samples.slice(lo,hi).includes('?'))return null;
  const bits=Array.from({length:67},(_,i)=>samples[lo+Math.floor((i+.5)*pitch)]).join('');
  for(const s of [bits,Array.from(bits).reverse().join('')]){
    if(!s.startsWith('101')||s.slice(31,36)!=='01010'||!s.endsWith('101'))continue;
    const code=[];
    for(const offset of [3,36])for(let i=0;i<4;i++){
      const word=s.slice(offset+i*7,offset+(i+1)*7);
      code.push(digits.indexOf(offset===3?word:word.replace(/[01]/g,c=>c==='1'?'0':'1')));
    }
    if(!code.includes(-1)&&code.reduce((sum,v,i)=>sum+v*(i%2?1:3),0)%10===0)return code.join('');
  }
  return null;
}

export function readCheckoutLabel(mj,m,d,g,body){
  const id=body(g.scanner),i=id*9,R=d.xmat,p=d.xpos;
  const rotate=(a,k)=>R[i+3*k]*a[0]+R[i+3*k+1]*a[1]+R[i+3*k+2]*a[2];
  const ink=mj.mj_name2id(m,mj.mjtObj.mjOBJ_MATERIAL.value,'pantry_ink');
  const paper=mj.mj_name2id(m,mj.mjtObj.mjOBJ_MATERIAL.value,'pantry_paper');
  if(ink<0||paper<0)return null;
  // mj_ray consumes views in WASM memory, including the byte-valued geom
  // group mask. Ignore invisible collision proxies and the reader's own body.
  const o=new mj.DoubleBuffer(3),v=new mj.DoubleBuffer(3),mask=new mj.IntBuffer(2),h=new mj.IntBuffer(1);
  try{
    const O=o.GetView(),V=v.GetView(),H=h.GetView(),M=new Uint8Array(mask.GetView().buffer,mask.GetView().byteOffset,6);
    M.set([1,1,1,0,1,1]);const axis=[0,1,2].map(k=>rotate(g.axis,k));
    O.set([0,1,2].map(k=>p[id*3+k]+rotate(g.origin,k)));
    let samples='';
    for(let j=0;j<385;j++){
      const slope=-.46+.92*j/384,len=Math.hypot(1,slope);
      for(let k=0;k<3;k++)V[k]=(axis[k]+slope*R[i+3*k])/len;
      const t=mj.mj_ray(m,d,O,V,M,1,id,H),mat=t>0&&t<.11?m.geom_matid[H[0]]:-1;
      samples+=mat===ink?'1':mat===paper?'0':'?';
    }
    return decodeCheckoutLine(samples);
  }finally{o.delete();v.delete();mask.delete();h.delete();}
}
