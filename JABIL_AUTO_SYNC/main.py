import datetime
import json
import os
import re
import sys
import threading
import time
import traceback
from pathlib import Path
import tkinter as tk
from tkinter import messagebox, ttk

from playwright.sync_api import sync_playwright

APP_DIR = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "JABIL_AUTO_SYNC"
DOWNLOAD_DIR = APP_DIR / "Downloads"
LOG_DIR = APP_DIR / "logs"
PROFILE_DIR = APP_DIR / "ChromeProfile"
CONFIG_FILE = APP_DIR / "config.json"
BASE_DIR = (
    Path(sys.executable).resolve().parent
    if getattr(sys, "frozen", False)
    else Path(__file__).resolve().parent
)
APP_HTML = BASE_DIR / "CHAM_CONG_LOCAL.html"

SOURCES = [
    (
        "TimeAttend",
        "https://hcmhr.jblapps.com/eDB/TA/TimeAttend.aspx",
        ["timeattend"],
    ),
    (
        "LVTicketList",
        "https://hcmhr.jblapps.com/eDB/LV/LVTicketList.aspx",
        ["lvticket", "lv_ticket", "leave"],
    ),
    (
        "TATicketList",
        "https://hcmhr.jblapps.com/eDB/TA/TATicketList.aspx",
        ["taticket", "ta_ticket", "adjustment"],
    ),
    (
        "08_FILO_RAWDATA",
        "https://app.powerbi.com/groups/me/reports/6e8552c5-1b9b-401b-ae56-9a4eb05dd595/ReportSection1cc27c6446b865b384f6?experience=power-bi",
        ["08_filo_rawdata", "turnstile", "rawdata", "raw_data"],
    ),
]

VALID_EXTS = (".xlsx", ".xls", ".csv")


def load_config():
    default = {
        "app_html": str(APP_HTML),
        "sources": {},
        "export_button_text": [
            "Export",
            "Export to Excel",
            "Excel",
            "CSV",
            "Download",
            "Xuất",
            "Xuất Excel",
            "Tải xuống",
        ],
        "wait_after_navigation_seconds": 5,
        "download_timeout_seconds": 35,
        "login_wait_seconds": 300,
        "manual_export_wait_seconds": 120,
    }
    APP_DIR.mkdir(parents=True, exist_ok=True)
    if CONFIG_FILE.exists():
        try:
            user = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            if isinstance(user, dict):
                default.update(user)
        except Exception:
            pass
    else:
        CONFIG_FILE.write_text(
            json.dumps(default, ensure_ascii=False, indent=2), encoding="utf-8"
        )
    return default


def is_login_page(page):
    """Detect login/SSO pages without false positives on post-login body text."""
    try:
        if page.is_closed():
            return False
        pw_input = page.locator('input[type="password"]').first
        if pw_input.count() > 0 and pw_input.is_visible(timeout=500):
            return True
        url_now = (page.url or "").lower()
        if any(
            token in url_now
            for token in (
                "login",
                "signin",
                "sign-in",
                "microsoftonline.com",
                "/adfs/",
                "/sso/",
                "/oauth",
            )
        ):
            return True
        title_now = (page.title() or "").lower()
        return any(
            token in title_now for token in ("đăng nhập", "sign in", "log in", "login")
        )
    except Exception:
        return False


def find_recent_download(since_ts, keywords):
    if not DOWNLOAD_DIR.exists():
        return None
    candidates = []
    for f in DOWNLOAD_DIR.iterdir():
        if not f.is_file():
            continue
        if f.suffix.lower() not in VALID_EXTS:
            continue
        try:
            st = f.stat()
        except OSError:
            continue
        if st.st_mtime >= since_ts and st.st_size > 100:
            name_lower = f.name.lower()
            if any(k in name_lower for k in keywords):
                candidates.append((st.st_mtime, f))
    if not candidates:
        return None
    candidates.sort(key=lambda item: item[0], reverse=True)
    return candidates[0][1]


