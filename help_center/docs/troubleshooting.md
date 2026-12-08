# Troubleshooting

!!! note "Content Coming Soon"
    This article is under development. Check back soon for detailed documentation.

## Overview

*Content coming soon.*

## Connection Issues

### Arduino Connection & Firmware Compatibility
- **Status Badge Grey (Disconnected)**: Ensure the Arduino is plugged in via USB, the proper COM / serial port is selected in Track Editor, and an approved sketch is loaded.
- **Supported Sketch Versions**: Race Coordinator AI works with both the **Race Coordinator AI sketch (`v2.1.0.x`)** and original **Race Coordinator 1.0 sketches (`v1.0.0.x`)**. If you already have an Arduino configured for Race Coordinator 1.0, you do not need to re-flash your board to use it with Race Coordinator AI.
- **RGB LEDs Disabled**: If you are using a Race Coordinator 1.0 sketch, all timing, relay, and sensor functions will work, but RGB LED strip options will be disabled. To enable addressable FastLED RGB lighting, upload the updated `racecoordinatorai_sketch.ino` (`v2.1.0.x`) to your Arduino.

### USB Interface Sleep & Disconnections Between Heats (Selective Suspend & Power Saving) {: #usb-sleep-prevention }
- **Symptom**: During pauses between heats, during lane rotation changes, or after the track has been idle for several minutes, the interface (Phidget, Arduino, Trackmate, or USB-to-serial bridge) drops its connection. When the next heat starts or cars trigger sensors, the interface reconnects and a notification banner appears: *"Interface Connected: Connection to the interface has been restored."*
- **Cause**: Modern operating systems (Windows, macOS, and Linux) use aggressive hardware power-saving policies for USB controllers and Human Interface Devices (HID). Even though Race Coordinator AI prevents system-level sleep, the operating system can independently cut power to idle USB ports, USB Root Hubs, and HID controllers (USB Selective Suspend) when no sensor events or data packets are transmitted for a short period.
- **Why This Cannot Be Fully Disabled Automatically by Software**: Device-level power management is enforced directly by the operating system kernel and hardware drivers. On Windows, modifying hardware device power properties requires elevated Administrator privileges (UAC) and altering protected system registry entries (`HKLM`), which standard applications cannot and should not do automatically without risking system stability or unexpected side effects on non-racing peripherals (such as wireless mice, keyboards, or Bluetooth adapters).
- **Resolution by Operating System**:

#### Windows 10 & Windows 11 (Recommended Permanent Fix)

##### 1. Disable Power Saving on USB & Human Interface Devices in Device Manager
This is the most critical and effective fix, especially for Phidgets and USB interfaces:
1. Right-click the **Start** button (or press `Win + X`) and choose **Device Manager**.
2. Expand **Human Interface Devices**:
    - Look for **USB Input Device** entries associated with your interface.
    - Right-click each one, select **Properties**, and click the **Power Management** tab.
    - **Uncheck** *"Allow the computer to turn off this device to save power"*, then click **OK**.
3. Expand **Universal Serial Bus controllers**:
    - Right-click each **USB Root Hub** and **Generic USB Hub**, select **Properties**, and click the **Power Management** tab.
    - **Uncheck** *"Allow the computer to turn off this device to save power"*, then click **OK**.
4. (For Arduino / USB Serial): Expand **Ports (COM & LPT)**:
    - Right-click your USB Serial port (e.g. *Arduino Uno*, *USB Serial Port (COMx)*), select **Properties**, and if a **Power Management** tab is present, **uncheck** *"Allow the computer to turn off this device to save power"*.

##### 2. Disable USB Selective Suspend in Windows Power Options
1. Open the Windows **Control Panel** and navigate to **Power Options** (or press `Win + R`, type `powercfg.cpl`, and press Enter).
2. Click **Change plan settings** next to your active power plan.
3. Click **Change advanced power settings**.
4. Expand **USB settings** -> **USB selective suspend setting**.
5. Set both **On battery** and **Plugged in** to **Disabled**.
6. Click **Apply** and then **OK**.

