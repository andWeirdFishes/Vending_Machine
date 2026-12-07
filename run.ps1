$flutter = "C:\Users\david\flutter\bin\flutter.bat"
$adb     = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"

Write-Host "Starting Pixel 6 emulator..." -ForegroundColor Cyan
& $flutter emulators --launch Pixel_6

Write-Host "Waiting for emulator to boot..." -ForegroundColor Cyan
& $adb wait-for-device | Out-Null
do {
    Start-Sleep -Seconds 2
    $booted = & $adb shell getprop sys.boot_completed 2>$null
} while ($booted.Trim() -ne "1")

Write-Host "Emulator ready. Launching app..." -ForegroundColor Green
Set-Location "$PSScriptRoot\quiz-vending\app"
& $flutter run
