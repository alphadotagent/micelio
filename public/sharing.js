export async function shareCard(root,{name,title,date,qr,url,type='Hito de difusión',confirmed=false}){
 const img=new Image()
 img.src=qr;await img.decode()
 const c=document.createElement('canvas');c.width=1080;c.height=1920
 const g=c.getContext('2d'),dark='#103b34',mint='#d2f89d',paper='#fffdf2'
 function rect(x,y,w,h,color,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function label(s,x,y,size,col=dark,font='Arial',max=860){g.fillStyle=col;g.font=size+'px '+font;g.fillText(s,x,y,max)}
 function fit(s,y,width,limit,sz){
  let lines=[]
  for(;sz>25;sz-=2){
   g.font=sz+'px Georgia';lines=['']
   for(const word of s.split(/\s+/)){
    const line=(lines.at(-1)+' '+word).trim()
    if(g.measureText(line).width>width&&lines.at(-1))lines.push(word)
    else lines[lines.length-1]=line
   }
   if(lines.length<=limit&&lines.every(l=>g.measureText(l).width<=width))break
  }
  lines.forEach((l,i)=>label(l,110,y+i*sz*1.08,sz,dark,'Georgia',width))
 }
 rect(0,0,1080,1920,dark)
 g.lineWidth=3
 for(let i=0;i<12;i++){
  g.strokeStyle='#2c6356';g.beginPath();g.ellipse(975,160,470-i*16,110+i*10,-0.58,0,2*Math.PI);g.stroke()
 }
 label('MICELIO    /    ALPHA DOCERE',90,230,36,mint)
 rect(64,305,952,1320,paper,60)
 rect(108,375,864,78,mint,40)
 label(type.toUpperCase(),145,427,33)
 fit(name,600,855,2,108)
 rect(110,765,858,3,'#b5cbbb')
 fit(title,856,855,3,60)
 label(date,110,1105,41)
 if(confirmed)label('Confirmación por enlace',110,1170,36,'#157057')
 g.imageSmoothingEnabled=false;g.drawImage(img,104,1210,355,355)
 label('Escanea el QR',481,1360,53,dark,'Georgia',460)
 label('para consultar la firma',481,1430,34,dark,'Arial',455)
 label('y la vigencia actual.',481,1480,34)
 label('Una historia que puedes verificar.',86,1715,48,paper,'Georgia',914)
 const nameFile='Micelio-'+date.replace(/\D/g,'')+'.png'
 const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
 if(!blob)throw Error('PNG no disponible')
 const file=new File([blob],nameFile,{type:'image/png'})
 const button=(text,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=handler;return b}
 const download=(src,fileName)=>{const a=document.createElement('a');a.download=fileName;a.href=src;a.click()}
 const link=button('Copiar enlace',async()=>{try{await navigator.clipboard.writeText(url);link.textContent='Enlace copiado'}catch{prompt('Copia el enlace',url)}})
 const png=button('Descargar historia 9:16',()=>download(c.toDataURL('image/png'),nameFile))
 root.replaceChildren(link,png,button('Descargar QR',()=>download(qr,'Micelio-QR.png')))
 if(navigator.canShare?.({files:[file]}))root.append(button('Compartir imagen',async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')png.click()}}))
 const d=document.createElement('details'),s=document.createElement('summary')
 s.textContent='Vista previa de la historia';d.append(s,c);c.style.cssText='display:block;width:100%;max-width:310px;height:auto;margin:auto;border-radius:12px'
 root.append(d)
}
