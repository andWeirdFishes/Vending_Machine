# Swap a sketch into src/main.cpp for flashing.
#
#   .\swap.ps1                 list available sketches
#   .\swap.ps1 find_i2c_pins   put the pin finder into main.cpp
#   .\swap.ps1 firmware        put the real vending firmware back
#
# Every sketch lives in src/ as <name>.cpp.txt. The .txt extension keeps
# PlatformIO from compiling them all at once (it builds every .cpp in src/,
# and two setup() functions would collide at link time). main.cpp is always
# a disposable copy, so nothing can be lost by swapping.

param([string]$Name)

$src = Join-Path $PSScriptRoot "src"

if (-not $Name) {
    Write-Host "`nAvailable sketches:`n"
    Get-ChildItem -Path $src -Filter "*.cpp.txt" | ForEach-Object {
        $n = $_.Name -replace '\.cpp\.txt$', ''
        Write-Host ("  {0}" -f $n)
    }
    Write-Host "`nUsage: .\swap.ps1 <name>`n"
    exit 0
}

$sketch = Join-Path $src "$Name.cpp.txt"
if (-not (Test-Path $sketch)) {
    Write-Host "No sketch named '$Name'. Run .\swap.ps1 with no arguments to list them." -ForegroundColor Red
    exit 1
}

Copy-Item $sketch (Join-Path $src "main.cpp") -Force
Write-Host "main.cpp <- $Name.cpp.txt" -ForegroundColor Green
Write-Host "Now run:  pio run -t upload  ;  pio device monitor"