---

#### Linux & Raspberry Pi OS

##### 1. Disable Kernel USB Autosuspend
By default, the Linux kernel autosuspends idle USB devices after 2 seconds to save power:
- **On Ubuntu, Debian, or Linux Mint (GRUB)**:
    1. Edit your GRUB configuration: `sudo nano /etc/default/grub`.
    2. Add `usbcore.autosuspend=-1` to `GRUB_CMDLINE_LINUX_DEFAULT` (e.g., `GRUB_CMDLINE_LINUX_DEFAULT="quiet splash usbcore.autosuspend=-1"`).
    3. Update GRUB and reboot: `sudo update-grub && sudo reboot`.
- **On Raspberry Pi OS**:
    1. Open the boot command line file: `sudo nano /boot/firmware/cmdline.txt` (or `/boot/cmdline.txt` on older Raspberry Pi OS versions).
    2. Add `usbcore.autosuspend=-1` to the end of the line (all arguments must remain on a single line).
    3. Save and reboot: `sudo reboot`.

##### 2. Disable Autosuspend via Udev Rule (Alternative)
You can also prevent autosuspend for all USB devices by creating a udev rule:
1. Create a new rules file: `sudo nano /etc/udev/rules.d/50-usb-power.rules`
2. Add the following rule:
   ```text
   ACTION=="add", SUBSYSTEM=="usb", TEST=="power/control", ATTR{power/control}="on"
   ```
3. Reload udev rules: `sudo udevadm control --reload-rules && sudo udevadm trigger`

---

#### macOS

- **Energy Saver Settings**: Open **System Settings** -> **Displays** -> **Advanced...** (or **Energy Saver** on desktop Macs) and enable **"Prevent automatic sleeping when the display is off"**.
- **Use Powered USB Hubs**: macOS can limit current or place unpowered USB bus ports into low-power states when peripheral draw fluctuates. Always connect timing hardware through a powered USB hub (with its own dedicated AC wall adapter) rather than passive multi-adapters.

### Microcontroller Resets & Brownouts {: #microcontroller-brownout-resets }

- **Symptom**: During a race or practice session, an alert banner appears on Raceday: *"Microcontroller Reset Detected: The interface microcontroller unexpectedly reset during operation."* Clicking **Details** opens an alert dialog displaying the interface name, reset count, and timestamp of the most recent reset. If multiple resets occur in the same session, an alert note flags that frequent resets are occurring.
- **What Is Being Reported**: The microcontroller timing interface (such as an Arduino Uno, Nano, Mega, or compatible USB microcontroller) suffered an unexpected hardware reset or brownout while connected to Race Coordinator AI. This indicates that the onboard microcontroller processor experienced a momentary power dip or electrical noise transient that triggered its internal hardware reset line or Brown-Out Detection (BOD) circuit.

#### What Happens in Race Coordinator AI (RMS)
When a microcontroller resets unexpectedly during racing:
1. **Bootloader & Handshake**: The microcontroller restarts and sends a startup identification handshake and status ping to Race Coordinator AI.
2. **Automatic State Recovery**: Race Coordinator AI detects that the board was already connected and running. Instead of terminating the race, the RMS immediately reconfigures the microcontroller: re-applying input pin assignments, setting active-high/active-low polarity, applying debounce intervals, and restoring relay states to match the current heat status (e.g., track power ON).
3. **Protection Shield Window (250 ms)**: When an Arduino boots up, digital input pins can momentarily float or report default pull-up states before stabilizing. Race Coordinator AI activates a 250ms protection shield window immediately following an unexpected reset. During this window, static pin broadcasts are filtered out to prevent false lap counts, phantom lap times, or accidental track calls from being triggered by startup electrical noise.
4. **Impact on Racing — Possibility of Missed Laps**:
    - While Race Coordinator AI automatically recovers the connection and restores track power without aborting the heat, the microcontroller is **physically blind to sensor inputs** during its hardware reboot, bootloader sequence, and handshake negotiation (typically 200–500 milliseconds).
    - **Any slot car crossing a dead strip, optical sensor, or reed switch during this reset window will NOT be registered, resulting in missed laps.**
    - If resets happen repeatedly, lap counting and heat standings will become inaccurate, and drivers may notice brief power interruptions.

