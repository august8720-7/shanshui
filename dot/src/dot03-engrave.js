// A single press, multiple inscriptions. All glyphs, index positions,
// alignments, front/back and the atlas contract still belong to Park01.
import {rng} from './math.js'
export function engraved(g,x,y,text,index){
 const r=rng(320117+index)
 g.save()
 g.translate(x,y)
 g.beginPath();g.rect(0,0,512,128);g.clip()
 const line=(x0,y0,w,h,color,width)=>{
  g.strokeStyle=color;g.lineWidth=width;g.strokeRect(x0,y0,w,h)
 }
 const jade=g.createLinearGradient(0,0,35,128)
 jade.addColorStop(0,'#152b2a');jade.addColorStop(.39,'#284846')
 jade.addColorStop(.8,'#203f3d');jade.addColorStop(1,'#162f2f')
 g.fillStyle=jade;g.fillRect(0,0,512,128)
 for(let k=0;k<55;k++){
  const y=r(0,128)
  g.fillStyle=k%3===0?'rgba(9,22,18,.053)':'rgba(165,146,94,.023)'
  g.fillRect(r(-150,60),y,r(176,612),r(.3,1.2))
 }
 line(9,9,494,110,'#152625',7)
 line(9,9,494,110,'#977d4d',4.5)
 line(9,8.2,494,110,'#d4b274',2.3)
 line(15.5,15.5,481,97,'#b59f72',1.3)
 for(const i of [-1,1])for(const j of [-1,1]){
  g.save();g.translate(i<0?0:512,j<0?0:128);g.scale(-i,-j)
  g.beginPath();g.moveTo(15,40);g.lineTo(23,40);g.lineTo(23,27)
  g.lineTo(35,27);g.lineTo(35,34);g.lineTo(28,34);g.lineTo(28,15)
  g.strokeStyle='#b89b65';g.lineWidth=2;g.stroke()
  g.beginPath();g.arc(21,21,2.3,0,Math.PI*2);g.fillStyle='#ddc18a';g.fill()
  g.restore()
 }
 const n=text.length
 const pitch=Math.min(99,432/n),size=Math.floor(Math.min(81,pitch*.933))
 g.textAlign='center';g.textBaseline='middle'
 g.font='bold '+size+'px "Noto Serif CJK SC","Songti SC",STSong,serif'
 const foil=g.createLinearGradient(0,23,0,106)
 foil.addColorStop(0,'#f8e4a6');foil.addColorStop(.33,'#fff7cd')
 foil.addColorStop(.62,'#f5e8ba');foil.addColorStop(1,'#e5c281')
 for(let i=0;i<n;i++){
  const at=256+(i+.5-n*.5)*pitch
  const letter=text[i]
  g.fillStyle='#0b2120';g.fillText(letter,at+1.1,65.8,pitch-.5)
  g.fillStyle='#927445';g.fillText(letter,at+.49,64.96,pitch-.5)
  g.fillStyle=foil;g.fillText(letter,at,64,pitch-.5)
 }
 g.restore()
}
