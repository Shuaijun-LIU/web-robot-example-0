// A fixed plate reports the force transmitted through its mounting site.
// Samples are physics ticks, never render frames or nominal product weights.
export class PantryScale {
  constructor(m,sensor){
    if(!Number.isInteger(sensor)||sensor<0||m.sensor_dim[sensor]!==3)throw new Error('Missing three-axis platter sensor');
    this.z=m.sensor_adr[sensor]+2;this.factor=1000/Math.abs(m.opt.gravity[2]);this.tare=null;
    this.window=new Float64Array(1+Math.round(.2/m.opt.timestep));this.count=0;this.next=0;this.last=-Infinity;
    this.alpha=-Math.expm1(-m.opt.timestep/.05);this.filtered=null;
  }
  sample(d){
    if(d.time===this.last)return;
    const grams=d.sensordata[this.z]*this.factor;
    this.filtered=this.filtered===null?grams:this.filtered+this.alpha*(grams-this.filtered);
    this.last=d.time;this.window[this.next]=this.filtered;
    this.next=(this.next+1)%this.window.length;this.count=Math.min(this.count+1,this.window.length);
  }
  reading(){
    let sum=0,lo=Infinity,hi=-Infinity;
    for(let i=0;i<this.count;i++){const x=this.window[i];sum+=x;lo=Math.min(lo,x);hi=Math.max(hi,x);}
    const grossGrams=sum/this.count;
    return {grossGrams,netGrams:this.tare===null?null:grossGrams-this.tare,stable:this.count===this.window.length&&hi-lo<=2};
  }
}