#### Common Causes
*Note: While the causes listed below represent the most frequent issues found in slot car track installations, every physical track is unique and there may be other electrical, environmental, or mechanical factors involved.*

1. **Relay Inductive Kickback (Back-EMF Spikes)**:
    - **The #1 cause of microcontroller brownouts in slot car racing.**
    - Relays contain electromagnetic coils that control track power. When a relay turns off (de-energizes) during a track call or heat end, the collapsing magnetic field in the coil generates a massive reverse voltage spike (hundreds of volts of back-EMF).
    - If the relay board does not have proper flyback diode protection, or shares power/ground directly with the Arduino, this high-voltage spike travels directly into the microcontroller, tripping its Brown-Out Detection (BOD) circuit or crashing the CPU.
2. **Track Call Button Wiring & Long Cable Antennas**:
    - Track call buttons mounted around a track often use long runs of unshielded wire (10–50+ feet).
    - These long wire runs act like antennas, picking up strong electromagnetic interference (EMI) from slot car motors, track rail arcing, and braid sparks.
    - Pressing or releasing a mechanical pushbutton without external pull-up resistors or debounce filtering can induce voltage transients directly onto the microcontroller input pins.
3. **USB 5V Bus Voltage Sag**:
    - Microcontrollers need a stable 4.5V–5.2V power supply to run reliably.
    - If the Arduino is connected to an unpowered USB hub, a front-panel PC USB port on a long internal cable, or a computer USB port sharing a heavily loaded 5V bus, the voltage can momentarily sag below the ATmega Brown-Out Detection threshold (typically 2.7V or 4.3V), forcing an immediate hardware reboot.
4. **High-Current Track Power EMI**:
    - Slot car motors draw high current and frequently generate electrical arcing between the motor brushes, guide braid, and track rails.
    - If sensor wires, button cables, or the microcontroller itself run closely parallel to track power wiring or variable DC power supplies, inductive and capacitive coupling can induce voltage spikes into the timing electronics.
5. **Shared AC Circuits & Inadequate Isolation**:
    - Powering the computer, track DC power supply, tire truers, or workshop tools from the same AC power outlet or power strip without surge filtering can conduct electrical transients through the computer power supply to the USB bus.
6. **Electrostatic Discharge (ESD)**:
    - In dry climates or carpeted rooms, cars lapping plastic track generate significant static electricity. When a marshal or driver touches a track call button or metal rail, static discharge can jump into the wiring and reset the board.

#### Potential Ways to Resolve the Problem

- **Install Flyback Diodes Across All Relay Coils**:
    - Solder a standard rectifier diode (such as a **1N4001**, **1N4004**, or **1N4007**) in reverse bias directly across each relay coil's DC terminals (cathode/banded end connected to +DC, anode connected to ground/-DC). This safely absorbs the back-EMF energy when the relay shuts off.
- **Use Opto-Isolated Relay Boards with Independent Power**:
    - Many 5V relay modules feature an optocoupler isolation jumper labeled **JD-VCC / VCC / GND**.
    - Remove the `JD-VCC` jumper. Connect the Arduino's 5V and signal pins to the control header, but power the relay coils independently by connecting a separate 5V DC wall adapter to `JD-VCC` and relay `GND`. This completely isolates the relay coil current from the Arduino's 5V power bus.
- **Add External Pull-Up Resistors & Capacitors to Call Buttons**:
    - Rather than relying solely on the Arduino's internal weak pull-up resistors (~20kΩ–50kΩ), install a **1kΩ to 4.7kΩ external pull-up resistor** between each button input pin and +5V at the Arduino terminal block.
    - Add a small **0.1 µF (100nF) ceramic capacitor** between each button pin and ground to filter out high-frequency EMI and mechanical switch contact bounce.
