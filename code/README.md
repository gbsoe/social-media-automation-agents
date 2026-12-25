# The scripts

Working code for the guide **Social media automation agents, using Claude Code and OpenCode**.
Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe)). License: Apache 2.0, see `LICENSE` and `NOTICE`. Read the [disclaimer](https://github.com/gbsoe/social-media-automation-agents/blob/main/DISCLAIMER.md) before you use it.

Version 0.9.2, 25 December 2026. Two independent checks were made, of 0.9.0 and of 0.9.1. What they found is corrected here, apart from the limits under "What stays open". The author runs his own setup of this automation live with OpenCode, on the real social media accounts of one project. These scripts are newer than that setup. **Their newest corrections (0.9.2) have not had an independent check yet. Start with a test account, not with your brand.**

An agent prepares the posts. A person approves them in the chat with a 4-digit number. A plain script without AI posts only what was approved. No npm packages are needed.

## What you need

- Node.js 22.19 or newer
- FFmpeg (it brings `ffprobe` too)
- Claude Code 2.1.295 or newer, or OpenCode 2, for the drafts. `claude update` brings the newest one
- For Claude Code on Linux, and in WSL2 on Windows: `sudo apt-get install bubblewrap socat`. They make the sandbox that keeps the approval key away from the agent. A Mac needs nothing extra
- On Linux, for Reddit: `wl-clipboard` or `xclip`, so that the text can be copied

## Install

1. Make the folder for one brand and one country, such as `~/social/social-mybrand-sg`, and copy everything here into it. Copy the names that start with a dot too: `.claude`, `.opencode`, `.env.example`, `.gitattributes`.
2. Put the guide files in the same folder. The weekly job reads `social-media-automation-guide.md`.
3. Copy `config.example.md` to `config.md` and fill it in. `FACEBOOK_PAGE_ID` and `YOUTUBE_CHANNEL` are ids, not names, because two accounts can have the same name. `DISCLAIMER_ACCEPTED` is for the person who read and accepted the disclaimer.
4. Copy `.env.example` to `.env`. Type the keys there in a text editor, never in the chat. On Mac and Linux, then type `chmod 600 .env`.
5. Copy the first line of `examples/calendar.tsv` to a new file `calendar.tsv`. The other lines and `examples/content/` show how each kind of post looks.
6. Mac and Linux: `chmod +x jobs/run.sh`
7. Open Claude Code in this folder once and answer its question about trusting the folder. Before that, its locks and the sandbox are not complete.
8. Only for product videos: type `npx hyperframes browser ensure` in a normal terminal window, once.
9. Run the tests (below), then these, one by one:

```
node tools/check_setup.mjs
node tools/fetch_products.mjs
node tools/check_calendar.mjs
node tools/alert.mjs "Test"
node tools/publish.mjs
```

The first one names everything that is still missing on this computer. If Ubuntu stops the sandbox, follow [this page](https://code.claude.com/docs/en/sandbox-troubleshooting). The last one is a dry run. It sends nothing.

10. If you use Threads: `node tools/refresh_threads_token.mjs --first`. If you use YouTube: `node tools/youtube_login.mjs`.
11. In the chat, type `show next week`. In OpenCode, type `/show-week`.
12. Only then set the jobs.

### Jobs on Mac and Linux (`crontab -e`)

Use the real folder, and the full path from `which node`.

```
0 9 * * 4     /path/to/social-mybrand-sg/jobs/run.sh
*/10 * * * *  cd /path/to/social-mybrand-sg && /path/to/node tools/publish.mjs --live
0 18 * * *    cd /path/to/social-mybrand-sg && /path/to/node tools/daily_check.mjs
0 19 * * 5    cd /path/to/social-mybrand-sg && /path/to/node tools/backup.mjs
45 17 * * 1   cd /path/to/social-mybrand-sg && /path/to/node tools/report.mjs --week
45 17 8 * *   cd /path/to/social-mybrand-sg && /path/to/node tools/report.mjs --month
```

Only if you use them:

```
0 10 * * 1    cd /path/to/social-mybrand-sg && /path/to/node tools/refresh_threads_token.mjs
0 8 * * 1     cd /path/to/social-mybrand-sg && /path/to/node tools/read_analytics.mjs
0 17 * * *    cd /path/to/social-mybrand-sg && /path/to/node tools/read_comments.mjs
30 17 * * *   cd /path/to/social-mybrand-sg && /path/to/node tools/read_results.mjs
0 8 8 * *     cd /path/to/social-mybrand-sg && /path/to/node tools/read_analytics.mjs --month
```

### Jobs on Windows

Use the `schtasks` lines in the main guide, Step 11. Add these two for the reports:

```
schtasks /Create /SC WEEKLY /D MON /ST 17:45 /TN "social-mybrand-sg-weekly-report" /TR "cmd /c cd /d C:\social\social-mybrand-sg && node tools\report.mjs --week"
schtasks /Create /SC MONTHLY /D 8 /ST 17:45 /TN "social-mybrand-sg-monthly-report" /TR "cmd /c cd /d C:\social\social-mybrand-sg && node tools\report.mjs --month"
```

For the jobs that you only need sometimes, copy one of these lines and change the name, the time and the script.

## Every day

| You want to | Claude Code, in the chat | OpenCode, in the terminal window |
|---|---|---|
| See next week | `show next week` | `/show-week` |
| See another week | `show week 2027-03-01` | `/show-week-of 2027-03-01` |
| Approve | `approve 4821` or `approve 4821 except 3, 5` | `/approve 4821` or `/approve 4821 except 3, 5` |
| Stop everything | `stop posting` | `/stop-posting` |
| Start again | `start posting`, then `start 5150` | `/start-posting`, then `/start 5150` |
| Hear how it goes | `How is social media today?` | the same |
| Plan a month | `Plan next month`, and what you need and want | the same |
| See a report | `Show the weekly report`, `Show the monthly report` | the same |
| Give numbers from an app | `TikTok of 2 March: 1200 views` | the same |
| Make the product videos, when the weekly message asks for it | `render the videos` | the same |

**In OpenCode, never type the number without the slash command.** A normal message goes to the AI there. If it happens, the number stops working at once and nothing is approved.

A second way for both, in a normal terminal window: `node .claude/hooks/chat.mjs "show next week"`.

## The plan of the month

You only say what you need and want: "Plan next month. Sell the blue cups, more videos, our birthday is on the 18th, no glass." The agent writes your words and the whole plan in `reports/PLAN-2027-03.md`, and changes it as you ask. When you say that it is fine, it writes `AGREED: 2027-02-22, <name>` at the top, and the weekly job follows it. `examples/PLAN-2027-03.md` shows the form.

The plan publishes nothing and approves nothing. You still approve the posts of each week with the number. From the 20th on, the daily check reminds you once if next month has no agreed plan.

## The reports

| Report | When | File |
|---|---|---|
| Daily | 18:00, and when you ask | `reports/TODAY.md` |
| Weekly | Monday 17:45 | `reports/WEEK-2027-W09.md` |
| Monthly | The 8th, 17:45, for the month before | `reports/MONTH-2027-02.md` |

- Plain code writes every number. The agent's editing is closed for the weekly and monthly files, and the weekly job cannot change them. If you doubt a report, make it again: `node tools/report.mjs --quiet --month 2027-02`.
- Each post gets seven days before it is judged. So the weekly report shows the results of the week before, and the monthly report comes on the 8th.
- A missing number stands there as missing, with the reason. It is never a 0.
- With `RESULTS: manual`, and always for TikTok and Reddit, the report lists the numbers that you read in the apps. Type them in the chat. The agent writes them in `reports/numbers-by-hand.tsv` with your name, and the report marks them with a star.
- At the end of the monthly report stand at most five suggestions for the next month, from the agent. They come from `reports/SUGGESTIONS-2027-02.md`, so a new report never loses them. The next plan reads them.
- Fewer than 8 posts of a kind are called a hint.

## Two marks for photos and music

Each post has a `.meta.json` file beside its text. Two words in it say where things come from:

| Word | Values | Needed for |
|---|---|---|
| `photo_source` | `brand`, or `customer` for a customer's photo, video or review | every post with a file |
| `music_source` | `none`, `music_via` (as `MUSIC_VIA` in `config.md` says), or `other` | every video |

`customer` needs a permission number such as `P-012` in the `notes` column. `other` needs a licence number such as `M-004`. Without it, the post cannot be approved.

## What each file does

| File | What it does |
|---|---|
| `.claude/hooks/chat.mjs` | Sees each chat message before the AI. Shows posts, approves, stops and starts |
| `.claude/settings.json` | Connects that program to Claude Code, and locks files and commands |
| `opencode.json`, `.opencode/agents/weekly.md` | The same locks for OpenCode, and its agent for the weekly drafts |
| `.opencode/plugins/social-approval/` | The slash commands for OpenCode |
| `CLAUDE.md` | The rules for the agent |
| `tools/check_setup.mjs` | Says what is still missing on this computer |
| `tools/fetch_products.mjs` | Reads products and photos from the shop |
| `tools/check_calendar.mjs` | Checks the calendar and every limit of the platforms |
| `tools/finish_media.mjs` | Makes a picture or video ready for all platforms |
| `tools/publish.mjs` | Posts what was approved, at its time. Without `--live` it only tries |
| `tools/daily_check.mjs` | Writes `reports/TODAY.md` and sends an alert if a person is needed. With `--quiet` it only writes |
| `tools/alert.mjs` | Sends one alert, by webhook or email |
| `tools/backup.mjs` | One zip each week, without keys. Keeps four |
| `tools/refresh_threads_token.mjs` | Renews the Threads key |
| `tools/youtube_login.mjs` | Connects the YouTube channel, once |
| `tools/ai_clip.mjs`, `tools/ai_sound.mjs` | AI scene, voice, music and effects, inside the monthly limit |
| `tools/reddit_open.mjs` | Opens Reddit's page with an approved post. The person clicks Post |
| `tools/read_comments.mjs`, `tools/read_results.mjs` | New comments without names, and the numbers after seven days |
| `tools/read_analytics.mjs` | Visits and orders of a week or a month from Google Analytics |
| `tools/report.mjs` | The weekly and the monthly report |
| `tools/lib/` | The parts that these scripts share |
| `jobs/weekly.mjs` | Lets the agent prepare drafts, then checks the result. `run.sh` and `run.ps1` start it |
| `jobs/weekly-drafts.md` | The task for the agent |
| `examples/` | A calendar, posts and a monthly plan to look at |
| `.gitattributes` | Keeps the line endings that Mac and Linux need |

`WEEKLY_MODEL` in `config.md` chooses the model of the weekly job: `haiku`, `sonnet`, or a model name for OpenCode.

## How the approval is protected

**The number**

- It is random, works once, for 24 hours, and dies after five wrong tries.
- It is never saved in plain form. The key that belongs to it lies outside this folder, in `~/.social-approval/`.
- An approval holds for exactly one version of a post: text, files, link, date, time, platform and marks. If one of them changes, the post waits for a new approval.
- `approvals.json` and `pending.json` are sealed with the same key, for this folder only. If somebody edits them, copies the folder or moves it, no approval counts. Approve the open posts again.
- What went out is also written beside the key. If the same post comes back at another time, the review says `CAREFUL` or refuses it.
- Before each post, the publisher writes "started" to the disk. If anything breaks after that, the post is `held` and never sent again by itself.
- `stop posting` is also remembered beside the key. It holds even if `STOP.txt` disappears.

**The sandbox (Claude Code on Linux, Mac and WSL2)**

`.claude/settings.json` turns on Claude Code's own sandbox. Commands and programs that the agent writes run inside it. There they cannot read the approval key or `.env`, and cannot change the approvals, the scripts or the settings. Only the scripts in `tools/` that need a key run outside it. Auto mode and the mode without questions are turned off for this folder, and the chat program refuses them.

If the sandbox cannot start, Claude Code refuses to start in this folder (`failIfUnavailable`). Then run `node tools/check_setup.mjs`, which says what is missing. Windows without WSL2 has no sandbox: if Claude Code does not start there, take out that one line in `.claude/settings.json`, and read "What stays open" first.

| Where | Sandbox |
|---|---|
| Claude Code on Linux, WSL2 | Yes, with `bubblewrap` and `socat` |
| Claude Code on Mac | Yes, but not tested here |
| Claude Code on Windows without WSL2 | No |
| OpenCode, everywhere | No |

**What stays open**

A 4-digit number cannot stop a program that has full control of your user account. The maker of Claude Code says too that its sandbox is not a complete security border. Without a sandbox, only the question "may I run this command?" stands between the agent and the key. So keep the normal mode, and never allow a command that you do not understand, above all one that starts a file from `content/` or `reports/`.

**Stronger, if you want it: a second user account**

This is not part of the normal installation, and it was not tested. Only do it if you know user accounts well.

- A second account on the computer owns `.env`, `~/.social-approval/`, `tools/`, `jobs/`, `.claude/` and `approvals.json`, and runs the publisher.
- The account of the agent may write only in `content/`, `reports/` and `calendar.tsv`.
- You approve in a terminal window of the second account: `node .claude/hooks/chat.mjs "show next week"`.

## Tests

```
npm test
```

It takes one to two minutes. The tests make their own folder and pretend platforms on your own computer. They use no real account. FFmpeg is needed. If Claude Code is installed, two tests start it with a pretend AI: one sees that it holds back the number, one tries to break out of the sandbox. One test is skipped when you run them as the root user; it passed as a normal user.

### Tested on 25 December 2026

230 tests on Linux (Ubuntu, Node.js 22), with pretend platforms: 228 passed, none failed, 2 were skipped. The two need a normal user and Claude Code's sandbox tools. Both passed with version 0.9.1.

| Part | Tested how |
|---|---|
| Approval, wrong and old numbers, changed files, edited approval files | Tests, and in the real Claude Code and the real OpenCode 2.6.7 |
| The agent's commands try to read the key, to change the approvals and the scripts | In the real Claude Code 2.1.358 with its sandbox, on Linux, with a pretend AI that tries on purpose |
| Posting to Facebook, Instagram, Threads and YouTube | Pretend platforms only |
| Cut off at different points, two runs at once, no answer from a platform | Pretend platforms only |
| Signed out, ended key, wrong account | Pretend platforms only |
| Daily check, alerts by webhook and email, backup and restore | Tests |
| Weekly job | With a pretend agent that makes mistakes on purpose |
| The reminder for the monthly plan, the weekly and monthly reports | Tests, with made-up numbers, and with links that try to bring a key into the report |
| One HyperFrames picture inside the sandbox | By hand, on Linux |
| Google Analytics, AI scene, voice and music | Pretend servers only |

### Not covered by these tests

- `failIfUnavailable` in the real Claude Code. It is written as Claude Code's own page says.
- Real accounts. The tests here use pretend servers only; the author's own setup, which runs with real accounts, is separate. Begin with a dry run, then one post to a test account.
- macOS and Windows, with their sandbox or without one. `jobs/run.ps1` was never started.
- `cron` and Task Scheduler.
- The weekly job with a real model, such as Haiku, Sonnet, DeepSeek or a local one.
- OpenCode's desktop app and browser version. The slash commands were seen only in the terminal window.
- The way Seedance reports a finished video. Its page could not be read, so this part is a guess from its other pages.
- A whole HyperFrames video made by the agent, and Reddit's page in a real browser.
- The monthly plan and the suggestions with a real model.
- The AI mark on a real Threads post. An older copy of Meta's page did not show it, so the script posts without the mark if Threads refuses it. The text must say it in any case.
