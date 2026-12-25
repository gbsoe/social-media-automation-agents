# Install everything on the computer

Last updated: 25 December 2026 (version 8.4)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

From an empty computer to a first working chat. Plan about two hours, most of it waiting. Follow **one** path: Ubuntu, Mac mini or Windows. The commands come from the makers' own pages, but we have not run the whole path on a real computer yet.

## 1. Which system?

| | Ubuntu Desktop (our pick for a computer that does only this job) | Mac mini | Windows 11 |
|---|---|---|---|
| Price of the system | Free | Included | Usually included |
| Runs on | Low-cost Intel and AMD computers | Mac mini only | Low-cost Intel and AMD computers |
| Easiest to install | Medium: you make a USB stick | **Easiest** | Easy, usually already there |
| After a power cut, with nobody there | **Posting and weekly drafts both work without signing in** | Posting needs FileVault off. Weekly drafts need someone signed in | Works if the jobs are set to run without signing in |
| Pick it if | The computer is only for this | You want the least setup, or already have one | The computer already has Windows and does other work |

**System versions**

| System | Minimum | Use this for a new install | Why |
|---|---|---|---|
| Ubuntu Desktop | 22.04 LTS | **26.04 LTS** | 22.04 gets free security updates until May 2027, 24.04 until May 2029, 26.04 until May 2031. Version 20.04 still starts the tools, but its free updates ended in May 2025 |
| macOS | 15 (Sequoia) | **The newest one your Mac offers** | The tools start on 13.5, but Homebrew, which installs them, supports only 15 and newer |
| Windows | 10, version 1809 | **Windows 11** | Windows 10 no longer gets normal updates |

**Does everything in this guide work on Linux? Yes, going by the makers' pages.** Nothing had to be left out.

| Part | On Ubuntu |
|---|---|
| Claude Code | Yes, Ubuntu 20.04 or newer |
| OpenCode | Yes |
| Claude in Chrome | Yes, with Google Chrome on the normal desktop. Not inside "WSL" on Windows |
| HyperFrames and FFmpeg | Yes. A published test on Ubuntu 26.04 made a 10 second video in 10 to 26 seconds |
| Google Flow, ElevenLabs, TikTok Studio, YouTube Studio | They are websites, so they work in Chrome |
| Posting, checks and backup | Yes, with `cron`, which Ubuntu already has |

Three things to know:

- Use Ubuntu **Desktop**, not Server: Chrome needs a real screen session.
- Ubuntu 26.04 asks for at least 6 GB memory, so take 8 GB or more.
- Do not put Ubuntu on an Apple Mac mini (M1 or newer). Ubuntu's maker does not support it. Keep macOS there.

## 2. Path A: Ubuntu Desktop

### Put Ubuntu on the computer

You need: the computer, a second computer, and a USB stick of 8 GB or more.

> **Warning:** this erases the USB stick and everything on the new computer, also Windows. Copy anything that you want to keep first.

1. On the second computer, download **Ubuntu Desktop 26.04 LTS** from https://ubuntu.com/download/desktop.
2. Write it to the stick: with Rufus on Windows, or balenaEtcher on a Mac. The steps with pictures: https://ubuntu.com/desktop/docs/en/latest/how-to/create-a-bootable-usb-stick/
3. Put the stick in the new computer and start it. If Ubuntu does not appear, start again and press F12, F2, F10 or Escape to choose the stick.
4. Choose **Install Ubuntu**, then your language, keyboard and network.
5. Tick the box for third-party software. Choose **Erase disk and install Ubuntu**, and check that it is the right disk.
6. **Disk encryption:** with a passphrase, somebody must type it after every power cut, and nothing runs until then. Without it, a thief could read the disk. For a computer in a locked room, leave it off. If the computer stands where others can reach it, turn it on and accept the typing.
7. Make your account with a strong password, and keep "Require my password to log in" on.
8. Choose the time zone of the **brand's country**. Install, restart, and take the stick out.

### Install the programs