- **Use a Dedicated Externally Powered USB Hub**:
    - Connect the microcontroller to a powered USB hub that has its own AC wall adapter, rather than plugging directly into a PC or laptop USB port. A powered hub guarantees stable 5V current regardless of computer CPU or bus load.
- **Physically Separate Signal Wires from Track Power**:
    - Route sensor wires (infrared, photo, reed switches) and track call button wires at least 6 to 12 inches away from high-current track power rails and power supply cables.
    - Where signal wires must cross track power wires, cross them at **90-degree right angles** rather than running them in parallel.
- **Use Shielded Twisted-Pair Cabling**:
    - For long cable runs between the track and the microcontroller, use shielded twisted-pair cables (such as Cat5e/Cat6 STP or shielded audio cable). Connect the cable shield drain wire to ground at the microcontroller end only.
- **Dedicated AC Circuits**:
    - Plug the track DC power supply and the timing computer into separate AC outlets or use a quality surge protector / line conditioner to prevent motor noise from feeding back through the AC mains.


## Sensor Problems

*Content coming soon.*

## Display Issues

### Browser Compatibility & Blank Screen on Older Devices (Android < 9, Legacy Windows & Tablets) {: #browser-compatibility }
- **Symptom**: When opening Race Coordinator AI on an older tablet (such as Android 4.4 KitKat through Android 8 Oreo), legacy PC, or outdated browser, the screen remains completely blank, or displays the **Browser Not Supported** warning banner.
- **Cause**: Race Coordinator AI is built with modern Angular and ECMAScript (ES2020+), utilizing CSS Grid, CSS Custom Properties (`var(--...)`), ES modules, and modern JavaScript APIs (including `BigInt`, `globalThis`, `queueMicrotask`, optional chaining `?.`, nullish coalescing `??`, and private class fields `#x`). Browsers lacking these features cannot compile or run the web client.
- **Operating System & Browser Support**:

| Platform | Supported Versions & Minimum Browsers | Status | Notes |
| :--- | :--- | :---: | :--- |
| **Windows 10 / 11** | Current Google Chrome, Microsoft Edge, Mozilla Firefox | **Fully Supported** | Supported out-of-the-box with automatic browser updates. |
| **Windows 7 (SP1), 8, 8.1** | Google Chrome 109, Microsoft Edge 109, or Mozilla Firefox 115 ESR | **Supported** | Must use the final supported browser releases (Chrome 109 / Firefox 115 ESR). Internet Explorer is not supported. |
| **Windows XP / Vista** | Stock official browsers (Chrome 49, Firefox 52 ESR) | **Server Only** | Stock browsers lack ES2020+ and cannot run the client UI locally. However, the Race Coordinator AI Java server (JRE 8) runs in headless mode on XP/Vista to host races for remote tablets or modern PCs. |
| **Android** | Android 9.0+ with modern Google Chrome or System WebView | **Supported** | Google permanently discontinued Chrome/WebView updates on Android 8 and older. |
| **Apple iOS / iPadOS** | iOS 14.0+ (Safari / WebKit) | **Supported** | Apple WebKit engine with modern ECMAScript support. |
| **macOS** | macOS 10.15 (Catalina) through macOS 15+ (Safari 14+, Chrome, Firefox, Edge) | **Supported** | Fully compatible across Intel and Apple Silicon Macs. |
| **Linux** | Any modern distribution running Chrome, Chromium, or Firefox | **Supported** | Includes Raspberry Pi OS 64-bit and ARM64 single-board computers. |

- **Resolution & Recommendations**:
  - **Use a Supported Modern Browser**: Connect using Google Chrome, Microsoft Edge, Mozilla Firefox, or Apple Safari on a supported operating system (Android 9.0+, iOS 14+, Windows 7+, macOS, or Linux).
  - **Legacy Windows Setup (Win 7 / 8 / 8.1)**: If running on Windows 7 or 8, ensure you install **Google Chrome 109** or **Mozilla Firefox 115 ESR** rather than the retired Internet Explorer.
  - **Inexpensive Modern Tablets**: Budget modern tablets (e.g. Amazon Fire HD 8/10 or Walmart Onn 7"/8" tablets running Android 11–14) support modern Chrome and provide full performance at low cost.
  - **Remote Display / Screen Mirroring**: For older tablets or legacy terminals, you can run the Race Coordinator AI server on the host machine and mirror the screen using lightweight VNC or remote desktop tools (such as bVNC or AnyDesk).

