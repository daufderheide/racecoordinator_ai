$ErrorActionPreference = "Stop"

function Exec {
    param([scriptblock]$ScriptBlock)
    & $ScriptBlock
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed with exit code $LASTEXITCODE"
    }
}

# 0. Setup Environment
Write-Host "Setting up environment..." -ForegroundColor Cyan

# Check for Analytics Credentials
$AnalyticsFile = "$PSScriptRoot\server\src\main\resources\analytics.properties"
if (-not (Test-Path $AnalyticsFile)) {
    Write-Error "ERROR: $AnalyticsFile is missing!"
    Write-Host "This file is required for analytics to work in the production build." -ForegroundColor Red
    Write-Host "Please create it using the keys from the secure vault before publishing a release." -ForegroundColor Red
    exit 1
}
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.10.7-hotspot"
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User") + ";$env:JAVA_HOME\bin"

Write-Host "Building Race Coordinator 2 Release..." -ForegroundColor Cyan

# 1. Clean and Build Client
Write-Host "Building Client..." -ForegroundColor Yellow
Set-Location "$PSScriptRoot\client"
$env:NPM_CONFIG_CACHE = "$(pwd)\.npm_cache"
Exec { npm install }
Exec { npm run build }
Set-Location "$PSScriptRoot"

# 2. Clean and Build Server (Fat Jar)
Write-Host "Building Server..." -ForegroundColor Yellow
Set-Location "$PSScriptRoot\server"
Exec { mvn clean "-Dbuild.dist.dir=target_dist" }
if (Get-Command chmod -ErrorAction SilentlyContinue) {
    Exec { chmod +x generate_protos.sh }
}
Exec { ./generate_protos.sh --server-only }
Exec { mvn package "-Dmaven.test.skip=true" "-Dbuild.dist.dir=target_dist" }
Set-Location "$PSScriptRoot"

# 3. Download Dependencies for Offline Installer
Write-Host "Downloading Dependencies for Offline Installer..." -ForegroundColor Yellow
if (-not (Test-Path "build_cache")) { New-Item -ItemType Directory -Path "build_cache" }

# Java 8 (x86/32-bit for XP/7 Compatibility)
$Java8Zip = "build_cache\java8.zip"
if (-not (Test-Path $Java8Zip) -or (Get-Item $Java8Zip).Length -eq 0) {
    Write-Host "Downloading Java 8..."
    try {
        Invoke-WebRequest -Uri "https://api.adoptium.net/v3/binary/latest/8/ga/windows/x86/jdk/hotspot/normal/eclipse?project=jdk" -OutFile $Java8Zip
    } catch {
        Write-Warning "Java 8 download failed: $_"
    }
}

# Java 17 (x64 for Win 10/11)
$Java17Zip = "build_cache\java17.zip"
if (-not (Test-Path $Java17Zip) -or (Get-Item $Java17Zip).Length -eq 0) {
    Write-Host "Downloading Java 17..."
    try {
        Invoke-WebRequest -Uri "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk" -OutFile $Java17Zip
    } catch {
        Write-Warning "Java 17 download failed: $_"
    }
}

# VC++ Redist 2015-2022 (x64 for Modern Windows)
$VCRedist64 = "build_cache\vc_redist.x64.exe"
if (-not (Test-Path $VCRedist64) -or (Get-Item $VCRedist64).Length -eq 0) {
    Write-Host "Downloading VC++ Redistributable (x64)..."
    try {
        Invoke-WebRequest -Uri "https://aka.ms/vs/17/release/vc_redist.x64.exe" -OutFile $VCRedist64
    } catch {
        Write-Warning "VC++ Redist (x64) download failed: $_"
    }
}

# VC++ Redist 2013 (x86 for Legacy Windows)
$VCRedist86 = "build_cache\vcredist_x86.exe"
if (-not (Test-Path $VCRedist86) -or (Get-Item $VCRedist86).Length -eq 0) {
    Write-Host "Downloading VC++ Redistributable 2013 (x86)..."
    try {
        Invoke-WebRequest -Uri "https://aka.ms/highdpimfc2013x86enu" -OutFile $VCRedist86
    } catch {
        Write-Warning "VC++ Redist 2013 (x86) download failed: $_"
    }
}

# 4. Create Release Directory Structure
Write-Host "Creating Release Structure..." -ForegroundColor Yellow
if (Test-Path "release") { Remove-Item -Path "release" -Recurse -Force -ErrorAction SilentlyContinue }

