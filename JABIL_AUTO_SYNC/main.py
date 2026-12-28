import os, sys, json, re, time, threading, traceback
from pathlib import Path
import tkinter as tk
from tkinter import ttk, messagebox
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError

APP_DIR = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "JABIL_AUTO_SYNC"
DOWNLOAD_DIR = APP_DIR / "Downloads"
PROFILE_DIR = APP_DIR / "ChromeProfile"
CONFIG_FILE = APP_DIR / "config.json"
BASE_DIR = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent
APP_HTML = BASE_DIR / "CHAM_CONG_LOCAL.html"

SOURCES = [
    ("TimeAttend", "https://hcmhr.jblapps.com/eDB/TA/TimeAttend.aspx", ["timeattend"]),
    ("LVTicketList", "https://hcmhr.jblapps.com/eDB/LV/LVTicketList.aspx", ["lvticket", "lv_ticket", "leave"]),
    ("TATicketList", "https://hcmhr.jblapps.com/eDB/TA/TATicketList.aspx", ["taaticket", "ta_ticket", "adjustment"]),
    ("08_FILO_RAWDATA", "https://app.powerbi.com/groups/me/reports/6e8552c5-1b9b-401b-ae56-9a4eb05dd595/ReportSection1cc27c6446b865b384f6?experience=power-bi", ["turnstile", "rawdata", "raw_data"])
]
EXPORT_WORDS = re.compile(r"export|excel|csv|download|tải xuống|xuất dữ liệu|xuất excel", re.I)
POWERBI_WORDS = re.compile(r"export data|xuất dữ liệu|excel|csv", re.I)

def load_config():
    default = {
      "app_html": str(APP_HTML),
      "sources": {},
      "export_button_text": ["Export", "Export to Excel", "Excel", "CSV", "Download", "Xuất", "Xuất Excel", "Tải xuống"],
      "wait_after_navigation_seconds": 5,
      "download_timeout_seconds": 35,
      "manual_powerbi_export": True
    }
    APP_DIR.mkdir(parents=True, exist_ok=True)
    if CONFIG_FILE.exists():
        try:
            user = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            default.update(user)
        except Exception:
            pass
    else:
        CONFIG_FILE.write_text(json.dumps(default, ensure_ascii=False, indent=2), encoding="utf-8")
    return default

