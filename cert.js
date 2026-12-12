/* Meilenstein: engraved certificate renderer (shared by the site preview and the private atelier). */
(function(g){
var ST={jugendstil:{bg:"#0f2420",ink:"#e8f0e0",acc:"#c9a05a",b:"#52b788"},bauhaus:{bg:"#17191c",ink:"#f3f4f1",acc:"#e76f51",b:"#d4a373"},holzschnitt:{bg:"#11160f",ink:"#e9eedc",acc:"#8fbf7f",b:"#d4a373"},artdeco:{bg:"#0e1520",ink:"#f0e6cf",acc:"#d4af6a",b:"#7aa6c9"},plakat:{bg:"#1d1510",ink:"#f1e6d0",acc:"#e0a070",b:"#a3b18a"}};
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})}
function ros(cx,cy,R,col){var o='<g fill="none" stroke="'+col+'" stroke-width=".5" opacity=".6">';for(var k=0;k<18;k++)o+='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+R+'" ry="'+(R*0.3).toFixed(1)+'" transform="rotate('+k*10+' '+cx+' '+cy+')"/>';return o+'<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'"/><circle cx="'+cx+'" cy="'+cy+'" r="'+(R*0.3).toFixed(1)+'"/></g>'}
function band(x0,y0,len,col,vert){var o="";for(var j=0;j<3;j++){var d="";for(var x=0;x<=len;x+=4){var w=4*Math.sin(x/40*6.283+j*2.1);d+=(x?"L":"M")+(vert?(x0+w).toFixed(1)+" "+(y0+x):(x0+x)+" "+(y0+w).toFixed(1))}o+='<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width=".6" opacity=".5"/>'}return o}
function frame(k,a,bg){
  if(k==="jugendstil")return '<rect x="14" y="14" width="772" height="532" rx="34" fill="none" stroke="'+a+'" stroke-width="3"/><rect x="24" y="24" width="752" height="512" rx="26" fill="none" stroke="'+a+'" stroke-width=".8" opacity=".6"/>';
  if(k==="bauhaus")return '<rect x="20" y="20" width="760" height="520" fill="none" stroke="#f3f4f1" stroke-width="1.2"/><rect x="20" y="20" width="12" height="520" fill="'+a+'"/>';
  if(k==="holzschnitt")return '<rect x="14" y="14" width="772" height="532" fill="none" stroke="#e9eedc" stroke-width="6"/><rect x="28" y="28" width="744" height="504" fill="none" stroke="'+a+'" stroke-width="1.5" stroke-dasharray="14 5"/>';
  if(k==="artdeco")return '<path d="M32 12H768L788 32V528L768 548H32L12 528V32z" fill="none" stroke="'+a+'" stroke-width="2.4"/><path d="M44 24H756L776 44V516L756 536H44L24 516V44z" fill="none" stroke="'+a+'" stroke-width=".8" opacity=".7"/>';
  return '<rect x="16" y="16" width="768" height="528" fill="none" stroke="#f1e6d0" stroke-width="2"/><rect x="26" y="26" width="748" height="508" fill="none" stroke="'+a+'" stroke-width=".8"/><rect x="16" y="16" width="768" height="12" fill="'+a+'" opacity=".6"/><rect x="16" y="532" width="768" height="12" fill="'+a+'" opacity=".6"/>';
}
function scene(k,a,b,bg){
  var o="",i,x;
  if(k==="jugendstil"){for(i=0;i<7;i++)o+='<path d="M0 '+(14+i*9)+'q13 -8 26 0'+'t26 0'.repeat(19)+'" fill="none" stroke="'+(i%2?a:b)+'" stroke-width="1" opacity=".85"/>';o+='<circle cx="260" cy="26" r="13" fill="none" stroke="'+a+'"/><g fill="none" stroke="'+b+'"><path id="rd" d="M20 76Q14 40 30 8M40 76Q36 46 52 20"/></g><g fill="none" stroke="'+b+'" transform="translate(520 0) scale(-1 1)"><path d="M20 76Q14 40 30 8M40 76Q36 46 52 20"/></g>'}
  else if(k==="artdeco"){o+='<path d="M0 26H520M30 76L252 26M490 76L268 26" fill="none" stroke="'+a+'"/><path d="M260 76V26" stroke="'+a+'" stroke-dasharray="6 5"/><path d="M242 26A18 18 0 0 1 278 26z" fill="'+a+'" opacity=".8"/>';for(i=0;i<9;i++){var an=(-170+i*20)*Math.PI/180;o+='<path d="M'+(260+22*Math.cos(an)).toFixed(1)+' '+(26+22*Math.sin(an)).toFixed(1)+'L'+(260+40*Math.cos(an)).toFixed(1)+' '+(26+40*Math.sin(an)).toFixed(1)+'" stroke="'+b+'"/>'}}
  else if(k==="bauhaus"){for(i=0;i<8;i++)o+='<ellipse cx="'+(40+i*62)+'" cy="'+(i%2?30:50)+'" rx="7" ry="11" fill="'+a+'" opacity=".85"/><circle cx="'+(40+i*62)+'" cy="'+((i%2?30:50)-16)+'" r="3" fill="'+b+'"/>';o+='<circle cx="470" cy="38" r="30" fill="none" stroke="'+b+'" stroke-width="2" opacity=".6"/><path d="M0 76L40 40 80 76z" fill="'+b+'" opacity=".35"/>'}
  else if(k==="holzschnitt"){for(i=0;i<11;i++){x=25+i*47;var h=34+((i*7)%3)*9;o+='<path d="M'+(x-13)+' 72L'+x+' '+(72-h)+'L'+(x+13)+' 72zM'+x+' '+(72-h)+'V74M'+(x-7)+' 66L'+(x-1)+' '+(72-h+16)+'M'+(x+7)+' 66L'+(x+1)+' '+(72-h+16)+'" fill="none" stroke="'+a+'" stroke-width="1.1"/>'}o+='<path d="M0 74H520" stroke="'+b+'"/>'}
  else{for(var r=0;r<5;r++)for(var c=0;c<15;c++)o+='<rect x="'+(c*40-(r%2?20:0))+'" y="'+(r*15+1)+'" width="39" height="14" fill="none" stroke="'+b+'" stroke-width=".7"/>';o+='<path d="M196 76V42A64 64 0 0 1 324 42V76z" fill="'+bg+'" stroke="'+a+'"/><circle cx="260" cy="50" r="13" fill="'+a+'" opacity=".85"/><path d="M200 76H320" stroke="'+a+'"/>'}
  return '<clipPath id="scc"><rect width="520" height="76"/></clipPath><g clip-path="url(#scc)">'+o+'</g>';
}
function seal(cx,cy,a,bg){var o='<g transform="translate('+cx+' '+cy+')"><path d="M-16 26l-12 36 14-8 8 10 8-34z" fill="'+a+'" opacity=".75"/><path d="M16 26l12 36-14-8-8 10-8-34z" fill="'+a+'" opacity=".55"/>';for(var k=0;k<24;k++){var an=k*15*Math.PI/180;o+='<circle cx="'+(33*Math.cos(an)).toFixed(1)+'" cy="'+(33*Math.sin(an)).toFixed(1)+'" r="5.5" fill="'+a+'"/>'}return o+'<circle r="33" fill="'+a+'"/><circle r="26" fill="none" stroke="'+bg+'" stroke-width="1.2" stroke-dasharray="2 3"/><text y="10" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="30" fill="'+bg+'">M</text></g>'}
function svg(o){
  var st=ST[o.style]||ST.jugendstil,a=st.acc,F='font-family="Georgia,serif" text-anchor="middle" ',m="";
  for(var i=0;i<14;i++)m+="MEILENSTEIN · BERLIN · ";
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="1600" height="1120"><rect width="800" height="560" fill="'+st.bg+'"/>'+
  band(110,40,580,a)+band(110,520,580,a)+band(38,110,340,a,1)+band(762,110,340,a,1)+
  ros(62,62,40,a)+ros(738,62,40,a)+ros(62,498,40,a)+ros(738,498,40,a)+frame(o.style,a,st.bg)+
  '<text x="70" y="21" font-family="Georgia,serif" font-size="4.5" letter-spacing="1" fill="'+a+'" opacity=".55">'+m+'</text><text x="70" y="552" font-family="Georgia,serif" font-size="4.5" letter-spacing="1" fill="'+a+'" opacity=".55">'+m+'</text>'+
  '<text x="400" y="118" '+F+'font-style="italic" font-size="46" fill="'+st.ink+'">'+esc(o.title)+'</text><text x="400" y="148" '+F+'font-size="14" fill="'+st.ink+'" opacity=".7">'+esc(o.sub)+'</text>'+
  '<text x="400" y="190" '+F+'font-size="28" fill="'+a+'">'+esc(o.chName)+'</text>'+
  '<g transform="translate(140 214)"><rect x="-6" y="-6" width="532" height="88" fill="none" stroke="'+a+'" stroke-width=".8" opacity=".7"/>'+scene(o.style,a,st.b,st.bg)+'</g>'+
  '<text x="400" y="346" '+F+'font-style="italic" font-size="40" fill="'+st.ink+'">'+esc(o.name)+'</text>'+
  '<text x="400" y="392" '+F+'font-size="13" fill="'+st.ink+'" opacity=".75">'+esc(o.dl)+' '+esc(o.date)+'</text><text x="400" y="411" '+F+'font-size="11" fill="'+st.ink+'" opacity=".55">'+esc(o.coord)+'</text>'+
  '<path d="M110 466H270" stroke="'+a+'" stroke-width=".8"/><text x="190" y="484" '+F+'font-style="italic" font-size="12" fill="'+st.ink+'" opacity=".7">'+esc(o.signer||"")+'</text>'+
  '<text x="400" y="506" '+F+'font-size="12" letter-spacing="2" fill="'+a+'">'+esc(o.serial)+' · '+esc(o.code)+'</text>'+seal(660,448,a,st.bg)+
  (o.live?'':'<text x="400" y="300" transform="rotate(-14 400 280)" '+F+'font-size="84" fill="'+st.ink+'" opacity=".08">VORSCHAU</text><text x="400" y="536" '+F+'font-size="11" fill="'+st.ink+'" opacity=".7" letter-spacing="3">'+esc(o.prev||"")+'</text>')+'</svg>';
}
function png(o,cb){var img=new Image();img.onload=function(){var cv=document.createElement("canvas");cv.width=1600;cv.height=1120;cv.getContext("2d").drawImage(img,0,0,1600,1120);cv.toBlob(cb,"image/png")};img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg(o))}
g.Cert={svg:svg,png:png};
})(window);