class JabilSync:
    def __init__(self, log, progress, set_waiting, skip_event, auto_close=False):
        self.log = log
        self.progress = progress
        self.set_waiting = set_waiting
        self.skip_event = skip_event
        self.auto_close = auto_close
        self.cfg = load_config()
        DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)

    def say(self, msg):
        self.log(msg)

    def chrome_path(self):
        candidates = [
            os.path.expandvars(r"%PROGRAMFILES%\Google\Chrome\Application\chrome.exe"),
            os.path.expandvars(
                r"%PROGRAMFILES(X86)%\Google\Chrome\Application\chrome.exe"
            ),
            os.path.expandvars(r"%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"),
        ]
        return next((p for p in candidates if p and Path(p).exists()), None)

    def launch(self, p):
        chrome = self.chrome_path()
        if not chrome:
            raise RuntimeError(
                "Không tìm thấy Google Chrome. Hãy cài Chrome hoặc liên hệ IT."
            )
        return p.chromium.launch_persistent_context(
            user_data_dir=str(PROFILE_DIR),
            executable_path=chrome,
            headless=False,
            accept_downloads=True,
            downloads_path=str(DOWNLOAD_DIR),
            args=["--start-maximized", "--disable-features=Translate"],
            viewport=None,
            locale="vi-VN",
        )

    def click_export(self, page, source_name):
        timeout_ms = int(self.cfg.get("download_timeout_seconds", 35)) * 1000
        custom = self.cfg.get("sources", {}).get(source_name, {})
        for selector in custom.get("export_selectors", []):
            try:
                loc = page.locator(selector).first
                if loc.is_visible(timeout=1200):
                    with page.expect_download(timeout=timeout_ms) as dl:
                        loc.click(timeout=5000)
                    return dl.value
            except Exception:
                continue

        for label in self.cfg.get("export_button_text", []):
            pattern = re.compile(re.escape(label), re.I)
            exact_pattern = re.compile(r"^\s*" + re.escape(label) + r"\s*$", re.I)
            for getter in (
                lambda: page.get_by_role("button", name=pattern).first,
                lambda: page.get_by_text(exact_pattern).first,
            ):
                try:
                    loc = getter()
                    if loc.is_visible(timeout=700):
                        with page.expect_download(timeout=timeout_ms) as dl:
                            loc.click(timeout=5000)
                        return dl.value
                except Exception:
                    continue
        return None

    def wait_for_manual_login(self, page):
        wait_secs = int(self.cfg.get("login_wait_seconds", 300))
        self.say(
            "  ĐANG CHỜ BẠN ĐĂNG NHẬP: nhập tài khoản trên cửa sổ Chrome vừa mở."
        )
        self.say(
            "  Sau khi đăng nhập xong, tool sẽ tự nhận diện và tiếp tục."
        )
        self.skip_event.clear()
        self.set_waiting(True)
        try:
            deadline = time.time() + wait_secs
            while time.time() < deadline:
                if self.skip_event.is_set() or page.is_closed():
                    return False
                if not is_login_page(page):
                    return True
                page.wait_for_timeout(1000)
            return not is_login_page(page)
        finally:
            self.set_waiting(False)

    def wait_for_manual_download(self, source_name, keywords, since_ts):
        wait_secs = int(self.cfg.get("manual_export_wait_seconds", 120))
        self.say(
            f"  Chưa tự xuất được {source_name}. Hãy tự bấm Export trên Chrome (lưu vào thư mục Downloads của tool)."
        )
        self.say(
            f"  Đang chờ tối đa {wait_secs}s hoặc bấm 'Bỏ qua bước chờ' để sang nguồn tiếp theo…"
        )
        self.skip_event.clear()
        self.set_waiting(True)
        try:
            deadline = time.time() + wait_secs
            while time.time() < deadline:
                if self.skip_event.is_set():
                    self.say(f"  Đã bỏ qua chờ thủ công cho {source_name}.")
                    return None
                found = find_recent_download(since_ts, keywords)
                if found:
                    return found
                time.sleep(1)
            return find_recent_download(since_ts, keywords)
        finally:
            self.set_waiting(False)

    def wait_until_browser_closed(self, context):
        while True:
            try:
                if not context.pages or all(pg.is_closed() for pg in context.pages):
                    break
            except Exception:
                break
            time.sleep(1)

    def run(self):
        saved = []
        run_started = time.time()
        total_steps = len(SOURCES) + 1
        with sync_playwright() as p:
            context = self.launch(p)
            self.say(
                "Chrome đã mở bằng hồ sơ JABIL_AUTO_SYNC. Lần đầu hãy đăng nhập Jabil/Power BI trong cửa sổ Chrome."
            )
            for idx, (name, url, keys) in enumerate(SOURCES, 1):
                self.progress(idx - 1, total_steps)
                self.say(f"\n[{idx}/{len(SOURCES)}] Đang mở {name}…")
                source_started = time.time()
                page = context.new_page()
                try:
                    page.goto(url, wait_until="domcontentloaded", timeout=90000)
                    page.wait_for_timeout(
                        int(self.cfg.get("wait_after_navigation_seconds", 5)) * 1000
                    )
                    self.say(f"  Trang: {page.title()}")

                    if is_login_page(page):
                        logged_in = self.wait_for_manual_login(page)
                        if not logged_in:
                            self.say(
                                f"  Chưa đăng nhập xong (hoặc đã bỏ qua). Bỏ qua nguồn {name}."
                            )
                            continue
                        self.say("  ✓ Đã nhận diện đăng nhập thành công; đang tiếp tục…")
                        page.wait_for_load_state("domcontentloaded", timeout=30000)
                        page.wait_for_timeout(4000)

                    dl = None
                    try:
                        dl = self.click_export(page, name)
                    except Exception as e:
                        self.say(f"  Không tự bấm được nút xuất: {e}")

                    if dl:
                        suggested = Path(dl.suggested_filename)
                        target = (
                            DOWNLOAD_DIR
                            / f"{name}_{int(time.time())}{suggested.suffix or '.xlsx'}"
                        )
                        dl.save_as(str(target))
                        if target.exists() and target.stat().st_size > 100:
                            saved.append(target)
                            self.say(
                                f"  ✓ Đã tải: {target.name} ({target.stat().st_size:,} bytes)"
                            )
                        else:
                            self.say("  ✗ File tải không hợp lệ hoặc rỗng.")
                    else:
                        manual_file = self.wait_for_manual_download(
                            name, keys, source_started
                        )
                        if manual_file:
                            saved.append(manual_file)
                            self.say(
                                f"  ✓ Đã nhận file thủ công: {manual_file.name} ({manual_file.stat().st_size:,} bytes)"
                            )
                except Exception as e:
                    self.say(f"  ✗ Lỗi nguồn {name}: {e}")
                finally:
                    self.progress(idx, total_steps)

            # Collect files from this run (auto-saved + manually downloaded).
            recent = sorted(
                [
                    f
                    for f in DOWNLOAD_DIR.iterdir()
                    if f.is_file()
                    and f.suffix.lower() in VALID_EXTS
                    and f.stat().st_mtime >= run_started
                    and f.stat().st_size > 100
                ],
                key=lambda x: x.stat().st_mtime,
                reverse=True,
            )
            unique = []
            for f in saved + recent:
                if f not in unique and f.exists() and f.stat().st_size > 100:
                    unique.append(f)

            chosen = []
            missing = []
            for source_name, _, keys in SOURCES:
                match = next(
                    (
                        f
                        for f in unique
                        if f not in chosen and any(k in f.name.lower() for k in keys)
                    ),
                    None,
                )
                if match:
                    chosen.append(match)
                else:
                    missing.append(source_name)

            if len(chosen) < len(SOURCES):
                self.say(
                    f"\nMới nhận diện được {len(chosen)}/{len(SOURCES)} loại file. "
                    "Chưa tự nhập để tránh nhập nhầm hoặc thiếu dữ liệu."
                )
                if missing:
                    self.say("Nguồn còn thiếu: " + ", ".join(missing))
                self.say(
                    "Cửa sổ Chrome vẫn được giữ mở để bạn kiểm tra. Đóng Chrome khi hoàn tất."
                )
                self.wait_until_browser_closed(context)
                return

            self.say(
                f"\nĐã nhận diện đủ {len(SOURCES)}/{len(SOURCES)} loại file. "
                "Đang mở ứng dụng Chấm Công để nhập…"
            )
            app_path = Path(self.cfg.get("app_html", str(APP_HTML)))
            if not app_path.exists():
                raise RuntimeError(
                    f"Không tìm thấy CHAM_CONG_LOCAL.html tại: {app_path}"
                )
            app_page = context.new_page()
            app_page.goto(
                app_path.resolve().as_uri(),
                wait_until="domcontentloaded",
                timeout=90000,
            )
            app_page.wait_for_timeout(4000)
            app_page.locator("#fileInput").set_input_files(
                [str(f) for f in chosen], timeout=30000
            )
            app_page.wait_for_timeout(10000)
            status = (
                app_page.locator("#uploadStatus").inner_text(timeout=5000)
                if app_page.locator("#uploadStatus").count()
                else "(không tìm thấy trạng thái nhập)"
            )
            self.say("Kết quả bộ nhập Chấm Công:")
            self.say(status[:2500])
            self.progress(total_steps, total_steps)
            if self.auto_close:
                self.say(
                    "\nChế độ --auto-close: đã nhập đủ 4/4 file, tự đóng Chrome."
                )
                context.close()
                return
            self.say(
                "\nCửa sổ Chrome vẫn được giữ mở để bạn kiểm tra Dashboard và lưu/sao lưu dữ liệu. "
                "Đóng Chrome khi hoàn tất."
            )
            self.wait_until_browser_closed(context)


