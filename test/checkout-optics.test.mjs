import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeCheckoutLine} from '../src/checkoutOptics.js';

// Synthetic scan line containing 2503 | 1010. Use literal patterns rather
// than the asset generator so a shared encoding/decoding typo cannot pass.
const words=['101','0010011','0110001','0001101','0111101','01010','1100110','1110010','1100110','1110010','101'];
const line=bits=>('000000000'+bits+'000000000').replace(/./g,c=>c.repeat(4));
test('line reader handles either direction and fails closed on bad print',()=>{
  const good=line(words.join(''));
  assert.equal(decodeCheckoutLine(good),'25031010');
  assert.equal(decodeCheckoutLine([...good].reverse().join('')),'25031010');
  assert.equal(decodeCheckoutLine(line(words.with(9,'1100110').join(''))),null,'checksum');
  assert.equal(decodeCheckoutLine(line(words.with(5,'01110').join(''))),null,'center guard');
  assert.equal(decodeCheckoutLine(good.slice(33)),null,'quiet zone');
  assert.equal(decodeCheckoutLine(good.slice(0,100)+'?'+good.slice(101)),null,'occlusion');
});