Open the app called **Terminal** and paste these one block at a time. It asks for your password. The letters stay invisible while you type.

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git unzip ffmpeg nodejs npm bubblewrap socat
```

```bash
cd ~/Downloads
curl -LO https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb
sudo apt install -y ./google-chrome-stable_current_amd64.deb
```

Then **one** of these two:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

```bash
curl -fsSL https://opencode.ai/v2/install | bash
```

Close the Terminal and open it again.

### Keep it running

1. **Never sleep:** Settings > Power, turn "Automatic Suspend" off. Then paste this, so that nothing else can put it to sleep:

   ```bash
   sudo systemctl mask sleep.target suspend.target hibernate.target hybrid-sleep.target
   ```
2. **Start again after a power cut:** restart, press F2 or Delete to open the start-up settings (BIOS), and look for "Restore on AC power loss" or "State after G3". Choose "Power on". The name differs for each maker.
3. **Signing in by itself: not needed on Ubuntu.** The posting, the checks, the backup and the weekly drafts start from `cron`, which works before anyone signs in. Only the Flow clips need you, and you are at the computer then anyway. So keep the password.
4. **Updates:** Ubuntu installs security updates by itself. Restart the computer once a month, after a post has gone out.

Go on with section 5.

## 3. Path B: Mac mini

Use a Mac mini M1, M2 or M4 with macOS 15 or newer. All three can take the newest macOS.

1. **Start it** and make your account. If you bought it used, erase it first: System Settings > General > Transfer or Reset > Erase All Content and Settings.
2. **Update:** System Settings > General > Software Update.
3. **Time zone:** System Settings > General > Date & Time. Choose the brand's country.
4. **Open Terminal** (press Command and Space, type Terminal) and install Homebrew, from https://brew.sh:

   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

   At the end it shows two or three lines under "Next steps". Copy and run those too.
5. **Install the programs:**

   ```bash
   brew install node ffmpeg git
   brew install --cask google-chrome
   ```

6. **Install your agent**, one of the two:

   ```bash
   curl -fsSL https://claude.ai/install.sh | bash
   ```

   ```bash
   curl -fsSL https://opencode.ai/v2/install | bash
   ```

7. **Never sleep, and start after a power cut:** System Settings > Energy. Turn on "Prevent automatic sleeping when the display is off" and "Start up automatically after a power failure".
8. **After a power cut, choose one:**

| Choice | What happens | The cost |
|---|---|---|
| **FileVault on, no automatic sign-in** (safer) | Nothing runs until someone types the password | Posts can be missed. They become `held`, never late |
| FileVault off, automatic sign-in on | Everything goes on by itself. Set it in System Settings > Users & Groups, "Automatically log in as" | Anyone who can reach the Mac can open everything on it, also `.env` and Chrome. Only for a locked room |

9. If a scheduled job cannot read the folder, macOS is protecting it. Keep the project folder directly in your home folder, not in Desktop or Documents.

Go on with section 5.

## 4. Path C: Windows 11

Windows 10 (version 1809 or newer) works for the tools, but Microsoft no longer gives it normal updates. Use Windows 11 if the computer can.

1. **Update:** Settings > Windows Update. Restart until nothing is left.
2. **Time zone:** Settings > Time & language. Choose the brand's country.
3. **Open PowerShell** (press the Windows key, type PowerShell) and install the programs:

   ```powershell
   winget install Google.Chrome
   winget install OpenJS.NodeJS.LTS
   winget install Gyan.FFmpeg
   winget install Git.Git
   ```

4. **Install your agent**, one of the two:
   - Claude Code:

     ```powershell
     irm https://claude.ai/install.ps1 | iex
     ```
   - OpenCode: the zip file for Windows from https://opencode.ai/docs. Unpack it, and let the agent add its folder to the PATH.
5. Close PowerShell and open it again.
6. **For Claude Code on Windows:** Git is needed here, because the locks in Step 4 are written for its command window. The line `"PowerShell"` in the `deny` list must stay: without it, Claude could run the same commands where those locks do not count. Windows has no sandbox here, so the approvals are less protected than on Ubuntu or a Mac (Step 4).
7. **Never sleep:** Settings > System > Power. Set sleep to Never. Or paste:

   ```powershell
   powercfg /change standby-timeout-ac 0
   powercfg /change hibernate-timeout-ac 0
   ```
8. **Start again after a power cut:** the same start-up setting (BIOS) as in path A.
9. **Jobs without signing in:** when the scheduled jobs are made in Step 11, open each one in Task Scheduler and choose "Run whether user is logged on or not". Windows asks for your password once. Then you do not need automatic sign-in.
10. Automatic sign-in is possible with Microsoft's Autologon tool, but Microsoft warns that anyone with administrator rights can read the stored password. We do not recommend it.

Work in normal Windows, not in WSL: Claude in Chrome does not work there.

## 5. For all three: Chrome, the folder and the first chat

1. **Make the folders.** One main folder, and in it one folder for each brand and country:

   ```
   your home folder/
     social/
       social-mybrand-sg/      one brand in one country, with all the guide files in it
       social-mybrand-id/      the next country, only when the first one runs well
     .config/
       social-mybrand-sg/      key files, for example from Google
   another drive/
     social-backup/            BACKUP_FOLDER, never on the same drive
   ```

   | System | Main folder |
   |---|---|
   | Ubuntu | `/home/you/social` |
   | Mac | `/Users/you/social` |
   | Windows | `C:\social` |

   To make them, type in the terminal:

   ```bash
   mkdir -p ~/social/social-mybrand-sg ~/.config/social-mybrand-sg
   ```

   On Windows, in PowerShell:

   ```powershell
   mkdir C:\social\social-mybrand-sg, $HOME\.config\social-mybrand-sg
   ```

   - **Not in Desktop, Documents or Downloads.** iCloud and OneDrive can move or lock files there, and a Mac can stop scheduled jobs from reading them.
   - **No spaces** and no special letters in the names.
   - **Open the agent in the brand's folder, never in `social/` itself.** Then it sees only that brand.
   - **Do not move a folder later.** The scheduled jobs hold its address.
2. **Open a terminal in it:** type `cd `, with a space, drag the brand's folder into the window, and press Enter.
3. **With Claude Code:**
   - Type `claude`, sign in with the brand's Claude account, and say yes when it asks whether you trust the folder.
   - Open Chrome and make a new profile called "Claude work". In that profile, install "Claude" from the [Chrome Web Store](https://chromewebstore.google.com/detail/claude/fcoeoabgfenejglbffodgkkbkcdhcgfn) and sign it in with the same Claude account.
   - Back in the chat, type `/chrome` and turn on "Enabled by default".
   - Which accounts may be signed in there: [guide-video-and-sound.md](guide-video-and-sound.md), section 3.
4. **With OpenCode:** save the locks first ([guide-opencode.md](guide-opencode.md), section 3), then type `opencode` and `/connect`. Chrome is in section 6 of that file.
5. **Say this first:** `Check this computer with guide-install.md, section 6.`
6. **Then begin:** `Read social-media-automation-guide.md and start with step 1.` With OpenCode, add: `I use OpenCode, so read guide-opencode.md too.`

From here on you need no more commands. You only open the chat.

**To open the chat with one click,** ask: "Make a shortcut on the desktop that opens this chat."

## 6. Check at the end

The agent runs these and shows a table with yes or no.

| Check | Good when |
|---|---|
| `node --version` | 22.19 or newer |
| `ffmpeg -version` | It shows a version |
| `git --version` | It shows a version |
| `claude --version` or `opencode --version` | Claude Code 2.1.295 or newer, or OpenCode 2 |
| `node tools/check_setup.mjs`, after the scripts are in the folder | It says that the computer is ready, with the sandbox |
| Chrome | `/chrome` says "Enabled". With OpenCode, the work window opens |
| Free space and memory | At least 50 GB and 8 GB |
| Time zone | The same as `TIMEZONE` in `config.md` |
| Sleep | Off |
| A test video, after Step 2 | `npx hyperframes doctor` shows no problem for Node.js, FFmpeg and Chrome, and a 5 second test video plays |

Then the person does two checks that the agent cannot do:

- [ ] **Power test:** after Step 11, pull the plug, wait a minute, and put it back. Do not sign in. Does the next check or the publisher's dry run appear in `reports/` within 15 minutes?
- [ ] **Overnight test:** leave it alone for a night. In the morning the chat still opens, and the jobs ran.

If a video takes long on a computer with 4 or more processor cores and 8 GB or more, the agent can add `--no-low-memory-mode --workers 4` to the render command. In the published test this cut 26 seconds to about 10.

## 7. If something does not work

| Problem | What to do |
|---|---|
| "command not found" after installing | Close the terminal and open a new one. If it stays, tell the agent, or see https://code.claude.com/docs/en/troubleshoot-install |
| Node.js is older than 22.19 | Ubuntu 24.04 and older have an old version. Install the newest LTS from https://nodejs.org/en/download |
| Chrome is "Not detected" | Restart Chrome and the agent. Check that the extension is in the profile that is open, with the same Claude account |
| The jobs do not run after a restart | Ubuntu: `systemctl status cron`. Mac: is someone signed in? Windows: point 9 in path C |
| The computer sleeps anyway | A laptop with a closed lid, or a second power setting. Keep the lid open and look again |

## 8. Pages used here

Read on 25 December 2026, some as copies from the days before.

- Ubuntu download: https://ubuntu.com/download/desktop
- Ubuntu update periods: https://ubuntu.com/about/release-cycle
- Homebrew: https://docs.brew.sh/Installation
- Node.js: https://github.com/nodejs/node/blob/v24.x/BUILDING.md
- Ubuntu installation: https://ubuntu.com/desktop/docs/en/latest/tutorial/install-ubuntu-desktop/
- Claude Code: https://code.claude.com/docs/en/setup
- Claude Code with Chrome: https://code.claude.com/docs/en/chrome
- OpenCode: https://opencode.ai/docs
- Mac energy settings: https://support.apple.com/guide/mac-help/change-energy-settings-mchlp1168/mac
- Mac automatic sign-in: https://support.apple.com/en-us/102316
- Windows Autologon: https://learn.microsoft.com/en-us/sysinternals/downloads/autologon
- HyperFrames on Ubuntu, with times: https://computingforgeeks.com/install-hyperframes-linux/