class JabilSync:
    def __init__(self, log, progress):
        self.log, self.progress = log, progress
        self.cfg = load_config()
        DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)

    def say(self, msg):
        self.log(msg)

    def chrome_path(self):
        candidates = [
          os.path.expandvars(r"%PROGRAMFILES%\\Google\\Chrome\\Application\\chrome.exe"),
          os.path.expandvars(r"%PROGRAMFILES(X86)%\\Google\\Chrome\\Application\\chrome.exe"),
          os.path.expandvars(r"%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe")
        ]
        return next((p for p in candidates if p and Path(p).exists()), None)

    def launch(self, p):
        chrome = self.chrome_path()
        if not chrome:
            raise RuntimeError("Không tìm thấy Google Chrome. Hãy cài Chrome hoặc liên hệ IT.")
        return p.chromium.launch_persistent_context(
            user_data_dir=str(PROFILE_DIR), executable_path=chrome,
            headless=False, accept_downloads=True, downloads_path=str(DOWNLOAD_DIR),
            args=["--start-maximized", "--disable-features=Translate"],
            viewport=None, locale="vi-VN"
        )

    def click_export(self, page, source_name):
        # Prefer configured CSS selectors, then accessible text and common export labels.
        custom = self.cfg.get("sources", {}).get(source_name, {})
        selectors = custom.get("export_selectors", [])
        for selector in selectors:
            try:
                loc = page.locator(selector).first
                if loc.is_visible(timeout=1200):
                    with page.expect_download(timeout=8000) as dl:
                        loc.click(timeout=5000)
                    return dl.value
            except Exception:
                continue
        labels = self.cfg.get("export_button_text", [])
        for label in labels:
            try:
                loc = page.get_by_role("button", name=re.compile(re.escape(label), re.I)).first
                if loc.is_visible(timeout=700):
                    with page.expect_download(timeout=35000) as dl:
                        loc.click(timeout=5000)
                    return dl.value
            except Exception:
                pass
            try:
                loc = page.get_by_text(re.compile(r"^\s*" + re.escape(label) + r"\s*$", re.I)).first
                if loc.is_visible(timeout=700):
                    with page.expect_download(timeout=35000) as dl:
                        loc.click(timeout=5000)
                    return dl.value
            except Exception:
                pass
        return None

    def run(self):
        saved = []
        run_started = time.time()
        with sync_playwright() as p:
            context = self.launch(p)
            self.say("Chrome đã mở bằng hồ sơ JABIL_AUTO_SYNC. Nếu là lần đầu, hãy đăng nhập Jabil/Power BI trong cửa sổ Chrome.")
            for idx, (name, url, keys) in enumerate(SOURCES, 1):
                self.progress(idx, 5)
                self.say(f"[{idx}/4] Đang mở {name}…")
                page = context.new_page()
                try:
                    page.goto(url, wait_until="domcontentloaded", timeout=90000)
                    page.wait_for_timeout(int(self.cfg.get("wait_after_navigation_seconds", 5))*1000)
                    title = page.title()
                    self.say(f"  Trang: {title}")
                    # Detect login by both URL and visible page title/content. Some Jabil SSO pages
                    # keep the original application URL while showing a login form.
                    def login_visible():
                        try:
                            title_now = (page.title() or "").lower()
                            body_now = (page.locator("body").inner_text(timeout=1500) or "").lower()
                            url_now = page.url.lower()
                            return (
                                "đăng nhập" in title_now or "sign in" in title_now or "login" in title_now
                                or "đăng nhập" in body_now[:5000] or "sign in" in body_now[:5000]
                                or "login" in url_now or "signin" in url_now
                                or page.locator('input[type="password"]').count() > 0
                            )
                        except Exception:
                            return True
                    if login_visible():
                        self.say("  ĐANG CHỜ BẠN ĐĂNG NHẬP: nhập tài khoản trên cửa sổ Chrome vừa mở.")
                        self.say("  Sau khi đăng nhập xong, giữ nguyên Chrome; tool sẽ tự nhận diện và tiếp tục.")
                        deadline = time.time() + 300
                        while time.time() < deadline:
                            page.wait_for_timeout(1000)
                            if not login_visible():
                                break
                        if login_visible():
                            self.say("  Hết 5 phút nhưng trang vẫn ở màn hình đăng nhập. Chưa tải nguồn này.")
                            continue
                        self.say("  ✓ Đã nhận diện đăng nhập thành công; đang tải dữ liệu…")
                        page.wait_for_load_state("domcontentloaded", timeout=30000)
                        page.wait_for_timeout(5000)
                    if name == "08_FILO_RAWDATA":
                        self.say("  Power BI: tìm lệnh xuất dữ liệu của visual báo cáo.")
                    try:
                        dl = self.click_export(page, name)
                    except Exception as e:
                        dl = None
                        self.say(f"  Không tự bấm được nút xuất: {e}")
                    if dl:
                        suggested = Path(dl.suggested_filename)
                        target = DOWNLOAD_DIR / f"{name}_{int(time.time())}{suggested.suffix or '.xlsx'}"
                        dl.save_as(str(target))
                        if target.exists() and target.stat().st_size > 100:
                            saved.append(target)
                            self.say(f"  ✓ Đã tải: {target.name} ({target.stat().st_size:,} bytes)")
                        else:
                            self.say("  ✗ File tải không hợp lệ hoặc rỗng.")
                    else:
                        self.say("  Chưa nhận diện được lệnh xuất tự động ở trang này.")
                        self.say("  Cửa sổ Chrome vẫn mở. Hãy xuất file bằng giao diện Jabil; file trong thư mục Downloads của tool sẽ được nhận ở bước nhập nếu có.")
                except Exception as e:
                    self.say(f"  ✗ Lỗi nguồn {name}: {e}")
                finally:
                    self.progress(idx+1, 5)
            # Add files manually downloaded into tool's folder, excluding files from prior runs.
            recent = sorted([p for p in DOWNLOAD_DIR.iterdir() if p.is_file() and p.suffix.lower() in (".xlsx",".xls",".csv") and p.stat().st_mtime >= run_started], key=lambda x:x.stat().st_mtime, reverse=True)
            unique=[]
            for f in saved + recent:
                if f not in unique and f.stat().st_size>100:
                    unique.append(f)
            chosen=[]
            for source_name, _, keys in SOURCES:
                match=next((f for f in unique if any(k in f.name.lower() for k in keys)), None)
                if match and match not in chosen: chosen.append(match)
            if len(chosen)<4:
                self.say(f"\nMới nhận diện được {len(chosen)}/4 loại file. Chưa tự nhập để tránh nhập nhầm hoặc thiếu dữ liệu.")
                self.say("Hãy xem lại file tải về. Có thể cần bổ sung bộ chọn Export riêng cho giao diện Jabil của công ty.")
                context.close()
                return
            self.say("\nĐã nhận diện đủ 4 loại file. Đang mở ứng dụng Chấm Công để nhập…")
            app_path=Path(self.cfg.get("app_html", str(APP_HTML)))
            if not app_path.exists():
                raise RuntimeError(f"Không tìm thấy CHAM_CONG_LOCAL.html tại: {app_path}")
            app=context.new_page()
            app.goto(app_path.resolve().as_uri(), wait_until="domcontentloaded", timeout=90000)
            app.wait_for_timeout(5000)
            inp=app.locator("#fileInput")
            inp.set_input_files([str(f) for f in chosen], timeout=30000)
            app.wait_for_timeout(12000)
            status=app.locator("#uploadStatus").inner_text(timeout=5000) if app.locator("#uploadStatus").count() else "(không tìm thấy trạng thái nhập)"
            self.say("Kết quả bộ nhập Chấm Công:")
            self.say(status[:2500])
            self.say("Kiểm tra Dashboard và nhấn Lưu dữ liệu/Sao lưu nếu ứng dụng yêu cầu.")
            context.close()

