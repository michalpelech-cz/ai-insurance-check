/** @schema 2.11 */
const count=Math.floor(pencil.width/9)
return Array.from({length:count},(_,i)=>({type:"rectangle",x:i*pencil.width/count+2,y:0,width:5,height:1,fill:"#0D3B2C44"}))