$ReleaseDirs = @(
    "release\RaceCoordinator\web",
    "release\RaceCoordinator\jre8",
    "release\RaceCoordinator\jre17",
    "release\RaceCoordinator_Offline\web"
)

foreach ($dir in $ReleaseDirs) { New-Item -ItemType Directory -Path $dir -Force }

# Copy Artifacts
$JarFile = "server\target_dist\server-1.0-SNAPSHOT.jar"
Copy-Item $JarFile "release\RaceCoordinator\RaceCoordinator.jar"
Copy-Item $JarFile "release\RaceCoordinator_Offline\RaceCoordinator.jar"
Copy-Item "client\dist\client\*" "release\RaceCoordinator\web\" -Recurse
Copy-Item "client\dist\client\*" "release\RaceCoordinator_Offline\web\" -Recurse
if (Test-Path "server\src\main\resources\arduino") {
    Copy-Item "server\src\main\resources\arduino" "release\RaceCoordinator\" -Recurse
    Copy-Item "server\src\main\resources\arduino" "release\RaceCoordinator_Offline\" -Recurse
}
if (Test-Path "server\lib") {
    Copy-Item "server\lib" "release\RaceCoordinator\lib" -Recurse
    Copy-Item "server\lib" "release\RaceCoordinator_Offline\lib" -Recurse
}

# Bundle Help Center into Release Web Directory
Write-Host "Checking Help Center..." -ForegroundColor Cyan
if (Get-Command mkdocs -ErrorAction SilentlyContinue) {
    Write-Host "Building Help Center with MkDocs..." -ForegroundColor Cyan
    mkdocs build --config-file help_center/mkdocs.yml
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    try {
        python -m mkdocs build --config-file help_center/mkdocs.yml
    } catch {
        Write-Warning "Failed to build Help Center with python -m mkdocs: $_"
    }
}

if (Test-Path "help_center\site") {
    Write-Host "Bundling Help Center into release web assets..." -ForegroundColor Cyan
    New-Item -ItemType Directory -Path "release\RaceCoordinator\web\help" -Force
    New-Item -ItemType Directory -Path "release\RaceCoordinator_Offline\web\help" -Force
    Copy-Item "help_center\site\*" "release\RaceCoordinator\web\help\" -Recurse -Force
    Copy-Item "help_center\site\*" "release\RaceCoordinator_Offline\web\help\" -Recurse -Force
} else {
    Write-Warning "help_center\site directory not found. Offline help center will not be included."
}

# Extract and Bundle Dependencies
function Extract-To-Release {
    param($ZipName, $DestSubDir, $BundleName)
    $ZipPath = Join-Path "build_cache" $ZipName
    if ((Test-Path $ZipPath) -and ((Get-Item $ZipPath).Length -gt 0)) {
        if ($BundleName) {
            Copy-Item $ZipPath "release\RaceCoordinator_Offline\$BundleName"
        }
        Write-Host "Extracting $ZipName..." -ForegroundColor Cyan
        $TempDir = Join-Path "release\RaceCoordinator" "temp_$([System.IO.Path]::GetFileNameWithoutExtension($ZipName))"
        Expand-Archive -Path $ZipPath -DestinationPath $TempDir -Force
        $Extracted = Get-ChildItem -Path $TempDir | Where-Object { $_.PSIsContainer } | Select-Object -First 1
        if ($Extracted) {
            if (Test-Path "release\RaceCoordinator\$DestSubDir") {
                Remove-Item "release\RaceCoordinator\$DestSubDir" -Recurse -Force
            }
            Move-Item "$($Extracted.FullName)" "release\RaceCoordinator\$DestSubDir" -Force
        }
        Remove-Item $TempDir -Recurse -Force
    }
}

Extract-To-Release "java8.zip" "jre8" "bundled_jre8.zip"
Extract-To-Release "java17.zip" "jre17" "bundled_jre17.zip"

if (Test-Path "build_cache\vc_redist.x64.exe") {
    Copy-Item "build_cache\vc_redist.x64.exe" "release\RaceCoordinator\vc_redist.x64.exe"
}
if (Test-Path "build_cache\vcredist_x86.exe") {
    Copy-Item "build_cache\vcredist_x86.exe" "release\RaceCoordinator\vcredist_x86.exe"
}

