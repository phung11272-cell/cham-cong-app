/* ChamCong V14.5 - Viewer read-only UI guard.
   Server-side authorization remains authoritative; this script is defense in depth. */
(()=>{'use strict';
const USER_KEY='CHAMCONG_AUTH_USER_V143';
const STYLE_ID='ccViewerReadonlyStyle';
const BANNER_ID='ccViewerReadonlyBanner';
let active=false, observer=null;
const MUTATION_WORDS=/(^|\b)(lưu|ghi dữ liệu|xóa|xoá|sửa|chỉnh sửa|thêm mới|thêm|tạo mới|nhập dữ liệu|nhập file|import|upload|tải lên|cập nhật|xác nhận|hủy|huỷ|delete|remove|edit|save|update|create|submit|write)(\b|$)/i;
const SAFE_WORDS=/(xem|lọc|tìm kiếm|tìm|search|filter|chi tiết|đóng|mở|quay lại|trước|sau|next|previous|refresh|làm mới|tải lại|export|xuất|in|print|phiên bản|tài khoản|đăng xuất|đồng bộ|sync)/i;
function user(){try{return JSON.parse(sessionStorage.getItem(USER_KEY)||'null');}catch(_){return null;}}
function isViewer(){const u=user();return !!u&&String(u.role||'').toLowerCase()==='viewer'&&!u.forcePasswordChange;}
function textOf(el){return [el.innerText,el.textContent,el.value,el.getAttribute('aria-label'),el.title,el.id,el.name,el.getAttribute('onclick'),el.getAttribute('data-action')].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();}
function isMutation(el){
 if(!el||!(el instanceof Element))return false;
 if(el.closest('#ccAuthPanel,#ccAdminPanel'))return false;
 const s=textOf(el);
 if(SAFE_WORDS.test(s)&&!MUTATION_WORDS.test(s))return false;
 if(MUTATION_WORDS.test(s))return true;
 const form=el.closest('form');
 if(form&&MUTATION_WORDS.test([form.id,form.className,form.getAttribute('onsubmit'),form.getAttribute('action')].join(' ')))return true;
 return false;
}
function setBlocked(el){
 if(!(el instanceof Element)||el.closest('#ccAuthPanel,#ccAdminPanel'))return;
 if(!isMutation(el))return;
 if(el.dataset.ccViewerBlocked==='1')return;
 el.dataset.ccViewerBlocked='1';
 el.setAttribute('aria-disabled','true');
 el.title=(el.title?el.title+' · ':'')+'Tài khoản Viewer chỉ được xem dữ liệu.';
 if('disabled' in el)el.disabled=true;
 el.classList.add('cc-viewer-blocked');
}
function scan(root=document){
 root.querySelectorAll?.('button,input[type="button"],input[type="submit"],a,[role="button"],[onclick]').forEach(setBlocked);
 root.querySelectorAll?.('form').forEach(form=>{
   if(MUTATION_WORDS.test([form.id,form.className,form.getAttribute('onsubmit'),form.getAttribute('action')].join(' '))){
     form.querySelectorAll('input,select,textarea,button').forEach(el=>{if(!el.closest('#ccAuthPanel,#ccAdminPanel')){el.disabled=true;el.setAttribute('aria-disabled','true');}});
   }
 });
}
function banner(){
 if(document.getElementById(BANNER_ID))return;
 const n=document.createElement('div');n.id=BANNER_ID;
 n.innerHTML='👁️ <b>CHẾ ĐỘ VIEWER – CHỈ XEM</b><span> Bạn có thể xem, tìm kiếm, lọc và xuất báo cáo. Không thể chỉnh sửa dữ liệu.</span>';
 (document.querySelector('.topbar')||document.body).prepend(n);
}
function apply(){
 const now=isViewer();
 if(now===active)return;
 active=now;
 if(now){
  const css=document.createElement('style');css.id=STYLE_ID;css.textContent='#'+BANNER_ID+'{position:sticky;top:0;z-index:99990;padding:9px 14px;background:#fff7ed;border:1px solid #fdba74;color:#9a3412;border-radius:8px;margin:6px 10px;font:13px/1.5 Segoe UI,Arial,sans-serif}#'+BANNER_ID+' b{font-weight:800}.cc-viewer-blocked{opacity:.42!important;cursor:not-allowed!important;filter:grayscale(.55)}';document.head.appendChild(css);
  banner();scan();
  if(!observer){observer=new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){setBlocked(n);scan(n);}})));observer.observe(document.body,{childList:true,subtree:true});}
 }else{
  document.getElementById(BANNER_ID)?.remove();document.getElementById(STYLE_ID)?.remove();
  document.querySelectorAll('[data-cc-viewer-blocked="1"]').forEach(el=>{el.disabled=false;el.removeAttribute('aria-disabled');el.removeAttribute('data-cc-viewer-blocked');el.classList.remove('cc-viewer-blocked');});
  observer?.disconnect();observer=null;
 }
}
document.addEventListener('click',e=>{if(!active)return;const target=e.target.closest('button,input[type="button"],input[type="submit"],a,[role="button"],[onclick]');if(target&&isMutation(target)){e.preventDefault();e.stopImmediatePropagation();alert('Tài khoản Viewer chỉ có quyền xem. Vui lòng đăng nhập bằng Admin nếu cần chỉnh sửa.');}},true);
document.addEventListener('submit',e=>{if(active){e.preventDefault();e.stopImmediatePropagation();alert('Tài khoản Viewer không có quyền gửi hoặc thay đổi dữ liệu.');}},true);
window.addEventListener('storage',apply);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)apply();});
const start=()=>{apply();setInterval(apply,1500);};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
/* V15.1 User role: data entry + employee master list only. */
(()=>{'use strict';
const KEY='CHAMCONG_AUTH_USER_V143';let active=false,obs=null;
const MUT=/(lưu|ghi dữ liệu|xóa|xoá|sửa|chỉnh sửa|thêm mới|thêm|tạo mới|nhập dữ liệu|nhập file|import|upload|tải lên|cập nhật|xác nhận|delete|remove|edit|save|update|create|submit|write)/i;
function usr(){try{return JSON.parse(sessionStorage.getItem(KEY)||'null')}catch(_){return null}}
function isUser(){const u=usr();return !!u&&u.role==='user'&&!u.forcePasswordChange}
function allowed(el){return !!el.closest('#ccAuthPanel,#ccV14Panel,#userListModal')||['btnUserList','btnSaveData','ccV14Fab','ccSyncFab','fileInput'].includes(el.id)||el.closest('#addUserForm')}
function block(el){if(!(el instanceof Element)||allowed(el)||el.dataset.ccUserBlocked==='1')return;const t=[el.innerText,el.textContent,el.value,el.title,el.id,el.name,el.getAttribute('aria-label')].filter(Boolean).join(' ');if(!MUT.test(t))return;el.dataset.ccUserBlocked='1';el.setAttribute('aria-disabled','true');el.title=(el.title?el.title+' · ':'')+'Tài khoản User chỉ được nhập dữ liệu và quản lý danh sách nhân viên.';if('disabled'in el)el.disabled=true;el.classList.add('cc-user-blocked')}
function scan(root=document){root.querySelectorAll?.('button,input[type=button],input[type=submit],a,[role=button],[onclick]').forEach(block)}
function apply(){const now=isUser();if(now===active)return;active=now;if(now){const s=document.createElement('style');s.id='ccUserRoleStyle';s.textContent='.cc-user-blocked{opacity:.4!important;cursor:not-allowed!important;filter:grayscale(.6)}#ccUserRoleBanner{padding:8px 12px;margin:6px 10px;border-radius:8px;background:#ecfeff;border:1px solid #67e8f9;color:#155e75;font:13px Segoe UI,Arial}';document.head.appendChild(s);if(!document.getElementById('ccUserRoleBanner')){const n=document.createElement('div');n.id='ccUserRoleBanner';n.innerHTML='📝 <b>USER – NHẬP DỮ LIỆU</b> · Được nhập 4 file dữ liệu và quản lý danh sách nhân viên; không quản lý tài khoản đăng nhập.';(document.querySelector('.topbar')||document.body).prepend(n)}scan();obs=new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1){block(n);scan(n)}})));obs.observe(document.body,{childList:true,subtree:true})}else{document.getElementById('ccUserRoleStyle')?.remove();document.getElementById('ccUserRoleBanner')?.remove();document.querySelectorAll('[data-cc-user-blocked="1"]').forEach(el=>{el.disabled=false;el.removeAttribute('aria-disabled');el.removeAttribute('data-cc-user-blocked');el.classList.remove('cc-user-blocked')});obs?.disconnect();obs=null}}
document.addEventListener('click',e=>{if(!active)return;const el=e.target.closest('button,input[type=button],input[type=submit],a,[role=button],[onclick]');if(el&&!allowed(el)){const t=[el.innerText,el.textContent,el.value,el.title,el.id,el.name].filter(Boolean).join(' ');if(MUT.test(t)){e.preventDefault();e.stopImmediatePropagation();alert('Tài khoản User chỉ được nhập dữ liệu và quản lý danh sách nhân viên.');}}},true);
document.addEventListener('submit',e=>{if(active&&!e.target.closest('#addUserForm')){e.preventDefault();e.stopImmediatePropagation();alert('Tài khoản User không có quyền thay đổi mục này.')}},true);
const start=()=>{apply();setInterval(apply,1200)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
