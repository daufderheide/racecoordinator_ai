; Race Coordinator 2 Common Installer Definitions
; This file is included by installer_offline.iss and installer_online.iss

#define MyAppName "Race Coordinator 2"
#define MyAppVersion "0.0.0_dev"
#define MyAppPublisher "Antigravity"
#define MyAppURL "http://localhost:7070"
#define MyAppExeName "RaceCoordinator.jar"

[Setup]
AppId={{D8E7F6A5-4B3C-4D2E-9F1A-0B2C3D4E5F67}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
Compression=lzma2/fast
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
SetupIconFile=client\src\favicon.ico
ArchitecturesInstallIn64BitMode=x64
ChangesAssociations=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
; Server JAR
Source: "release\RaceCoordinator\RaceCoordinator.jar"; DestDir: "{app}"; Flags: ignoreversion
; Scripts
Source: "release\RaceCoordinator\start_win.vbs"; DestDir: "{app}"; Flags: ignoreversion
Source: "release\RaceCoordinator\start_win.bat"; DestDir: "{app}"; Flags: ignoreversion
; Web Client Files
Source: "release\RaceCoordinator\web\*"; DestDir: "{app}\server\web"; Flags: ignoreversion recursesubdirs createallsubdirs
; Arduino Resources
Source: "release\RaceCoordinator\arduino\*"; DestDir: "{app}\arduino"; Flags: ignoreversion recursesubdirs createallsubdirs
; Native Libs
Source: "release\RaceCoordinator\lib\*"; DestDir: "{app}\lib"; Flags: ignoreversion recursesubdirs createallsubdirs
; VC++ Redistributables
Source: "release\RaceCoordinator\vc_redist.x64.exe"; DestDir: "{tmp}"; Flags: ignoreversion skipifsourcedoesntexist; Check: IsWindows10OrNewer
Source: "release\RaceCoordinator\vcredist_x86.exe"; DestDir: "{tmp}"; Flags: ignoreversion skipifsourcedoesntexist; Check: not IsWindows10OrNewer

[Icons]
; Desktop Icons
Name: "{autodesktop}\{#MyAppName}"; Filename: "{sys}\wscript.exe"; Parameters: "{code:GetShortcutParameters}"; \
    IconFilename: "{app}\server\web\favicon.ico"; WorkingDir: "{app}"

; Start Menu Icons
Name: "{group}\{#MyAppName}"; Filename: "{sys}\wscript.exe"; Parameters: "{code:GetShortcutParameters}"; \
    IconFilename: "{app}\server\web\favicon.ico"; WorkingDir: "{app}"

Name: "{group}\Uninstall {#MyAppName}"; Filename: "{uninstallexe}"

[InstallDelete]
; Clean up obsolete portable setup scripts if present from previous installations
Type: files; Name: "{app}\install_dependencies.ps1"
Type: files; Name: "{app}\setup_windows.bat"
; Remove previous hashed web client bundles before installing updated web assets
Type: filesandordirs; Name: "{app}\server\web"
; Remove legacy Race Coordinator AI shortcuts left over from v1.x
Type: files; Name: "{autodesktop}\Race Coordinator AI.lnk"
Type: files; Name: "{userdesktop}\Race Coordinator AI.lnk"
Type: files; Name: "{commondesktop}\Race Coordinator AI.lnk"
Type: files; Name: "{userprograms}\Race Coordinator AI.lnk"
Type: files; Name: "{commonprograms}\Race Coordinator AI.lnk"
Type: filesandordirs; Name: "{userprograms}\Race Coordinator AI"
Type: filesandordirs; Name: "{commonprograms}\Race Coordinator AI"

[UninstallDelete]
Type: files; Name: "{app}\install_java.log"
Type: files; Name: "{app}\install_dependencies.ps1"
Type: files; Name: "{app}\setup_windows.bat"
Type: filesandordirs; Name: "{app}\jre"

[Dirs]
; Writable data directory in ProgramData
Name: "{commonappdata}\{#MyAppName}"; Permissions: users-full
Name: "{commonappdata}\{#MyAppName}\server_temp"; Permissions: users-full

[Run]
; Install VC++ Redistributable before launching
Filename: "{tmp}\vc_redist.x64.exe"; Parameters: "/install /quiet /norestart"; Check: NeedsVCRedist64; StatusMsg: "Installing Visual C++ Redistributable..."; Flags: waituntilterminated skipifdoesntexist
Filename: "{tmp}\vcredist_x86.exe"; Parameters: "/install /quiet /norestart"; Check: NeedsVCRedist86; StatusMsg: "Installing Visual C++ 2013 Redistributable..."; Flags: waituntilterminated skipifdoesntexist

; Server
Filename: "{sys}\wscript.exe"; Parameters: "{code:GetShortcutParameters}"; WorkingDir: "{app}"; Description: "Launch {#MyAppName}"; Flags: nowait postinstall skipifsilent; Check: not IsRestartAppRequested
Filename: "{sys}\wscript.exe"; Parameters: "{code:GetShortcutParameters} --headless"; WorkingDir: "{app}"; Flags: nowait; Check: IsRestartAppRequested

[Code]
var
  PreservedTrailingArgs: String;
  PreservedShortcutChecked: Boolean;
  PreservedCustomPort: String;

procedure PreserveExistingShortcutArgs;
var
  ResultCode: Integer;
  TempFile: String;
  ParamsFromFile: String;
  AnsiParamsFromFile: AnsiString;
  VbsPos: Integer;
  TrailingArgs: String;
  PortPos: Integer;
  PortRest: String;
  SpacePos: Integer;
begin
  if PreservedShortcutChecked then
    Exit;

  PreservedShortcutChecked := True;
  PreservedTrailingArgs := '';
  PreservedCustomPort := '';
  TempFile := ExpandConstant('{tmp}\existing_shortcut_args.txt');

  // Check RC 2 shortcuts first, then fall back to legacy RC AI shortcuts for custom --port args
  Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -Command "' +
    '$paths = @(' +
      '''' + ExpandConstant('{autodesktop}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{userdesktop}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{commondesktop}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{commonprograms}\{#MyAppName}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{userprograms}\{#MyAppName}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{userprograms}\{#MyAppName}.lnk') + ''', ' +
      '''' + ExpandConstant('{autodesktop}\Race Coordinator AI.lnk') + ''', ' +
      '''' + ExpandConstant('{userdesktop}\Race Coordinator AI.lnk') + ''', ' +
      '''' + ExpandConstant('{commondesktop}\Race Coordinator AI.lnk') + ''', ' +
      '''' + ExpandConstant('{commonprograms}\Race Coordinator AI\Race Coordinator AI.lnk') + ''', ' +
      '''' + ExpandConstant('{userprograms}\Race Coordinator AI\Race Coordinator AI.lnk') + ''', ' +
      '''' + ExpandConstant('{userprograms}\Race Coordinator AI.lnk') + '''' +
    '); ' +
    '$shell = New-Object -ComObject WScript.Shell; ' +
    'foreach ($p in $paths) { if (Test-Path $p) { $sc = $shell.CreateShortcut($p); if ($sc.Arguments -and ($sc.Arguments -like ''*--port*'')) { Out-File -FilePath ''' + TempFile + ''' -InputObject $sc.Arguments -Encoding ascii; break; } } }' +
    '"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);

  if FileExists(TempFile) then
  begin
    LoadStringFromFile(TempFile, AnsiParamsFromFile);
    DeleteFile(TempFile);
    ParamsFromFile := Trim(String(AnsiParamsFromFile));
  end;

  if (ParamsFromFile <> '') and (Pos('--port', ParamsFromFile) > 0) then
  begin
    VbsPos := Pos('start_win.vbs', ParamsFromFile);
    if VbsPos > 0 then
      TrailingArgs := Copy(ParamsFromFile, VbsPos + 13, Length(ParamsFromFile))
    else
      TrailingArgs := ParamsFromFile;

    // Strip out all existing double quotes from TrailingArgs to prevent malformed quoting
    StringChangeEx(TrailingArgs, '"', '', True);
    TrailingArgs := Trim(TrailingArgs);

    if Pos('--port', TrailingArgs) > 0 then
    begin
      PreservedTrailingArgs := TrailingArgs;
      PortPos := Pos('--port', TrailingArgs);
      PortRest := Trim(Copy(TrailingArgs, PortPos + 6, Length(TrailingArgs)));
      if Pos('=', PortRest) = 1 then
        PortRest := Trim(Copy(PortRest, 2, Length(PortRest)));
      SpacePos := Pos(' ', PortRest);
      if SpacePos > 0 then
        PortRest := Copy(PortRest, 1, SpacePos - 1);
      if StrToIntDef(PortRest, 0) > 0 then
        PreservedCustomPort := PortRest;
    end;
  end;

  if PreservedTrailingArgs = '' then
  begin
    Log('Using default shortcut parameters: --port 7070');
    PreservedTrailingArgs := '--port 7070';
  end
  else
  begin
    Log('Preserving existing user shortcut parameters: ' + PreservedTrailingArgs);
  end;

  if PreservedCustomPort = '' then
    PreservedCustomPort := '7070';
end;

function GetShortcutParameters(Param: String): String;
begin
  PreserveExistingShortcutArgs;
  Result := '"' + ExpandConstant('{app}\start_win.vbs') + '" ' + PreservedTrailingArgs;
end;

function KillProcesses: Boolean;
var
  ResultCode: Integer;
  PortList: String;
  PortCmd: String;
  WmiCmd: String;
begin
  Result := True;
  // Kill java/javaw processes that might be using our ports or files.
  Log('Attempting to kill existing Race Coordinator 2 processes...');

  if (PreservedCustomPort <> '') and (PreservedCustomPort <> '7070') then
    PortList := '7070, ' + PreservedCustomPort
  else
    PortList := '7070';

  PortCmd :=
    '$ports = @(' + PortList + '); ' +
    'foreach ($p in $ports) { ' +
    '  Get-NetTCPConnection -LocalPort $p -ErrorAction SilentlyContinue | ForEach-Object { ' +
    '    $procId = $_.OwningProcess; ' +
    '    if ($procId -gt 4) { Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue; Wait-Process -Id $procId -Timeout 5 -ErrorAction SilentlyContinue } ' +
    '  } ' +
    '}';
  Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -Command "' + PortCmd + '"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);

  // Fallback by process name + command line (covers javaw.exe as well as java.exe across PS 2.0-7+)
  WmiCmd :=
    '$procs = Get-CimInstance Win32_Process -ErrorAction SilentlyContinue; ' +
    'if (-not $procs) { $procs = Get-WmiObject Win32_Process -ErrorAction SilentlyContinue }; ' +
    '$procs | Where-Object { ($_.Name -ieq ''java.exe'' -or $_.Name -ieq ''javaw.exe'') -and $_.CommandLine -like ''*RaceCoordinator*'' } | ForEach-Object { ' +
    '  Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue; ' +
    '  Wait-Process -Id $_.ProcessId -Timeout 5 -ErrorAction SilentlyContinue ' +
    '}';
  Exec('powershell.exe', '-NoProfile -ExecutionPolicy Bypass -Command "' + WmiCmd + '"', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
end;

function TryGetLegacyUninstallInfo(var UninstallStr, InstallLoc: String): Boolean;
var
  SubKey: String;
begin
  SubKey := 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{C6F6F6F6-E6E6-4E4E-A7A7-9D9D9D9D9D9D}_is1';
  InstallLoc := '';
  Result := RegQueryStringValue(HKLM, SubKey, 'UninstallString', UninstallStr);
  if Result then
    RegQueryStringValue(HKLM, SubKey, 'InstallLocation', InstallLoc);

  if (not Result) and IsWin64 then
  begin
    Result := RegQueryStringValue(HKLM64, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKLM64, SubKey, 'InstallLocation', InstallLoc);
  end;
  if not Result then
  begin
    Result := RegQueryStringValue(HKCU, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKCU, SubKey, 'InstallLocation', InstallLoc);
  end;
  if (not Result) and IsWin64 then
  begin
    Result := RegQueryStringValue(HKCU64, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKCU64, SubKey, 'InstallLocation', InstallLoc);
  end;
end;

procedure CleanupLegacyDirIfSafe(const DirPath: String);
var
  CleanDir: String;
  CleanAppDir: String;
begin
  CleanDir := RemoveBackslashUnlessRoot(Trim(DirPath));
  CleanAppDir := RemoveBackslashUnlessRoot(Trim(ExpandConstant('{app}')));
  if (CleanDir <> '') and (CompareText(CleanDir, CleanAppDir) <> 0) and DirExists(CleanDir) then
  begin
    Log('Removing remaining legacy Race Coordinator AI directory: ' + CleanDir);
    DelTree(CleanDir, True, True, True);
  end;
end;

procedure UninstallLegacyRcAi;
var
  UninstallExe: String;
  LegacyInstallDir: String;
  ResultCode: Integer;
begin
  if TryGetLegacyUninstallInfo(UninstallExe, LegacyInstallDir) then
  begin
    StringChangeEx(UninstallExe, '"', '', True);
    UninstallExe := Trim(UninstallExe);
    if (UninstallExe <> '') and FileExists(UninstallExe) then
    begin
      if LegacyInstallDir = '' then
        LegacyInstallDir := ExtractFileDir(UninstallExe);
      Log('Uninstalling legacy Race Coordinator AI installation: ' + UninstallExe);
      Exec(UninstallExe, '/SILENT /NORESTART /SUPPRESSMSGBOXES', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
      Log('Legacy uninstall completed with code: ' + IntToStr(ResultCode));
      CleanupLegacyDirIfSafe(LegacyInstallDir);
    end;
  end;
  CleanupLegacyDirIfSafe(ExpandConstant('{autopf}\Race Coordinator AI'));
end;

function TryGetLegacyUninstallInfo(var UninstallStr, InstallLoc: String): Boolean;
var
  SubKey: String;
begin
  SubKey := 'SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\{C6F6F6F6-E6E6-4E4E-A7A7-9D9D9D9D9D9D}_is1';
  InstallLoc := '';
  Result := RegQueryStringValue(HKLM, SubKey, 'UninstallString', UninstallStr);
  if Result then
    RegQueryStringValue(HKLM, SubKey, 'InstallLocation', InstallLoc);

  if (not Result) and IsWin64 then
  begin
    Result := RegQueryStringValue(HKLM64, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKLM64, SubKey, 'InstallLocation', InstallLoc);
  end;
  if not Result then
  begin
    Result := RegQueryStringValue(HKCU, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKCU, SubKey, 'InstallLocation', InstallLoc);
  end;
  if (not Result) and IsWin64 then
  begin
    Result := RegQueryStringValue(HKCU64, SubKey, 'UninstallString', UninstallStr);
    if Result then
      RegQueryStringValue(HKCU64, SubKey, 'InstallLocation', InstallLoc);
  end;
end;

procedure CleanupLegacyDirIfSafe(const DirPath: String);
var
  CleanDir: String;
  CleanAppDir: String;
begin
  CleanDir := RemoveBackslashUnlessRoot(Trim(DirPath));
  CleanAppDir := RemoveBackslashUnlessRoot(Trim(ExpandConstant('{app}')));
  if (CleanDir <> '') and (CompareText(CleanDir, CleanAppDir) <> 0) and DirExists(CleanDir) then
  begin
    Log('Removing remaining legacy Race Coordinator AI directory: ' + CleanDir);
    DelTree(CleanDir, True, True, True);
  end;
end;

procedure UninstallLegacyRcAi;
var
  UninstallExe: String;
  LegacyInstallDir: String;
  ResultCode: Integer;
begin
  if TryGetLegacyUninstallInfo(UninstallExe, LegacyInstallDir) then
  begin
    StringChangeEx(UninstallExe, '"', '', True);
    UninstallExe := Trim(UninstallExe);
    if (UninstallExe <> '') and FileExists(UninstallExe) then
    begin
      if LegacyInstallDir = '' then
        LegacyInstallDir := ExtractFileDir(UninstallExe);
      Log('Uninstalling legacy Race Coordinator AI installation: ' + UninstallExe);
      Exec(UninstallExe, '/SILENT /NORESTART /SUPPRESSMSGBOXES', '', SW_HIDE, ewWaitUntilTerminated, ResultCode);
      Log('Legacy uninstall completed with code: ' + IntToStr(ResultCode));
      CleanupLegacyDirIfSafe(LegacyInstallDir);
    end;
  end;
  CleanupLegacyDirIfSafe(ExpandConstant('{autopf}\Race Coordinator AI'));
end;

function IsWindows10OrNewer: Boolean;
var
  Version: TWindowsVersion;
begin
  GetWindowsVersionEx(Version);
  // Windows 10 is version 10.0
  Result := (Version.Major >= 10);
end;

function IsVCRedist64Installed: Boolean;
begin
  Result := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64');
  if (not Result) and IsWin64 then
    Result := RegKeyExists(HKLM64, 'SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64');
end;

function IsVCRedist86Installed: Boolean;
begin
  Result := RegKeyExists(HKLM, 'SOFTWARE\Microsoft\VisualStudio\12.0\VC\Runtimes\x86');
  if (not Result) and IsWin64 then
    Result := RegKeyExists(HKLM64, 'SOFTWARE\Microsoft\VisualStudio\12.0\VC\Runtimes\x86');
end;

function NeedsVCRedist64: Boolean;
begin
  if not IsWindows10OrNewer then
    Result := False
  else
    Result := not IsVCRedist64Installed;
end;

function NeedsVCRedist86: Boolean;
begin
  if IsWindows10OrNewer then
    Result := False
  else
    Result := not IsVCRedist86Installed;
end;

function IsRestartAppRequested: Boolean;
var
  i: Integer;
begin
  Result := False;
  for i := 1 to ParamCount do
  begin
    if CompareText(ParamStr(i), '/RESTARTAPP') = 0 then
    begin
      Result := True;
      Exit;
    end;
  end;
end;

function InitializeSetup: Boolean;
begin
  PreserveExistingShortcutArgs;
  KillProcesses;
  Result := True;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  PreserveExistingShortcutArgs;
  KillProcesses;
  UninstallLegacyRcAi;
  Result := '';
end;

function InitializeUninstall: Boolean;
begin
  KillProcesses;
  Result := True;
end;

function GetRequiredJavaVersion(IsModernOS: Boolean): String;
begin
  if IsModernOS then Result := '17' else Result := '8';
end;

function IsJavaInstalled(IsModernOS: Boolean): Boolean;
var
  VersionFile: String;
  InstalledVersion: AnsiString;
begin
  VersionFile := ExpandConstant('{app}\jre\.rc2_version');
  if FileExists(VersionFile) then
  begin
    LoadStringFromFile(VersionFile, InstalledVersion);
    if Trim(String(InstalledVersion)) = GetRequiredJavaVersion(IsModernOS) then
    begin
      if FileExists(ExpandConstant('{app}\jre\bin\java.exe')) and FileExists(ExpandConstant('{app}\jre\bin\management.dll')) then
      begin
        Result := True;
        Exit;
      end;
    end;
  end;

  if IsModernOS then
  begin
    Result := RegKeyExists(HKLM, 'SOFTWARE\Eclipse Foundation\JDK\17\jre') or 
              RegKeyExists(HKLM, 'SOFTWARE\JavaSoft\JDK\17');
    if (not Result) and IsWin64 then
      Result := RegKeyExists(HKLM64, 'SOFTWARE\Eclipse Foundation\JDK\17\jre') or 
                RegKeyExists(HKLM64, 'SOFTWARE\JavaSoft\JDK\17');
  end
  else
  begin
    Result := RegKeyExists(HKLM, 'SOFTWARE\JavaSoft\Java Runtime Environment\1.8');
    if (not Result) and IsWin64 then
      Result := RegKeyExists(HKLM64, 'SOFTWARE\JavaSoft\Java Runtime Environment\1.8');
  end;
end;

function NeedsModernJava: Boolean;
begin
  Result := IsWindows10OrNewer() and not IsJavaInstalled(True);
end;

function NeedsLegacyJava: Boolean;
begin
  Result := (not IsWindows10OrNewer()) and not IsJavaInstalled(False);
end;

