"""Ideal line-scan reader. Decode observations, not body IDs or phase names."""
import numpy as np

DIGITS=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011']
SKUS={'tea_box':'25031010','coffee_box':'25031027'}
def checksum(s):return (10-sum(int(x)*(3 if i%2==0 else 1) for i,x in enumerate(s[:7]))%10)%10
def bits(s):
    assert int(s[-1])==checksum(s)
    return '101'+''.join(DIGITS[int(c)] for c in s[:4])+'01010'+''.join(DIGITS[int(c)].translate(str.maketrans('01','10')) for c in s[4:])+'101'

def decode(samples):
    lo=samples.find('1');hi=samples.rfind('1')+1
    if lo<0:return None
    pitch=(hi-lo)/67;q=round(5*pitch)
    if pitch<2 or lo<q or hi+q>len(samples) or samples[lo-q:lo]!='0'*q or samples[hi:hi+q]!='0'*q or '?' in samples[lo:hi]:return None
    seq=''.join(samples[lo+int((i+.5)*pitch)] for i in range(67))
    for s in (seq,seq[::-1]):
        if s[:3]!='101' or s[31:36]!='01010' or s[-3:]!='101':continue
        left=[s[i:i+7] for i in range(3,31,7)]
        right=[s[i:i+7].translate(str.maketrans('01','10')) for i in range(36,64,7)]
        if any(x not in DIGITS for x in left+right):continue
        result=''.join(str(DIGITS.index(x)) for x in left+right)
        if checksum(result)==int(result[-1]):return result
    return None

def read(w,g):
    import mujoco
    pos,rot=w.pose(g['scanner']);origin=pos+rot@np.array(g['origin'])
    mats={w.m.material('pantry_ink').id:'1',w.m.material('pantry_paper').id:'0'}
    mask=np.array([1,1,1,0,1,1],dtype=np.uint8);hit=np.array([-1],dtype=np.int32);s=[]
    axis=rot@np.array(g['axis']);side=rot[:,0]
    for slope in np.linspace(-.46,.46,385):
        v=axis+slope*side;v/=np.linalg.norm(v)
        distance=mujoco.mj_ray(w.m,w.d,origin,v,mask,1,w.m.body(g['scanner']).id,hit)
        s.append(mats.get(w.m.geom_matid[hit[0]],'?') if 0<distance<.11 else '?')
    return decode(''.join(s))