## Automatic Update Issues {: #update-failures }

When checking for or installing updates from GitHub fails, Race Coordinator AI displays an error banner with the specific reason. You can always install the latest version manually from the [GitHub Releases Page](https://github.com/daufderheide/racecoordinator_ai/releases).

### DNS Resolution Failure (`Could not resolve host`) {: #update-dns-resolution }
- **Symptom**: Checking for or installing an update fails with *"Could not resolve host: api.github.com"* (or `github.com`), and the server log records `Failed to check for updates from GitHub: api.github.com`.
- **Cause**: The Race Coordinator AI server process (`javaw.exe` / `java`) cannot resolve the GitHub hostname via DNS. This happens when the track computer is offline, connected to an isolated track-only router, using a broken DNS/VPN/proxy configuration, or when Windows Firewall / antivirus blocks outbound DNS or HTTPS access for Java specifically (even when a browser or PowerShell works).
- **Resolution**:
  1. **Verify System DNS & Connectivity**: On Windows, run `Resolve-DnsName api.github.com` and `Test-NetConnection api.github.com -Port 443` in PowerShell. If those fail, check your internet connection, Wi-Fi/Ethernet gateway, or configure DNS (for example `1.1.1.1` or `8.8.8.8`).
  2. **Allow Java Through Windows Firewall / Antivirus**: If PowerShell or your browser can reach GitHub but Race Coordinator AI cannot, ensure `javaw.exe` (typically `C:\Program Files\Race Coordinator AI\jre\bin\javaw.exe`) is allowed for outbound connections in **Windows Security → Firewall & network protection** and any third-party security software, and verify your network profile is not blocking Java on a Public network.
  3. **Check Proxy Settings**: Run `netsh winhttp show proxy` and check for `HTTP_PROXY`, `HTTPS_PROXY`, `_JAVA_OPTIONS`, or `JAVA_TOOL_OPTIONS` environment variables pointing to an unreachable proxy.
  4. **Manual Update Fallback**: Download and run the latest installer directly from [GitHub Releases](https://github.com/daufderheide/racecoordinator_ai/releases).

### GitHub API Rate Limit (`HTTP 403` / `HTTP 429`) {: #update-rate-limit }
- **Symptom**: Update checks fail with *"GitHub API returned HTTP 403"* or *"HTTP 429"*.
- **Cause**: GitHub limits unauthenticated API requests to 60 requests per hour per public IP address. Repeated manual update checks or multiple devices sharing the same public IP (or VPN exit node) can temporarily exhaust this quota.
- **Resolution**: Wait up to an hour for the GitHub rate limit window to reset and click **Retry Update**, or download the latest release directly from [GitHub Releases](https://github.com/daufderheide/racecoordinator_ai/releases).

### Network, Proxy, Firewall, or Download Errors {: #update-network-connection }
- **Symptom**: Checking for or installing an update fails with a connection timeout, TLS/SSL error, connection reset, or HTTP error (such as `HTTP 404` or `HTTP 5xx`).
- **Cause**: An unstable internet connection, firewall/proxy interference, temporary GitHub outage, or insufficient permissions/disk space when saving or launching the installer.
- **Resolution**:
  1. Confirm you have an active internet connection and can open [GitHub Releases](https://github.com/daufderheide/racecoordinator_ai/releases) in your browser.
  2. Ensure outbound HTTPS (port 443) is permitted for Race Coordinator AI (`javaw.exe` / `java`) and that the system temporary folder is writable.
  3. Click **Retry Update**, or download and run the installer manually from [GitHub Releases](https://github.com/daufderheide/racecoordinator_ai/releases).

## Database Issues

*Content coming soon.*

## Getting Support

*Content coming soon.*