# 5. Create Launch Scripts
function Create-Scripts {
    param($TargetDir)
    $Dest = Join-Path $PSScriptRoot $TargetDir
    
    # Mac Launch Script (Comprehensive)
    $MacScript = @'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# Check if running from read-only volume (e.g. DMG mount)
if [ ! -w . ]; then
    osascript -e 'display alert "Read-Only Volume" message "Please drag or copy the Race Coordinator 2 folder to your Applications or Desktop folder before running it." as critical' > /dev/null 2>&1
    exit 1
fi

echo "Checking Java..."
# 1. Check Local JRE (Downloaded via script)
if [ -x "jre/bin/java" ]; then
    echo "Using local Java..."
    JAVA_CMD="jre/bin/java"
# 2. Check System Java
elif type -p java > /dev/null; then
    echo "Using system Java..."
    JAVA_CMD="java"
else
    echo "Java not found."
    osascript -e 'display dialog "Java is not installed. Do you want to download dependencies now?" buttons {"Yes", "No"} default button "Yes" with title "Race Coordinator 2 Setup"' > /dev/null 2>&1
    if [ $? -eq 0 ]; then
        if [ -f "install_dependencies_mac.sh" ]; then
            chmod +x install_dependencies_mac.sh
            # Run downloader in a visible terminal window
            osascript -e 'tell application "Terminal" to do script "cd \"'"$DIR"'\" && ./install_dependencies_mac.sh && exit"'
            exit 0
        else
            osascript -e 'display alert "Error" message "install_dependencies_mac.sh not found."'
        fi
    fi
    exit 1
fi

echo "Starting Race Coordinator 2..."
BIN_DIR="$DIR/bin"
mkdir -p "$BIN_DIR"
ln -sf "$JAVA_CMD" "$BIN_DIR/Race Coordinator 2"
"$BIN_DIR/Race Coordinator 2" -Xdock:name="Race Coordinator 2" -Dapple.awt.application.name="Race Coordinator 2" -jar RaceCoordinator.jar "$@"
'@
    $MacScript | Out-File -FilePath "$Dest\start_mac.command" -Encoding ascii

    # Linux / RPi Launch Script
    $LinuxScript = @'
#!/bin/bash
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"
if type -p java > /dev/null; then
    echo "Starting Race Coordinator 2..."
    java -jar RaceCoordinator.jar "$@"
else
    echo "Java is not installed. Please install Java 17 (openjdk-17-jre)."
    echo "On Raspberry Pi: sudo apt-get install openjdk-17-jre"
fi
'@
    $LinuxScript | Out-File -FilePath "$Dest\start_linux_rpi.sh" -Encoding ascii

    # Windows Launch Script
    $WinScript = @'
@echo off
setlocal
pushd "%~dp0"
if exist "%~dp0jre\bin\java.exe" (
    set "JAVA_CMD=%~dp0jre\bin\java.exe"
    goto :RunApp
)
java -version >nul 2>&1
if %errorlevel% equ 0 (
    set "JAVA_CMD=java"
    goto :RunApp
)
echo Java is not installed.
echo Please run setup_windows.bat to automatically install dependencies.
echo.
pause
popd
exit /b
:RunApp
"%JAVA_CMD%" -XshowSettings:properties -version 2>&1 | findstr /I "sun.arch.data.model" | findstr "64" >nul
if %errorlevel% equ 0 (
    set "PATH=%~dp0lib\windows\x64;%PATH%"
) else (
    set "PATH=%~dp0lib\windows\x86;%PATH%"
)
"%JAVA_CMD%" -jar RaceCoordinator.jar %*
popd
'@
    $WinScript | Out-File -FilePath "$Dest\start_win.bat" -Encoding ascii

    # Windows VBS Script (Headless Launcher)
    $VbsScript = @'
Set WshShell = CreateObject("WScript.Shell")
Dim args, i
args = ""
If WScript.Arguments.Count > 0 Then
    For i = 0 To WScript.Arguments.Count - 1
        args = args & " " & Chr(34) & WScript.Arguments(i) & Chr(34)
    Next
End If
WshShell.Run Chr(34) & CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName) & "\start_win.bat" & Chr(34) & args, 0, False
Set WshShell = Nothing
'@
    $VbsScript | Out-File -FilePath "$Dest\start_win.vbs" -Encoding ascii

    # Windows Setup Script
    $SetupScript = @'
@echo off
pushd "%~dp0"
echo Running Race Coordinator 2 Setup...
PowerShell -NoProfile -ExecutionPolicy Bypass -Command "& '%~dp0install_dependencies.ps1'"
pause
popd
'@
    $SetupScript | Out-File -FilePath "$Dest\setup_windows.bat" -Encoding ascii

    # PowerShell Dependency Installer (Updated for Offline support)
    $PSInstaller = @'
