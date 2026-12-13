/* ChamCong V14.6 - Admin security/session monitor */
(()=>{'use strict';
const API='https://cham-cong-cloud-sync.phung11272.workers.dev',TK='CHAMCONG_AUTH_TOKEN_V143',UK='CHAMCONG_AUTH_USER_V143';
let panel,table,status,timer=null,baseline=null,busy=false;
const $=id=>document.getElementById(id);
function me(){try{return JSON.parse(sessionStorage.getItem(UK)||'null');}catch(_){return null;}}
function admin(){const u=me();return !!u&&u.role==='admin'&&!u.forcePasswordChange&&!!sessionStorage.getItem(TK);}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function localTime(v){if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?esc(v):d.toLocaleString('vi-VN');}
async function api(path){const r=await fetch(API+path,{headers:{Authorization:'Bearer '+sessionStorage.getItem(TK)},cache:'no-store'});const d=await r.json().catch(()=>({error:'Phản hồi máy chủ không hợp lệ'}));if(!r.ok)throw new Error(d.message||d.error||('HTTP '+r.status));return d;}
function init(){
 const style=document.createElement('style');style.textContent='#ccSecFab{border:0;border-radius:8px;padding:8px 12px;background:#9a3412;color:#fff;font-weight:700;cursor:pointer}#ccSecPanel{position:fixed;inset:0;z-index:100003;background:#0f172a99;display:flex;align-items:center;justify-content:center;padding:14px;font:14px/1.5 Segoe UI,Arial,sans-serif}#ccSecPanel[hidden]{display:none}#ccSecBox{width:min(900px,100%);max-height:92vh;overflow:auto;background:white;border-radius:16px;padding:18px;color:#0f172a}#ccSecBox h2{margin:0 0 8px}#ccSecBox button{border:0;border-radius:8px;padding:8px 12px;background:#334155;color:white;font-weight:700;cursor:pointer}#ccSecStatus{padding:10px;border-radius:8px;background:#f1f5f9;margin:10px 0}#ccSecTable{overflow:auto;border:1px solid #e2e8f0;border-radius:10px}#ccSecTable table{width:100%;border-collapse:collapse;font-size:13px}#ccSecTable th,#ccSecTable td{padding:9px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top}#ccSecTable th{background:#f8fafc}#ccSecAlert{display:none;padding:10px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:8px;margin:10px 0}';document.head.appendChild(style);
 const fab=document.createElement('button');fab.id='ccSecFab';fab.type='button';fab.textContent='🔔 Bảo mật';document.querySelector('.topbar-actions')?.appendChild(fab);
 panel=document.createElement('section');panel.id='ccSecPanel';panel.hidden=true;panel.innerHTML='<div id="ccSecBox"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><h2>🔐 Theo dõi bảo mật & thiết bị</h2><button id="ccSecClose" type="button">Đóng ✕</button></div><p>Theo dõi đăng nhập thành công trong 24 giờ và trạng thái hoạt động của các thiết bị.</p><div id="ccSecAlert"></div><div id="ccSecStatus" role="status">Đang tải…</div><h3>Đăng nhập gần đây</h3><div id="ccSecTable">Chưa tải.</div><p style="color:#64748b;font-size:12px">Tự làm mới mỗi 30 giây khi cửa sổ này đang mở. Thời gian hoạt động thiết bị được cập nhật tối đa mỗi 5 phút.</p></div>';document.body.appendChild(panel);
 table=$('ccSecTable');status=$('ccSecStatus');
 fab.onclick=()=>{if(!admin()){panel.hidden=false;status.textContent='Chỉ Admin đã đăng nhập và đổi mật khẩu lần đầu mới được xem thông tin bảo mật.';return;}panel.hidden=false;baseline=null;refresh();clearInterval(timer);timer=setInterval(refresh,30000);};
 $('ccSecClose').onclick=()=>{panel.hidden=true;clearInterval(timer);timer=null;};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!panel.hidden&&admin())refresh();});
 window.addEventListener('storage',()=>{if(!admin()){clearInterval(timer);timer=null;panel.hidden=true;}});
}
async function refresh(){
 if(busy||!admin())return;busy=true;
 try{
  const [a,s]=await Promise.all([api('/api/admin/login-alerts'),api('/api/admin/sessions')]);
  const alerts=a.alerts||[],sessions=s.sessions||[];
  const newest=alerts.length?Number(alerts[0].id):0;
  if(baseline!==null&&newest>baseline){
   const fresh=alerts.filter(x=>Number(x.id)>baseline);
   const names=fresh.map(x=>x.username||'tài khoản').join(', ');
   const msg='Phát hiện '+fresh.length+' lượt đăng nhập mới: '+names;
   const box=$('ccSecAlert');box.style.display='block';box.textContent='⚠️ '+msg;
   if('Notification'in window&&Notification.permission==='granted')new Notification('Chấm Công – đăng nhập mới',{body:msg});
  }
  if(baseline===null)baseline=newest;
  table.innerHTML='<table><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Thiết bị / IP</th></tr></thead><tbody>'+alerts.map(x=>'<tr><td>'+localTime(x.created_at)+'</td><td>'+esc(x.username||'—')+'</td><td>'+esc(x.detail||'Không có thông tin thiết bị')+'</td></tr>').join('')+'</tbody></table>';
  status.textContent='Đang có '+sessions.length+' phiên đăng nhập còn hạn. Cập nhật lúc '+new Date().toLocaleTimeString('vi-VN')+'.';
 }catch(e){status.textContent='Không tải được dữ liệu bảo mật: '+e.message;}
 finally{busy=false;}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();