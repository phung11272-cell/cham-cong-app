param(
    [string]$RunTime = "",
    [switch]$AutoClose,
    [switch]$Remove
)

$ErrorActionPreference = "Stop"
$TaskName = "JABIL_AUTO_SYNC_Daily"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ExePath = Join-Path $ScriptDir "JABIL_AUTO_SYNC.exe"

if ($Remove) {
    schtasks /Delete /TN $TaskName /F | Out-Null
    Write-Host "Da xoa lich tu chay: $TaskName" -ForegroundColor Green
    exit 0
}

if (-not (Test-Path $ExePath)) {
    Write-Host "Khong tim thay $ExePath" -ForegroundColor Red
    Write-Host "Hay giai nen JABIL_AUTO_SYNC.exe va file nay vao cung 1 thu muc." -ForegroundColor Yellow
    exit 1
}

if ([string]::IsNullOrWhiteSpace($RunTime)) {
    $inputTime = Read-Host "Nhap gio tu chay moi ngay (HH:mm, vi du 08:00, Enter = 08:00)"
    $RunTime = if ([string]::IsNullOrWhiteSpace($inputTime)) { "08:00" } else { $inputTime.Trim() }
}

if ($RunTime -notmatch '^(?:[01]\d|2[0-3]):[0-5]\d$') {
    Write-Host "Gio khong hop le: $RunTime (dung dinh dang 24h HH:mm, vi du 08:00 hoac 17:30)" -ForegroundColor Red
    exit 1
}

$Arguments = "--auto"
if ($AutoClose) {
    $Arguments = "--auto --auto-close"
}

$Action = New-ScheduledTaskAction -Execute $ExePath -Argument $Arguments -WorkingDirectory $ScriptDir
$Trigger = New-ScheduledTaskTrigger -Daily -At $RunTime
$Settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $Action `
    -Trigger $Trigger `
    -Settings $Settings `
    -Description "Tu dong mo Chrome va tai 4 nguon du lieu Jabil vao CHAM_CONG_LOCAL.html moi ngay" `
    -Force | Out-Null

Write-Host ""
Write-Host "DA CAI DAT TU CHAY HANG NGAY THANH CONG!" -ForegroundColor Green
Write-Host "  Ten task : $TaskName"
Write-Host "  Gio chay : $RunTime moi ngay"
Write-Host "  Lenh     : `"$ExePath`" $Arguments"
Write-Host "  Thu muc  : $ScriptDir"
Write-Host "  Log      : $env:LOCALAPPDATA\JABIL_AUTO_SYNC\logs\"
Write-Host ""
Write-Host "De xoa lich tu chay: .\setup_daily_task.ps1 -Remove" -ForegroundColor Gray