$ErrorActionPreference = "Stop"
$ScriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Checking for Java..."
$LocalJava = Join-Path $ScriptPath "jre\bin\java.exe"
if (Test-Path $LocalJava) {
    Write-Host "Local Java Runtime is already installed." -ForegroundColor Green
    exit
}

$OSVersion = [System.Environment]::OSVersion.Version
Write-Host "Detected Windows Version: $($OSVersion.Major).$($OSVersion.Minor)"

if ($OSVersion.Major -ge 10) {
    $VCRedistPath = Join-Path $ScriptPath "vc_redist.x64.exe"
    if (Test-Path $VCRedistPath) {
        Write-Host "Installing bundled VC++ Redistributable (x64)..." -ForegroundColor Cyan
        try {
            Start-Process -FilePath $VCRedistPath -ArgumentList "/install /quiet /norestart" -Wait -NoNewWindow
        } catch {
            Write-Warning "VC++ Redist installation failed."
        }
    }
}

$Url = ""
$BundledZip = ""
if ($OSVersion.Major -lt 10) {
    $VCRedist86Path = Join-Path $ScriptPath "vcredist_x86.exe"
    if (Test-Path $VCRedist86Path) {
        Write-Host "Installing bundled VC++ Redistributable 2013 (x86)..." -ForegroundColor Cyan
        try {
            Start-Process -FilePath $VCRedist86Path -ArgumentList "/install /quiet /norestart" -Wait -NoNewWindow
        } catch {
            Write-Warning "VC++ Redist 2013 installation failed."
        }
    }

    Write-Host "Legacy Windows detected (XP/7/8). Selecting Java 8 (32-bit)." -ForegroundColor Yellow
    $Url = "https://api.adoptium.net/v3/binary/latest/8/ga/windows/x86/jdk/hotspot/normal/eclipse?project=jdk"
    $BundledZip = Join-Path $ScriptPath "bundled_jre8.zip"
} else {
    Write-Host "Modern Windows detected (10/11). Selecting Java 17 (64-bit)." -ForegroundColor Cyan
    $Url = "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk"
    $BundledZip = Join-Path $ScriptPath "bundled_jre17.zip"
}

$ZipPath = Join-Path $ScriptPath "java.zip"
$DownloadSuccess = $false

# OFFLINE CHECK: Use bundled zip if it exists
if (Test-Path $BundledZip) {
    Write-Host "Using bundled offline Java package..." -ForegroundColor Green
    Copy-Item $BundledZip $ZipPath
    $DownloadSuccess = $true
}

if (-not $DownloadSuccess) {
    Write-Host "Downloading Java Runtime..." -ForegroundColor Cyan
    try { [System.Net.ServicePointManager]::SecurityProtocol = 3072 } catch { }
    
    # Method 1: CertUtil
    if (Get-Command certutil -ErrorAction SilentlyContinue) {
        Write-Host "Attempting download via CertUtil..." -ForegroundColor Gray
        try {
            $proc = Start-Process -FilePath "certutil.exe" -ArgumentList "-urlcache", "-split", "-f", "`"$Url`"", "`"$ZipPath`"" -Wait -NoNewWindow -PassThru
            if ($proc.ExitCode -eq 0 -and (Test-Path $ZipPath)) { $DownloadSuccess = $true }
        } catch { Write-Warning "CertUtil download failed." }
    }
    
    # Method 2: WebClient
    if (-not $DownloadSuccess) {
        Write-Host "Attempting download via WebClient..." -ForegroundColor Gray
        try {
            $WebClient = New-Object System.Net.WebClient
            $WebClient.DownloadFile($Url, $ZipPath)
            $DownloadSuccess = $true
        } catch { Write-Warning "WebClient download failed: $_" }
    }

    # Method 3: BITSAdmin
    if (-not $DownloadSuccess) {
        if (Get-Command bitsadmin -ErrorAction SilentlyContinue) {
            Write-Host "Attempting download via BITSAdmin..." -ForegroundColor Gray
            try {
                Start-Process -FilePath "bitsadmin.exe" -ArgumentList "/transfer", "JavaDownload", "$Url", "$ZipPath" -Wait -NoNewWindow
                if (Test-Path $ZipPath) { $DownloadSuccess = $true }
            } catch { Write-Warning "BITSAdmin failed." }
        }
    }
}