class App:
    def __init__(self, root):
        self.root=root
        root.title("JABIL AUTO SYNC · Tự tải & nhập dữ liệu chấm công")
        root.geometry("780x560")
        root.minsize(680,460)
        style=ttk.Style(); style.theme_use("vista" if "vista" in style.theme_names() else "clam")
        main=ttk.Frame(root,padding=16); main.pack(fill="both",expand=True)
        ttk.Label(main,text="JABIL AUTO SYNC",font=("Segoe UI",19,"bold")).pack(anchor="w")
        ttk.Label(main,text="Tự tải 4 nguồn Jabil và nhập vào CHAM_CONG_LOCAL.html",font=("Segoe UI",10)).pack(anchor="w",pady=(2,12))
        row=ttk.Frame(main); row.pack(fill="x",pady=(0,10))
        self.btn=ttk.Button(row,text="▶  TẢI 4 FILE & TỰ NHẬP",command=self.start); self.btn.pack(side="left")
        ttk.Button(row,text="Mở thư mục dữ liệu",command=lambda:os.startfile(str(APP_DIR))).pack(side="left",padx=8)
        ttk.Button(row,text="Mở cấu hình",command=lambda:os.startfile(str(CONFIG_FILE))).pack(side="left")
        self.bar=ttk.Progressbar(main,maximum=5); self.bar.pack(fill="x",pady=(0,10))
        self.logbox=tk.Text(main,wrap="word",font=("Consolas",9),height=22)
        self.logbox.pack(fill="both",expand=True)
        self.log("Sẵn sàng. Lần đầu cần đăng nhập Jabil trong cửa sổ Chrome riêng của tool.")
        self.log("Không nhập dữ liệu nếu thiếu một trong bốn nguồn; dữ liệu cũ không bị xóa.")
        self.log(f"Thư mục tải: {DOWNLOAD_DIR}")
        self.log(f"File Chấm Công: {APP_HTML}")

    def log(self,msg):
        self.root.after(0,lambda:(self.logbox.insert("end",msg+"\n"),self.logbox.see("end")))

    def progress(self,a,b):
        self.root.after(0,lambda:self.bar.configure(value=min(a,5)))

    def start(self):
        if not APP_HTML.exists():
            messagebox.showerror("Thiếu file",f"Đặt CHAM_CONG_LOCAL.html cùng thư mục với JABIL_AUTO_SYNC.exe.\n\n{APP_HTML}")
            return
        self.btn.configure(state="disabled")
        def worker():
            try: JabilSync(self.log,self.progress).run()
            except Exception as e:
                self.log("LỖI: "+str(e)); self.log(traceback.format_exc())
            finally: self.root.after(0,lambda:self.btn.configure(state="normal"))
        threading.Thread(target=worker,daemon=True).start()

if __name__=="__main__":
    root=tk.Tk(); App(root); root.mainloop()
