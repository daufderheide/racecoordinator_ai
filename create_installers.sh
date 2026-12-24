#!/bin/bash
set -e

# Use a separate build directory for release builds to avoid the IDE's background
# Java compiler racing with Maven (the IDE watches target_dist from pom.xml).
RELEASE_BUILD_DIR="target_release"

echo "Building Race Coordinator 2 Release..."

# 0. Check for Analytics Credentials
ANALYTICS_FILE="server/src/main/resources/analytics.properties"
if [ ! -f "$ANALYTICS_FILE" ]; then
    echo "ERROR: $ANALYTICS_FILE is missing!"
    echo "This file is required for analytics to work in the production build."
    echo "Please create it using the keys from the secure vault before publishing a release."
    exit 1
fi

# 0.5. Configure Version in Files if RELEASE_VERSION is specified
RELEASE_VERSION="${VERSION:-}"
if [ -z "$RELEASE_VERSION" ] && [ -f "VERSION" ]; then
    RELEASE_VERSION=$(cat VERSION | tr -d '\r\n')
fi

if [ -n "$RELEASE_VERSION" ] && [ "$RELEASE_VERSION" != "0.0.0_dev" ]; then
    echo "Configuring codebase version to $RELEASE_VERSION..."
    sed -i.bak "s/\"version\": \".*\"/\"version\": \"$RELEASE_VERSION\"/" client/package.json && rm -f client/package.json.bak
    sed -i.bak "s/#define MyAppVersion \".*\"/#define MyAppVersion \"$RELEASE_VERSION\"/" installer_base.iss && rm -f installer_base.iss.bak
    sed -i.bak "s/SERVER_VERSION = \".*\";/SERVER_VERSION = \"$RELEASE_VERSION\";/" server/src/main/java/com/antigravity/App.java && rm -f server/src/main/java/com/antigravity/App.java.bak
    sed -i.bak "s/CLIENT_VERSION_BUILD: string = \".*\";/CLIENT_VERSION_BUILD: string = \"$RELEASE_VERSION\";/" client/src/app/version.ts && rm -f client/src/app/version.ts.bak
fi

# 1. Clean and Build Client
echo "Building Client..."
cd client
NPM_CONFIG_CACHE="$(pwd)/.npm_cache" npm install
npm run build
cd ..

# 2. Clean and Build Server (Modern and Legacy versions)
echo "Building Server (Modern - Java 11)..."
cd server
mvn clean -Dbuild.dist.dir=$RELEASE_BUILD_DIR
chmod +x generate_protos.sh
PROTO_DEST_DIR="$(pwd)/$RELEASE_BUILD_DIR" ./generate_protos.sh --server-only
mvn package -Dmaven.test.skip=true -Dbuild.dist.dir=$RELEASE_BUILD_DIR -DskipProtobuf=true
cd ..

# Initialize Release Structure
echo "Creating Release Structure..."
rm -rf release 2>/dev/null || true
mkdir -p release/RaceCoordinator/web
mkdir -p release/RaceCoordinator/jre8
mkdir -p release/RaceCoordinator/jre17
mkdir -p release/RaceCoordinator_Offline/web

