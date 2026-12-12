/* Meilenstein client for Supabase. No external library: plain fetch to your own Supabase project. */
(function(){
var C=window.MS_CONFIG||{},A={on:!!(C.url&&C.key),profile:null,counts:{},mine:{},certs:[],tab:"si",adm:null},S=null;
window.MSAPP=A;
if(!A.on)return;
var $=function(i){return document.getElementById(i)};
var L={de:{si:"Anmelden",up:"Registrieren",out:"Abmelden",em:"E-Mail",pw:"Passwort (mindestens 8 Zeichen)",nk:"Künstlername (öffentlich, 3 bis 24 Zeichen)",ok:"Ich habe die Datenschutzhinweise gelesen.",go:"Weiter",x:"Schließen",conf:"Fast geschafft: Bestätige deine E-Mail über den Link, den wir dir geschickt haben.",bad:"Bitte Angaben prüfen.",av:"Avatar wählen",mc:"Deine Urkunden",nc:"Noch keine Urkunden. Du bekommst sie nach einer abgeschlossenen Challenge.",dl:"Herunterladen",del:"Konto löschen",dq:"Konto und alle Daten wirklich löschen? Das kann nicht rückgängig gemacht werden.",ad:"Admin",isu:"Urkunde ausstellen",lg:"Logbuch-Eintrag",pl:"Ort",kg:"kg (optional)",nt:"Notiz (optional)",ok2:"Gespeichert.",who:"Vorgemerkt",nick:"Künstlername",chl:"Challenge",dt:"Datum",dist:"Bezirk",sv:"Speichern",bk:"Backup herunterladen"},
en:{si:"Sign in",up:"Register",out:"Sign out",em:"Email",pw:"Password (at least 8 characters)",nk:"Artist name (public, 3 to 24 characters)",ok:"I have read the privacy notice.",go:"Continue",x:"Close",conf:"Almost there: confirm your email using the link we sent you.",bad:"Please check your details.",av:"Choose avatar",mc:"Your certificates",nc:"No certificates yet. You receive them after completing a challenge.",dl:"Download",del:"Delete account",dq:"Really delete your account and all data? This cannot be undone.",ad:"Admin",isu:"Issue certificate",lg:"Logbook entry",pl:"Place",kg:"kg (optional)",nt:"Note (optional)",ok2:"Saved.",who:"Saved spots",nick:"Artist name",chl:"Challenge",dt:"Date",dist:"District",sv:"Save",bk:"Download backup"}};
function T(){return L[window.lang||"de"]}
function save(){try{localStorage.setItem("ms_sess",JSON.stringify(S))}catch(e){}}
function setS(j){S={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Math.floor(Date.now()/1000)+(j.expires_in||3600),uid:j.user.id};save()}
async function http(path,o){o=o||{};var h={apikey:C.key,"Content-Type":"application/json",Authorization:"Bearer "+((S&&!o.anon)?S.access_token:C.key)};if(o.prefer)h.Prefer=o.prefer;
  var r=await fetch(C.url+path,{method:o.method||"GET",headers:h,body:o.body?JSON.stringify(o.body):undefined}),t=await r.text(),j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok)throw new Error((j&&(j.msg||j.message||j.error_description||j.error))||("HTTP "+r.status));return j}
async function api(path,o){if(S&&S.expires_at-60<Date.now()/1000){try{setS(await http("/auth/v1/token?grant_type=refresh_token",{method:"POST",anon:1,body:{refresh_token:S.refresh_token}}))}catch(e){S=null;save()}}return http(path,o)}
async function loadPublic(){
  try{var f=await http("/rest/v1/rpc/site_facts",{method:"POST",anon:1,body:{}});FACTS.members=f.members;FACTS.places=f.places;FACTS.kg=+f.kg;FACTS.asof=new Date().toLocaleDateString("de-DE")}catch(e){}
  try{var c=await http("/rest/v1/rpc/challenge_counts",{method:"POST",anon:1,body:{}});A.counts={};c.forEach(function(r){A.counts[r.challenge_id]=+r.n})}catch(e){}
  try{var l=await http("/rest/v1/log_entries?select=*&order=id.desc&limit=50",{anon:1});LOG.length=0;l.forEach(function(r){LOG.push({d:r.entry_date,place:r.place,district:r.district,kg:r.kg?+r.kg:0,note:r.note||""})});for(var i=0;i<12;i++)LC[i]=0;LOG.forEach(function(e){if(LC[e.district]!==undefined)LC[e.district]++})}catch(e){}
}
async function loadMine(){
  A.profile=null;A.mine={};A.certs=[];A.adm=null;
  if(S){try{var p=await api("/rest/v1/profiles?select=*&id=eq."+S.uid);A.profile=p[0]||null;
    (await api("/rest/v1/signups?select=challenge_id&user_id=eq."+S.uid)).forEach(function(r){A.mine[r.challenge_id]=true});
    A.certs=await api("/rest/v1/certificates?select=*&user_id=eq."+S.uid+"&order=created_at.desc");
    if(A.profile&&A.profile.is_admin){var su=await api("/rest/v1/signups?select=challenge_id,user_id"),pr=await api("/rest/v1/profiles?select=id,nickname"),nm={};pr.forEach(function(x){nm[x.id]=x.nickname});A.adm={};su.forEach(function(r){(A.adm[r.challenge_id]=A.adm[r.challenge_id]||[]).push(nm[r.user_id])})}
  }catch(e){}}
  joinedSet=A.mine;
}
A.toggle=async function(id){
  if(!S){A.open();window.render();return}
  try{if(A.mine[id]){await api("/rest/v1/signups?user_id=eq."+S.uid+"&challenge_id=eq."+id,{method:"DELETE"});delete A.mine[id]}
    else{await api("/rest/v1/signups",{method:"POST",body:{user_id:S.uid,challenge_id:id},prefer:"return=minimal"});A.mine[id]=true}
    await loadPublic()}catch(e){}
  window.render();
};
A.verify=async function(code,out){try{var r=await http("/rest/v1/rpc/verify_certificate",{method:"POST",anon:1,body:{p_code:code}});out.textContent=r.length?t("vok")+": "+r[0].nickname+" · "+CH[r[0].challenge_id-1].t+" · "+r[0].issued_on:t("vno")}catch(e){out.textContent=t("vno")}};
function certOpts(c){var g=MK[c.challenge_id]||[13.405,52.52],h=CH[c.challenge_id-1];return {style:h.s,chName:h.t,name:c.nickname,date:c.issued_on,coord:g[1].toFixed(4)+" N, "+g[0].toFixed(4)+" E · Berlin",serial:"Nº "+("000"+c.serial).slice(-4),code:c.code,signer:"Der Gründer",live:true,title:t("cT"),sub:t("cS"),dl:t("cD")}}
function draw(){
  var d=$("dlg"),x=T(),h='<button class="btn sec dx" data-a="close">'+x.x+'</button>';
  if(!S){h+='<h3>'+(A.tab==="up"?x.up:x.si)+'</h3><div class="row" style="justify-content:flex-start;margin:12px 0"><button class="chip" data-a="tab" data-v="si" aria-pressed="'+(A.tab!=="up")+'">'+x.si+'</button><button class="chip" data-a="tab" data-v="up" aria-pressed="'+(A.tab==="up")+'">'+x.up+'</button></div>'+
    (A.tab==="up"?'<label for="f_nk">'+x.nk+'</label><input class="input" id="f_nk" maxlength="24" autocomplete="nickname">':'')+
    '<label for="f_em">'+x.em+'</label><input class="input" id="f_em" type="email" autocomplete="email"><label for="f_pw">'+x.pw+'</label><input class="input" id="f_pw" type="password" autocomplete="'+(A.tab==="up"?'new-password':'current-password')+'">'+
    (A.tab==="up"?'<label class="ck"><input type="checkbox" id="f_ok"><span>'+x.ok+' <a href="/datenschutz.html" target="_blank" rel="noopener">Datenschutz</a></span></label>':'')+
    '<button class="btn" data-a="go">'+x.go+'</button><p id="f_msg" role="status" style="margin-top:10px"></p>';
  }else if(A.profile){
    h+='<h3>'+esc(A.profile.nickname)+'</h3><label>'+x.av+'</label><div class="avs">'+PERS.map(function(p,i){return '<button class="avb" data-a="avatar" data-v="'+i+'" aria-pressed="'+(i===A.profile.avatar)+'" aria-label="'+esc(p[0])+'">'+av(i,44)+'</button>'}).join("")+'</div>'+
    '<label>'+x.mc+'</label>'+(A.certs.length?A.certs.map(function(c,i){return '<div class="row" style="justify-content:space-between;margin:6px 0"><span>'+esc(CH[c.challenge_id-1].t)+' · Nº '+("000"+c.serial).slice(-4)+'</span><button class="btn sec" style="height:30px;line-height:30px;padding:0 12px" data-a="cert" data-v="'+i+'">'+x.dl+'</button></div>'}).join(""):'<p style="color:var(--mu);font-size:14px">'+x.nc+'</p>');
    if(A.profile.is_admin){h+='<h3 class="lh" style="margin-top:24px">'+x.ad+'</h3><label>'+x.who+'</label><div style="font-size:13px;color:var(--mu)">'+CH.map(function(c){return '<div>'+esc(c.t)+': '+((A.adm&&A.adm[c.id])||[]).map(esc).join(", ")+'</div>'}).join("")+'</div>'+
      '<label>'+x.isu+'</label><input class="input" id="a_nk" placeholder="'+x.nick+'"><select class="input" id="a_ch">'+CH.map(function(c){return '<option value="'+c.id+'">'+esc(c.t)+'</option>'}).join("")+'</select><input class="input" id="a_dt" value="'+new Date().toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit",year:"numeric"})+'"><button class="btn" data-a="issue">'+x.isu+'</button><p id="a_msg" role="status" style="font-size:13px"></p>'+
      '<label>'+x.lg+'</label><input class="input" id="l_pl" placeholder="'+x.pl+'"><select class="input" id="l_di">'+DS.map(function(q,i){return '<option value="'+i+'">'+esc(q[0])+'</option>'}).join("")+'</select><input class="input" id="l_kg" placeholder="'+x.kg+'" inputmode="decimal"><input class="input" id="l_nt" placeholder="'+x.nt+'"><button class="btn" data-a="log">'+x.sv+'</button><p id="l_msg" role="status" style="font-size:13px"></p><button class="btn sec" data-a="backup" style="margin-top:12px">'+x.bk+'</button>'}
    h+='<div class="row" style="justify-content:space-between;margin-top:24px"><button class="btn sec" data-a="out">'+x.out+'</button><button class="btn sec" data-a="del">'+x.del+'</button></div>';
  }
  d.innerHTML=h;
}
function paint(){var b=$("acct");if(!b)return;b.style.display="inline-block";b.innerHTML=(S&&A.profile)?av(A.profile.avatar,22)+' <span>'+esc(A.profile.nickname)+'</span>':T().si}
async function after(){await loadMine();await loadPublic();paint();draw();window.render()}
A.open=function(){draw();var d=$("dlg");if(!d.open)d.showModal()};
$("acct").addEventListener("click",A.open);
$("dlg").addEventListener("click",async function(e){
  var b=e.target.closest("[data-a]");if(!b)return;var a=b.dataset.a,v=b.dataset.v,x=T(),d=$("dlg");
  try{
  if(a==="close")d.close();
  else if(a==="tab"){A.tab=v;draw()}
  else if(a==="go"){var m=$("f_msg"),em=$("f_em").value.trim(),pw=$("f_pw").value;m.textContent="…";
    if(A.tab==="up"){var nk=$("f_nk").value.trim();if(!/^[\p{L}\p{N} ._-]{3,24}$/u.test(nk)||pw.length<8||!$("f_ok").checked){m.textContent=x.bad;return}
      var j=await http("/auth/v1/signup",{method:"POST",anon:1,body:{email:em,password:pw,data:{nickname:nk}}});if(j.access_token)setS(j);else{m.textContent=x.conf;return}}
    else setS(await http("/auth/v1/token?grant_type=password",{method:"POST",anon:1,body:{email:em,password:pw}}));
    await after()}
  else if(a==="out"){try{await api("/auth/v1/logout",{method:"POST"})}catch(e){}S=null;save();await after()}
  else if(a==="avatar"){await api("/rest/v1/profiles?id=eq."+S.uid,{method:"PATCH",body:{avatar:+v},prefer:"return=minimal"});A.profile.avatar=+v;paint();draw()}
  else if(a==="cert"){Cert.png(certOpts(A.certs[+v]),function(bl){var l=document.createElement("a");l.href=URL.createObjectURL(bl);l.download="meilenstein-"+A.certs[+v].code+".png";l.click()})}
  else if(a==="del"){if(confirm(x.dq)){await api("/rest/v1/rpc/delete_my_account",{method:"POST",body:{}});S=null;save();d.close();await after()}}
  else if(a==="issue"){var r=await api("/rest/v1/rpc/issue_certificate",{method:"POST",body:{p_nickname:$("a_nk").value.trim(),p_challenge:+$("a_ch").value,p_date:$("a_dt").value.trim()}});$("a_msg").textContent=x.ok2+" "+r.code+" · Nº "+r.serial}
  else if(a==="backup"){var o={},ks=["profiles","signups","certificates","log_entries"];for(var q=0;q<ks.length;q++)o[ks[q]]=await api("/rest/v1/"+ks[q]+"?select=*");var bl=new Blob([JSON.stringify(o,null,1)],{type:"application/json"}),lk=document.createElement("a");lk.href=URL.createObjectURL(bl);lk.download="meilenstein-backup-"+new Date().toISOString().slice(0,10)+".json";lk.click()}
  else if(a==="log"){await api("/rest/v1/log_entries",{method:"POST",body:{entry_date:new Date().toLocaleDateString("de-DE"),place:$("l_pl").value.trim(),district:+$("l_di").value,kg:$("l_kg").value?+$("l_kg").value.replace(",","."):null,note:$("l_nt").value.trim()||null},prefer:"return=minimal"});await loadPublic();window.render();$("l_msg").textContent=x.ok2}
  }catch(err){var mm=$("f_msg")||$("a_msg")||$("l_msg");if(mm)mm.textContent=err.message}
});
var _r=window.render;window.render=function(){_r();paint()};
try{S=JSON.parse(localStorage.getItem("ms_sess")||"null")}catch(e){S=null}
T0();function T0(){T_()}function T_(){var jn=window.T;if(jn){jn.de.jn="Vormerken speichert in deinem Konto.";jn.en.jn="Saving your spot is stored in your account."}}
(async function(){await loadMine();await loadPublic();paint();window.render()})();
})();
