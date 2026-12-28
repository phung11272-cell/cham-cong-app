$ErrorActionPreference = 'Stop'
py -m pip install --upgrade pip
py -m pip install -r requirements.txt
py -m PyInstaller --noconfirm --clean --onefile --windowed --name JABIL_AUTO_SYNC main.py
New-Item -ItemType Directory -Force -Path release | Out-Null
Copy-Item dist/JABIL_AUTO_SYNC.exe release/JABIL_AUTO_SYNC.exe -Force
Copy-Item CHAM_CONG_LOCAL.html release/CHAM_CONG_LOCAL.html -Force