# Copy Modern Artifacts
cp server/$RELEASE_BUILD_DIR/server-1.0-SNAPSHOT.jar release/RaceCoordinator/RaceCoordinator.jar
cp -r client/dist/client/* release/RaceCoordinator/web/
cp -r server/src/main/resources/arduino release/RaceCoordinator/
cp -r server/lib release/RaceCoordinator/lib

echo "Building Server (Legacy - Java 1.8 Profile)..."
cd server
mvn clean -Dbuild.dist.dir=$RELEASE_BUILD_DIR
PROTO_DEST_DIR="$(pwd)/$RELEASE_BUILD_DIR" ./generate_protos.sh --server-only
mvn package -Plegacy -Dmaven.test.skip=true -Dbuild.dist.dir=$RELEASE_BUILD_DIR -DskipProtobuf=true
cd ..

# Copy Legacy Artifacts
cp server/$RELEASE_BUILD_DIR/server-1.0-SNAPSHOT.jar release/RaceCoordinator_Offline/RaceCoordinator.jar
cp -r client/dist/client/* release/RaceCoordinator_Offline/web/
cp -r server/src/main/resources/arduino release/RaceCoordinator_Offline/
cp -r server/lib release/RaceCoordinator_Offline/lib

# Bundle Help Center into Release Web Directory
echo "Checking Help Center..."
if command -v mkdocs >/dev/null 2>&1; then
    echo "Building Help Center with MkDocs..."
    mkdocs build --config-file help_center/mkdocs.yml
elif python3 -m mkdocs --version >/dev/null 2>&1; then
    echo "Building Help Center with python3 -m mkdocs..."
    python3 -m mkdocs build --config-file help_center/mkdocs.yml
fi

if [ -d "help_center/site" ]; then
    echo "Bundling Help Center into release web assets..."
    mkdir -p release/RaceCoordinator/web/help
    cp -r help_center/site/* release/RaceCoordinator/web/help/
    mkdir -p release/RaceCoordinator_Offline/web/help
    cp -r help_center/site/* release/RaceCoordinator_Offline/web/help/
else
    echo "WARNING: help_center/site directory not found. Offline help center will not be included."
fi

# 3. Download Dependencies for Offline Installer
echo "Downloading Dependencies for Offline Installer..."
mkdir build_cache 2>/dev/null || true

# Java 8 (x86/32-bit for XP/7 Compatibility)
if [ ! -s build_cache/java8.zip ]; then
    echo "Downloading Java 8..."
    curl -L "https://api.adoptium.net/v3/binary/latest/8/ga/windows/x86/jdk/hotspot/normal/eclipse?project=jdk" -o build_cache/java8.zip || echo "Warning: Java 8 download failed"
fi

# Java 17 (x64 for Win 10/11)
if [ ! -s build_cache/java17.zip ]; then
    echo "Downloading Java 17..."
    curl -L "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk" -o build_cache/java17.zip || echo "Warning: Java 17 download failed"
fi

# VC++ Redist 2015-2022 (x64)
if [ ! -s build_cache/vc_redist.x64.exe ]; then
    echo "Downloading VC++ Redistributable (x64)..."
    curl -L "https://aka.ms/vs/17/release/vc_redist.x64.exe" -o build_cache/vc_redist.x64.exe || echo "Warning: VC++ Redist download failed"
fi

# VC++ Redist 2013 (x86)
if [ ! -s build_cache/vcredist_x86.exe ]; then
    echo "Downloading VC++ Redistributable 2013 (x86)..."
    curl -L "https://aka.ms/highdpimfc2013x86enu" -o build_cache/vcredist_x86.exe || echo "Warning: VC++ Redist 2013 download failed"
fi

# 4. Extract and Bundle Dependencies
if [ -r build_cache/java8.zip ]; then
    cp build_cache/java8.zip release/RaceCoordinator_Offline/bundled_jre8.zip
    
    if [ ! -d build_cache/jre8_extracted ]; then
        echo "Extracting JRE 8 (Legacy Support) to cache..."
        unzip -q build_cache/java8.zip -d build_cache/temp_jre8
        mkdir -p build_cache/jre8_extracted
        mv build_cache/temp_jre8/*/* build_cache/jre8_extracted/
        rm -rf build_cache/temp_jre8
    fi
    echo "Copying JRE 8 to release..."
    cp -a build_cache/jre8_extracted/* release/RaceCoordinator/jre8/
fi


if [ -r build_cache/java17.zip ]; then
    cp build_cache/java17.zip release/RaceCoordinator_Offline/bundled_jre17.zip
    
    if [ ! -d build_cache/jre17_extracted ]; then
        echo "Extracting JRE 17 (Modern Support) to cache..."
        unzip -q build_cache/java17.zip -d build_cache/temp_jre17
        mkdir -p build_cache/jre17_extracted
        mv build_cache/temp_jre17/*/* build_cache/jre17_extracted/
        rm -rf build_cache/temp_jre17
    fi
    echo "Copying JRE 17 to release..."
    cp -a build_cache/jre17_extracted/* release/RaceCoordinator/jre17/
fi

if [ -f build_cache/vc_redist.x64.exe ]; then
    cp build_cache/vc_redist.x64.exe release/RaceCoordinator/vc_redist.x64.exe
fi

if [ -f build_cache/vcredist_x86.exe ]; then
    cp build_cache/vcredist_x86.exe release/RaceCoordinator/vcredist_x86.exe
fi

# 5. Create Launch Scripts

create_scripts() {
    local DEST_DIR=$1
    
    # Mac Launch Script
cat > "$DEST_DIR/start_mac.command" << 'EOF'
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
EOF
    chmod +x "$DEST_DIR/start_mac.command"

    # Linux / RPi Launch Script
    cat > "$DEST_DIR/start_linux_rpi.sh" << 'EOF'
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
EOF
    chmod +x "$DEST_DIR/start_linux_rpi.sh"

    # Windows Launch Script
    cat > "$DEST_DIR/start_win.bat" << 'EOF'
@echo off
setlocal
pushd "%~dp0"
if exist "%~dp0jre\bin\javaw.exe" (
    set "JAVA_CMD=%~dp0jre\bin\javaw.exe"
    goto :RunApp
)
java -version >nul 2>&1
if %errorlevel% equ 0 (
    set "JAVA_CMD=javaw"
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
start "" "%JAVA_CMD%" -jar RaceCoordinator.jar %*
popd
EOF

    cat > "$DEST_DIR/start_win.vbs" << 'EOF'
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
EOF

    # Windows Setup Script
    cat > "$DEST_DIR/setup_windows.bat" << 'EOF'
@echo off
pushd "%~dp0"
echo Running Race Coordinator 2 Setup...
PowerShell -NoProfile -ExecutionPolicy Bypass -Command "& '%~dp0install_dependencies.ps1'"
pause
popd
EOF

    # PowerShell Dependency Installer (Updated for Offline support)
    cat > "$DEST_DIR/install_dependencies.ps1" << 'EOF'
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
EOF

    # Create README
    cat > "$DEST_DIR/README.txt" << 'EOF'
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
EOF
}

echo "Generating scripts for standard distribution..."
create_scripts release/RaceCoordinator
echo "Generating scripts for offline distribution..."
create_scripts release/RaceCoordinator_Offline

if [ -n "$RELEASE_VERSION" ] && [ "$RELEASE_VERSION" != "0.0.0_dev" ]; then
    echo "Verifying release artifacts..."
    node scripts/verify_release_artifacts.js "$RELEASE_VERSION" release/RaceCoordinator/web server/src/main/java/com/antigravity/App.java installer_base.iss client/src/app/version.ts
fi

echo "Build Complete!"
echo "Artifacts in 'release/' directory."