class App:
    def __init__(self, root, auto_start=False, auto_close=False):
        self.root = root
        self.auto_close = auto_close
        self.skip_event = threading.Event()
        load_config()
        DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
        LOG_DIR.mkdir(parents=True, exist_ok=True)

        root.title("JABIL AUTO SYNC · Tự tải & nhập dữ liệu chấm công")
        root.geometry("780x560")
        root.minsize(680, 460)
        style = ttk.Style()
        style.theme_use("vista" if "vista" in style.theme_names() else "clam")
        main = ttk.Frame(root, padding=16)
        main.pack(fill="both", expand=True)
        ttk.Label(main, text="JABIL AUTO SYNC", font=("Segoe UI", 19, "bold")).pack(
            anchor="w"
        )
        ttk.Label(
            main,
            text="Tự tải 4 nguồn Jabil và nhập vào CHAM_CONG_LOCAL.html",
            font=("Segoe UI", 10),
        ).pack(anchor="w", pady=(2, 12))
        row = ttk.Frame(main)
        row.pack(fill="x", pady=(0, 10))
        self.btn = ttk.Button(
            row, text="▶  TẢI 4 FILE & TỰ NHẬP", command=self.start
        )
        self.btn.pack(side="left")
        self.skip_btn = ttk.Button(
            row,
            text="Bỏ qua bước chờ",
            command=self.skip_event.set,
            state="disabled",
        )
        self.skip_btn.pack(side="left", padx=8)
        ttk.Button(row, text="Mở thư mục dữ liệu", command=self.open_data_dir).pack(
            side="left"
        )
        ttk.Button(row, text="Mở cấu hình", command=self.open_config).pack(
            side="left", padx=8
        )
        self.bar = ttk.Progressbar(main, maximum=len(SOURCES) + 1)
        self.bar.pack(fill="x", pady=(0, 10))
        self.logbox = tk.Text(main, wrap="word", font=("Consolas", 9), height=22)
        self.logbox.pack(fill="both", expand=True)
        self.log(
            "Sẵn sàng. Lần đầu cần đăng nhập Jabil trong cửa sổ Chrome riêng của tool."
        )
        self.log(
            "Không nhập dữ liệu nếu thiếu một trong bốn nguồn; dữ liệu cũ không bị xóa."
        )
        self.log(f"Thư mục tải: {DOWNLOAD_DIR}")
        self.log(f"File Chấm Công: {APP_HTML}")
        if auto_start:
            self.log("Chế độ tự động (--auto): bắt đầu chạy ngay…")
            self.root.after(800, self.start)

    def open_data_dir(self):
        APP_DIR.mkdir(parents=True, exist_ok=True)
        os.startfile(str(APP_DIR))

    def open_config(self):
        load_config()
        os.startfile(str(CONFIG_FILE))

    def _append_log_file(self, msg):
        try:
            LOG_DIR.mkdir(parents=True, exist_ok=True)
            log_file = LOG_DIR / f"sync_{datetime.date.today().isoformat()}.log"
            ts = datetime.datetime.now().strftime("%H:%M:%S")
            with log_file.open("a", encoding="utf-8") as fh:
                fh.write(f"[{ts}] {msg}\n")
        except Exception:
            pass

    def log(self, msg):
        self._append_log_file(msg)
        self.root.after(
            0, lambda: (self.logbox.insert("end", msg + "\n"), self.logbox.see("end"))
        )

    def progress(self, value, total=len(SOURCES) + 1):
        self.root.after(
            0, lambda: (self.bar.configure(maximum=total, value=min(value, total)))
        )

    def set_waiting(self, waiting):
        self.root.after(
            0,
            lambda: self.skip_btn.configure(
                state="normal" if waiting else "disabled"
            ),
        )

    def start(self):
        if not APP_HTML.exists():
            messagebox.showerror(
                "Thiếu file",
                f"Đặt CHAM_CONG_LOCAL.html cùng thư mục với JABIL_AUTO_SYNC.exe.\n\n{APP_HTML}",
            )
            return
        self.btn.configure(state="disabled")
        self.progress(0)

        def worker():
            try:
                JabilSync(
                    self.log,
                    self.progress,
                    self.set_waiting,
                    self.skip_event,
                    auto_close=self.auto_close,
                ).run()
            except Exception as e:
                self.log("LỖI: " + str(e))
                self.log(traceback.format_exc())
            finally:
                self.set_waiting(False)
                if self.auto_close:
                    self.root.after(1500, self.root.destroy)
                else:
                    self.root.after(0, lambda: self.btn.configure(state="normal"))

        threading.Thread(target=worker, daemon=True).start()


if __name__ == "__main__":
    args = {a.lower() for a in sys.argv[1:]}
    root = tk.Tk()
    App(root, auto_start="--auto" in args, auto_close="--auto-close" in args)
    root.mainloop()
