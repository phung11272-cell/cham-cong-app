/* ChamCong V14.3 - account login bridge for Cloud Sync V2 */
(()=>{'use strict';
const WORKER='https://cham-cong-cloud-sync.phung11272.workers.dev';
const TOKEN_KEY='CHAMCONG_AUTH_TOKEN_V143', USER_KEY='CHAMCONG_AUTH_USER_V143';
const originalFetch=window.fetch.bind(window);
// Storage may be blocked by browser privacy settings; keep a per-tab fallback so the login UI still initializes.
const memoryStore=Object.create(null);
const store={getItem(k){try{return window.sessionStorage.getItem(k);}catch(_){return Object.prototype.hasOwnProperty.call(memoryStore,k)?memoryStore[k]:null;}},setItem(k,v){try{window.sessionStorage.setItem(k,v);}catch(_){memoryStore[k]=String(v);}},removeItem(k){try{window.sessionStorage.removeItem(k);}catch(_){}delete memoryStore[k];}};
let authRequired=true, user=null, panel, statusNode, busy=false;
const token=()=>store.getItem(TOKEN_KEY)||'';
const save=(t,u)=>{store.setItem(TOKEN_KEY,t);store.setItem(USER_KEY,JSON.stringify(u));user=u;renderUser();};
const clear=()=>{store.removeItem(TOKEN_KEY);store.removeItem(USER_KEY);user=null;renderUser();};
try{user=JSON.parse(store.getItem(USER_KEY)||'null');}catch(_){user=null;}
function el(id){return document.getElementById(id);}
function say(s,bad=false){if(statusNode){statusNode.textContent=s;statusNode.style.color=bad?'#991b1b':'#334155';statusNode.style.background=bad?'#fee2e2':'#f1f5f9';}}
function syncProgress(p,label){const box=el('ccAuthSyncBox'),bar=el('ccAuthSyncBar'),txt=el('ccAuthSyncText'),title=el('ccAuthSyncTitle');if(!box)return;box.classList.add('active');if(bar)bar.style.width=Math.max(0,Math.min(100,p))+'%';if(txt)txt.textContent=Math.round(p)+'% · '+label;if(title)title.textContent=p>=100?'✓ Đã tải và xác minh dữ liệu Cloud':'☁ Đang tải dữ liệu mới nhất từ Cloud…';}
window.CHAMCONG_AUTH_SYNC_PROGRESS=syncProgress;
function renderUser(){const n=el('ccAuthUser');if(n)n.textContent=user?('Đăng nhập: '+user.username+' · '+(user.role==='admin'?'ADMIN':user.role==='user'?'USER · NHẬP LIỆU':'VIEWER')):'Chưa đăng nhập';}
function show(force=false){panel.hidden=false;panel.dataset.required=force?'1':'0';const hasSession=!!(token()&&user);el('ccAuthLoginBox').hidden=hasSession;el('ccAuthPasswordBox').hidden=!(hasSession&&user.forcePasswordChange);el('ccAuthAccountBox').hidden=!(hasSession&&!user.forcePasswordChange);if(force&&!hasSession)say('Máy chủ đã bật bảo mật. Vui lòng đăng nhập để tiếp tục đồng bộ.',true);}
function hide(){if(user&&user.forcePasswordChange){say('Bạn phải đổi mật khẩu lần đầu trước khi đóng bước xác thực.',true);return;}if(authRequired&&!token()){say('Cần đăng nhập để đồng bộ dữ liệu.',true);return;}panel.hidden=true;}
function makeUI(){
const css=document.createElement('style');css.textContent='#ccAuthFab{border:0;border-radius:8px;padding:8px 12px;background:#334155;color:#fff;font-weight:700;cursor:pointer}#ccAuthPanel{position:fixed;inset:0;z-index:100001;pointer-events:auto;isolation:isolate;background:#0f172a88;display:flex;align-items:center;justify-content:center;padding:16px;font:14px/1.5 Segoe UI,Arial,sans-serif}#ccAuthPanel[hidden]{display:none}#ccAuthCard{position:relative;z-index:1;pointer-events:auto;width:min(420px,100%);background:#fff;border-radius:16px;padding:20px;box-shadow:0 20px 60px #0004;color:#0f172a}#ccAuthCard h3{margin:0 0 8px;font-size:20px}#ccAuthCard p{color:#64748b;margin:5px 0 12px}#ccAuthCard label{display:block;font-weight:700;margin:10px 0 4px}#ccAuthCard input{width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}#ccAuthCard button{border:0;border-radius:8px;padding:10px 13px;background:#1d4ed8;color:#fff;font-weight:700;cursor:pointer;margin:10px 6px 0 0}#ccAuthCard button.secondary{background:#e2e8f0;color:#0f172a}#ccAuthStatus{padding:10px;border-radius:8px;background:#f1f5f9;margin-top:12px;overflow-wrap:anywhere}#ccAuthSyncBox{display:none;margin-top:12px;padding:11px;border:1px solid #bfdbfe;border-radius:10px;background:#eff6ff}#ccAuthSyncBox.active{display:block}#ccAuthSyncTitle{font-weight:800;color:#1e40af}#ccAuthSyncTrack{height:10px;background:#dbeafe;border-radius:99px;overflow:hidden;margin-top:9px}#ccAuthSyncBar{height:100%;width:0;background:#2563eb;border-radius:99px;transition:width .25s ease}#ccAuthSyncText{font-size:12px;color:#1e3a8a;margin-top:6px}#ccAuthWait{font-size:12px;color:#475569;margin-top:7px}#ccAuthUser{font-weight:700;color:#0f766e;margin:8px 0}';
document.head.appendChild(css);
const fab=document.createElement('button');fab.id='ccAuthFab';fab.type='button';fab.textContent='👤 Tài khoản';
const toolbar=document.querySelector('.topbar-actions');if(toolbar)toolbar.appendChild(fab);else document.body.appendChild(fab);
panel=document.createElement('section');panel.id='ccAuthPanel';panel.hidden=true;panel.style.setProperty('position','fixed','important');panel.style.setProperty('inset','0','important');panel.style.setProperty('z-index','2147483647','important');panel.style.setProperty('pointer-events','auto','important');panel.innerHTML='<div id="ccAuthCard"><h3>🔐 Tài khoản Chấm Công</h3><p>Đăng nhập theo quyền Admin, User hoặc Viewer. Mật khẩu không được lưu trên thiết bị.</p><div id="ccAuthUser">Chưa đăng nhập</div><div id="ccAuthLoginBox"><label for="ccAuthUsername">Tên đăng nhập</label><input id="ccAuthUsername" autocomplete="username" maxlength="80"><label for="ccAuthPassword">Mật khẩu</label><input id="ccAuthPassword" type="password" autocomplete="current-password" maxlength="128"><button id="ccAuthLogin" type="button">Đăng nhập</button></div><div id="ccAuthPasswordBox" hidden><b>🔑 Cần đổi mật khẩu lần đầu</b><label for="ccAuthCurrent">Mật khẩu hiện tại</label><input id="ccAuthCurrent" type="password" autocomplete="current-password"><label for="ccAuthNew">Mật khẩu mới (ít nhất 12 ký tự)</label><input id="ccAuthNew" type="password" autocomplete="new-password"><label for="ccAuthNew2">Nhập lại mật khẩu mới</label><input id="ccAuthNew2" type="password" autocomplete="new-password"><button id="ccAuthChange" type="button">Đổi mật khẩu</button></div><div id="ccAuthAccountBox" hidden><p style="margin:8px 0;color:#475569">Phiên đăng nhập đã được xác minh. Bấm nút bên dưới để tải dữ liệu Cloud mới nhất.</p><button id="ccAuthContinue" type="button">☁ Tải dữ liệu và vào ứng dụng</button><button id="ccAuthShowPassword" class="secondary" type="button">🔑 Đổi mật khẩu của tôi</button><button id="ccAuthLogout" class="secondary" type="button">Đăng xuất</button></div><div id="ccAuthStatus" role="status">Đang kiểm tra trạng thái bảo mật…</div><div id="ccAuthSyncBox" aria-live="polite"><div id="ccAuthSyncTitle">☁ Đang tải dữ liệu mới nhất từ Cloud…</div><div id="ccAuthSyncTrack"><div id="ccAuthSyncBar"></div></div><div id="ccAuthSyncText">0% · Đang chuẩn bị kết nối</div><div id="ccAuthWait">Vui lòng chờ, không đóng trang hoặc tải lại ứng dụng cho đến khi hoàn tất.</div></div><div style="display:flex;justify-content:flex-end"><button id="ccAuthClose" class="secondary" type="button">Đóng</button></div></div>';
document.body.appendChild(panel);panel.querySelectorAll('*').forEach(node=>node.style.setProperty('pointer-events','auto','important'));panel.querySelectorAll('input').forEach(input=>{input.style.setProperty('user-select','text','important');input.style.setProperty('-webkit-user-select','text','important');input.style.setProperty('pointer-events','auto','important');input.style.setProperty('position','relative','important');input.style.setProperty('z-index','2147483647','important');input.disabled=false;input.readOnly=false;});statusNode=el('ccAuthStatus');renderUser();
fab.onclick=()=>show(false);el('ccAuthClose').onclick=hide;el('ccAuthUsername').addEventListener('click',e=>{e.stopPropagation();});el('ccAuthPassword').addEventListener('click',e=>{e.stopPropagation();});
el('ccAuthLogin').onclick=login;el('ccAuthContinue').onclick=continueLogin;el('ccAuthChange').onclick=changePassword;el('ccAuthLogout').onclick=logout;el('ccAuthShowPassword').onclick=()=>{el('ccAuthAccountBox').hidden=true;el('ccAuthPasswordBox').hidden=false;el('ccAuthCurrent').value='';el('ccAuthNew').value='';el('ccAuthNew2').value='';say('Nhập mật khẩu hiện tại và mật khẩu mới (ít nhất 12 ký tự).');};
document.documentElement.classList.add('cc-auth-ui-ready');
}
async function raw(path,method='GET',body=null,bearer=true){const headers={};if(body!==null)headers['Content-Type']='application/json';if(bearer&&token())headers.Authorization='Bearer '+token();const r=await originalFetch(WORKER+path,{method,headers,body:body===null?undefined:JSON.stringify(body),cache:'no-store'});const d=await r.json().catch(()=>({error:'Phản hồi máy chủ không hợp lệ.'}));if(!r.ok){const e=new Error(d.message||d.error||('HTTP '+r.status));e.status=r.status;throw e;}return d;}
async function login(){if(busy)return;busy=true;try{say('Đang xác thực…');const d=await raw('/api/auth/login','POST',{username:el('ccAuthUsername').value.trim(),password:el('ccAuthPassword').value,deviceLabel:(navigator.userAgent||'Browser').slice(0,70)},false);save(d.token,d.user);el('ccAuthPassword').value='';if(d.user.forcePasswordChange){document.documentElement.classList.remove('cc-authenticated');show(true);say('Đăng nhập lần đầu: vui lòng đổi mật khẩu tạm thời.');}else{document.documentElement.classList.add('cc-authenticated');say('Đăng nhập thành công. Đang tải dữ liệu mới nhất…');syncProgress(1,'Đang kết nối máy chủ Cloud');await finishLogin();}}catch(e){document.documentElement.classList.remove('cc-authenticated');show(true);say(e.message,true);}finally{busy=false;}}
async function finishLogin(){
 if(user&&user.forcePasswordChange){show(true);return false;}
 show(true);
 syncProgress(1,'Đang kết nối máy chủ Cloud');
 say('Đã xác thực. Đang tải dữ liệu mới nhất từ Cloud…');
 const pull=window.CHAMCONG_SYNC_AFTER_LOGIN;
 if(typeof pull!=='function')throw new Error('Không tìm thấy bộ đồng bộ Cloud của ứng dụng.');
 const result=await pull();
 if(!result||!result.ok){
  document.documentElement.classList.remove('cc-authenticated');
  show(true);
  throw new Error((result&&result.error)||'Chưa tải và xác minh được dữ liệu Cloud. Vui lòng thử lại.');
 }
 syncProgress(98,'Đã tải Cloud. Đang dựng dashboard…');
 if(typeof window.CHAMCONG_RENDER_AFTER_CLOUD_SYNC!=='function')throw new Error('Không tìm thấy bộ nạp dữ liệu sau đồng bộ.');
 await window.CHAMCONG_RENDER_AFTER_CLOUD_SYNC();
 syncProgress(100,'Hoàn tất. Dữ liệu đã sẵn sàng');
 say('Đăng nhập và tải dữ liệu thành công.');
 if(el('ccAuthSyncBox'))el('ccAuthSyncBox').classList.remove('active');
 panel.hidden=true;
 return true;
}
async function continueLogin(){
 if(busy)return;busy=true;
 try{
  document.documentElement.classList.add('cc-authenticated');
  await finishLogin();
 }catch(e){
  document.documentElement.classList.remove('cc-authenticated');
  show(true);say(e.message,true);
 }finally{busy=false;}
}
async function changePassword(){const a=el('ccAuthNew').value,b=el('ccAuthNew2').value;if(a.length<12)return say('Mật khẩu mới phải có ít nhất 12 ký tự.',true);if(a!==b)return say('Hai mật khẩu mới không khớp.',true);try{await raw('/api/auth/password','POST',{currentPassword:el('ccAuthCurrent').value,newPassword:a});user.forcePasswordChange=false;store.setItem(USER_KEY,JSON.stringify(user));el('ccAuthPasswordBox').hidden=true;el('ccAuthAccountBox').hidden=false;document.documentElement.classList.add('cc-authenticated');say('Đổi mật khẩu thành công.');await finishLogin();}catch(e){say(e.message,true);}}
async function logout(){try{if(token())await raw('/api/auth/logout','POST',{});}catch(_){}clear();document.documentElement.classList.remove('cc-authenticated');show(true);say(authRequired?'Đã đăng xuất. Cần đăng nhập để tiếp tục.':'Đã đăng xuất.');}
async function initialize(){
 makeUI();
 document.documentElement.classList.remove('cc-authenticated');
 // Không chặn màn hình đăng nhập bằng /api/status: API trạng thái chỉ dùng để hiển thị,
 // còn endpoint này có thể bị treo/CORS và khiến người dùng không vào được form.
 authRequired=true;
 if(!token()){
  clear();
  show(true);
  say('Vui lòng nhập tài khoản và mật khẩu để đăng nhập.');
  return;
 }
 show(true);
 say('Đang xác minh phiên đăng nhập…');
 try{
  const me=await raw('/api/auth/me');
  user=me.user;
  store.setItem(USER_KEY,JSON.stringify(user));
  renderUser();
  if(user.forcePasswordChange){
   show(true);
   say('Tài khoản cần đổi mật khẩu lần đầu.',true);
   return;
  }
  // Không tự kéo dữ liệu khi vừa mở trang, kể cả token phiên còn hiệu lực.
  // Người dùng chủ động bấm "Tải dữ liệu và vào ứng dụng".
  document.documentElement.classList.remove('cc-authenticated');
  show(true);
  say('Đã xác minh phiên đăng nhập. Bấm "Tải dữ liệu và vào ứng dụng" để tải Cloud.');
 }catch(e){
  clear();
  document.documentElement.classList.remove('cc-authenticated');
  show(true);
  say('Phiên đăng nhập không còn hợp lệ: '+e.message+'. Vui lòng đăng nhập lại.',true);
 }
}
const wrappedFetch=async(input,init={})=>{
let url='';try{url=typeof input==='string'?input:input.url;}catch(_){}
if(url.startsWith(WORKER+'/api/sync')&&token()){const h=new Headers(init.headers||(input instanceof Request?input.headers:undefined));h.set('Authorization','Bearer '+token());init={...init,headers:h};}
const response=await originalFetch(input,init);
if(url.startsWith(WORKER+'/api/sync')&&response.status===401&&authRequired){show(true);say('Phiên đăng nhập hết hạn hoặc chưa đăng nhập. Hãy đăng nhập lại.',true);}
if(url.startsWith(WORKER+'/api/sync')&&response.status===403&&authRequired){say('Tài khoản này không có quyền ghi dữ liệu lên máy chủ.',true);}
return response;
};
window.fetch=wrappedFetch;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();
})();