if (-not $DownloadSuccess) {
    Write-Warning "All automated download methods failed."
    Write-Host "Opening your browser to download Java manually..." -ForegroundColor Yellow
    Start-Process "$Url"
    Write-Host ""
    Write-Host "ACTION REQUIRED:" -ForegroundColor Red
    Write-Host "1. Save the file as 'java.zip' in this folder: $ScriptPath"
    Write-Host "2. Once saved, press any key to continue..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}

if (-not (Test-Path $ZipPath)) {
    Write-Error "java.zip not found. Setup cannot continue."
    exit
}

try {
    Write-Host "Extracting..." -ForegroundColor Cyan
    if (Get-Command Expand-Archive -ErrorAction SilentlyContinue) {
        Expand-Archive -Path $ZipPath -DestinationPath $ScriptPath -Force
    } else {
        $Shell = New-Object -ComObject Shell.Application
        $ZipFolder = $Shell.NameSpace($ZipPath)
        $DestFolder = $Shell.NameSpace($ScriptPath)
        $DestFolder.CopyHere($ZipFolder.Items())
    }
    $Folders = Get-ChildItem -Path $ScriptPath | Where-Object { $_.PSIsContainer -and $_.Name -like "jdk*" }
    if ($Folders -is [array]) { $extractedDir = $Folders[0] } else { $extractedDir = $Folders }
    if ($extractedDir) {
        Rename-Item -Path $extractedDir.FullName -NewName "jre"
        Write-Host "Java installed successfully!" -ForegroundColor Green
    } else {
        Write-Error "Could not find extracted Java directory."
    }
} catch {
    Write-Error "Failed to install Java: $_"
} finally {
    if (Test-Path $ZipPath) { Remove-Item $ZipPath }
}
'@
    $PSInstaller | Out-File -FilePath "$Dest\install_dependencies.ps1" -Encoding ascii

    # Create README
    $Readme = @'
Race Coordinator 2
==================

Prerequisites:
- Java Runtime Environment (JRE) 8 or newer.

Installation/Running:
- Mac: Double-click start_mac.command
- Windows: Double-click start_win.bat
- Linux / Raspberry Pi / Arduino Uno Q: Run ./start_linux_rpi.sh

Windows Installation Note:
If Java is not found, run setup_windows.bat. 
(Offline version includes pre-bundled Java for no-internet installations).

Troubleshooting:
- Ensure port 7070 (Web) is free.
'@
    $Readme | Out-File -FilePath "$Dest\README.txt" -Encoding ascii
    
    # Set executable permissions for Unix scripts
    if (Get-Command chmod -ErrorAction SilentlyContinue) {
        Exec { chmod +x "$Dest\start_mac.command" }
        Exec { chmod +x "$Dest\start_linux_rpi.sh" }
    }
}

Write-Host "Generating scripts for standard distribution..." -ForegroundColor Gray
Create-Scripts "release\RaceCoordinator"
Write-Host "Generating scripts for offline distribution..." -ForegroundColor Gray
Create-Scripts "release\RaceCoordinator_Offline"

# 6. Create Zip packages
Write-Host "Creating Zip packages..." -ForegroundColor Yellow
Compress-Archive -Path "release\RaceCoordinator\*" -DestinationPath "release\RaceCoordinator_Universal.zip" -Force
Compress-Archive -Path "release\RaceCoordinator_Offline\*" -DestinationPath "release\RaceCoordinator_Windows_Offline.zip" -Force

# 7. Create Windows Installer (.exe) with Inno Setup
$ISCC = "${env:ProgramFiles(x86)}\Inno Setup 6\iscc.exe"
if (Get-Command iscc -ErrorAction SilentlyContinue) {
    Write-Host "Creating Windows Installer (.exe) using Inno Setup..." -ForegroundColor Cyan
    Exec { iscc installer_online.iss }
    Exec { iscc installer_offline.iss }
} elseif (Test-Path $ISCC) {
    Write-Host "Creating Windows Installer (.exe) using Inno Setup (found in default path)..." -ForegroundColor Cyan
    Exec { & $ISCC installer_online.iss }
    Exec { & $ISCC installer_offline.iss }
} else {
    Write-Warning "Inno Setup (iscc) not found. Skipping .exe installer creation."
    Write-Host "To build the .exe installer, install Inno Setup and run: iscc installer_online.iss, etc."
}

Write-Host "Build Complete!" -ForegroundColor Green
Write-Host "Artifacts in 'release/' directory."
