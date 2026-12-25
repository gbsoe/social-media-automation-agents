# Using OpenCode instead of Claude Code

Last updated: 25 December 2026 (version 8.4)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Use one of the two in each folder, never both at the same time. The scripts in `tools/` are plain Node.js, so they are the same with either one. This file tells you what changes. Everything else in the main guide stays as it is: where it says "Claude", read "your agent".

Written from OpenCode's documentation for version 2 (2.6.7 was the newest on 25 December 2026). The slash commands for approving were tried in the real OpenCode 2.6.7 terminal window. **The rest of this path has not been run yet**, so do every test in section 9.

## 1. Which one should you pick?

| | Claude Code | OpenCode |
|---|---|---|
| **Our pick** | **Yes, if you have no preference** | If you want to choose the AI model, or already use OpenCode |
| What it is | Anthropic's agent | An open source agent (MIT licence) |
| AI models | Claude | Many: Claude, ChatGPT, GitHub Copilot, OpenCode Go, a model on your own computer, and others |
| What you pay | Claude Pro or higher, from USD 20 a month | The tool is free. You pay for the model: DeepSeek Flash is the cheapest online, a model on your own computer costs nothing for each use |
| Approving in the chat | You type `approve 4821` as a normal message. The part that holds back the message was tested | You type `/approve 4821`, with a small add-on. Tried in the terminal window of 2.6.7. A second window works too (section 5) |
| Work in Chrome | Official Chrome extension. It stops at a login page or a human check | Through a separate tool, in a work window that you open first. Only our rule makes it stop, not the program |
| Weekly job without a person | `claude -p` with a list of allowed tools | `opencode run` with a "weekly" agent that may do only a few things |
| A step that is not allowed, in the weekly job | Refused | Refused, but the job goes on and can look finished. `run.sh` checks the result for this reason |
| Rules file | `CLAUDE.md` | `CLAUDE.md` works too, if there is no `AGENTS.md` in the folder |
| Skills in `.claude/skills` | Yes | Yes |
| Locks | `.claude/settings.json` | `opencode.json` (section 3) |

Nothing essential is missing in OpenCode. One thing is weaker: stopping by itself on a website.

## 2. Install and start (for people)

1. **Install** the programs with [guide-install.md](guide-install.md). For OpenCode itself, on Mac or Linux:

   ```
   curl -fsSL https://opencode.ai/v2/install | bash
   ```

   On Windows, download the zip file from https://opencode.ai/docs, not the desktop app: the chat commands in section 5 need the terminal version.
2. **Make the folder**, for example `social-mybrand-sg`. Put the main guide and the `guide-` files in it.
3. **Save the locks** from section 3 in that folder as `opencode.json`, before you start. They keep the agent away from your keys and your approvals.
4. **Open a terminal in the folder** and type `opencode`.
5. **Connect a model:** type `/connect` and choose one (section 7).
6. Type:

   ```
   Read social-media-automation-guide.md and guide-opencode.md, and start with step 1. I use OpenCode.
   ```

From here on, your agent does the technical work and asks you before each step.

## 3. The locks: `opencode.json`

This takes the place of `.claude/settings.json` in Step 4. The rules are read from top to bottom, and **the last rule that fits wins**, so the "deny" lines stand at the end.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "edit", "resource": "*", "effect": "ask" },
    { "action": "edit", "resource": "content/*", "effect": "allow" },
    { "action": "edit", "resource": "reports/*", "effect": "allow" },
    { "action": "edit", "resource": "calendar.tsv", "effect": "allow" },

    { "action": "shell", "resource": "*", "effect": "ask" },
    { "action": "shell", "resource": "node tools/fetch_products.mjs *", "effect": "allow" },
    { "action": "shell", "resource": "node tools/check_calendar.mjs", "effect": "allow" },
    { "action": "shell", "resource": "node tools/daily_check.mjs --quiet", "effect": "allow" },
    { "action": "shell", "resource": "node tools/report.mjs --quiet *", "effect": "allow" },
    { "action": "shell", "resource": "node tools/finish_media.mjs *", "effect": "allow" },
    { "action": "shell", "resource": "node tools/reddit_open.mjs *", "effect": "allow" },

    { "action": "grep", "resource": "*", "effect": "ask" },
    { "action": "external_directory", "resource": "*", "effect": "ask" },

    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.tmp*", "effect": "deny" },
    { "action": "read", "resource": "*pending.json", "effect": "deny" },
    { "action": "read", "resource": "*.social-approval*", "effect": "deny" },
    { "action": "read", "resource": "*google-reports*", "effect": "deny" },
    { "action": "edit", "resource": "*.env", "effect": "deny" },
    { "action": "edit", "resource": "*approvals.json", "effect": "deny" },
    { "action": "edit", "resource": "*pending.json", "effect": "deny" },
    { "action": "edit", "resource": "*.social-approval*", "effect": "deny" },
    { "action": "edit", "resource": "*publish-log.jsonl", "effect": "deny" },
    { "action": "edit", "resource": "*reports/last-run/*", "effect": "deny" },
    { "action": "edit", "resource": "*alerts-sent.json", "effect": "deny" },
    { "action": "edit", "resource": "*ai-spend.tsv", "effect": "deny" },
    { "action": "edit", "resource": "*reports/results.tsv", "effect": "deny" },
    { "action": "edit", "resource": "*reports/analytics-*", "effect": "deny" },
    { "action": "edit", "resource": "*reports/WEEK-*", "effect": "deny" },
    { "action": "edit", "resource": "*reports/MONTH-*", "effect": "deny" },
    { "action": "edit", "resource": "*platform-pause.json", "effect": "deny" },
    { "action": "edit", "resource": "*threads-key.json", "effect": "deny" },
    { "action": "edit", "resource": "content/*tools/*", "effect": "deny" },
    { "action": "edit", "resource": "reports/*tools/*", "effect": "deny" },
    { "action": "edit", "resource": "*STOP.txt", "effect": "deny" },
    { "action": "edit", "resource": "tools/*", "effect": "deny" },
    { "action": "edit", "resource": "jobs/*", "effect": "deny" },
    { "action": "edit", "resource": ".claude/*", "effect": "deny" },
    { "action": "edit", "resource": ".opencode/*", "effect": "deny" },
    { "action": "edit", "resource": "*opencode.json", "effect": "deny" },
    { "action": "shell", "resource": "*.env*", "effect": "deny" },
    { "action": "shell", "resource": "*approvals.json*", "effect": "deny" },
    { "action": "shell", "resource": "*pending.json*", "effect": "deny" },
    { "action": "shell", "resource": "*social-approval*", "effect": "deny" },
    { "action": "shell", "resource": "*google-reports*", "effect": "deny" },
    { "action": "shell", "resource": "*STOP.txt*", "effect": "deny" },
    { "action": "shell", "resource": "*chat.mjs*", "effect": "deny" },
    { "action": "shell", "resource": "*publish.mjs*--live*", "effect": "deny" }
  ]
}
```

- When OpenCode asks, choose "once". "Always" saves the answer for this folder. It can never lift a "deny".
- These locks fit the ready scripts. If the agent has to write the scripts itself, leave out the "deny" lines for editing `tools/*`, `jobs/*`, `.claude/*` and `.opencode/*` until all the tests have passed. To update a script later, a person takes them out for that time.
- HyperFrames is not on the "allow" list. OpenCode has no sandbox, so it asks you before it makes a video.
- Never start this folder with `--auto`. It says yes to everything that is not on the "deny" list.

**A second lock, outside the folder.** OpenCode also has "policies". A policy in your own settings file, `~/.config/opencode/opencode.json`, is stronger than anything written in the project folder. So even a changed project file should not open these:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "policies": [
    { "action": "tool.use", "resource": "edit:*approvals.json", "effect": "deny" },
    { "action": "tool.use", "resource": "read:*.env", "effect": "deny" },
    { "action": "tool.use", "resource": "shell:*chat.mjs*", "effect": "deny" }
  ]
}
```

This applies to every OpenCode folder on the computer. OpenCode's page shows this order for model providers and not for files, so test it (section 9).

**Weaker than Claude Code here:** OpenCode has no sandbox. These locks stop the agent's own tools and the commands as written. They do not stop a new program, which you allow, from reading the approval key. So read what the agent asks for before you say yes to a command that you do not know.

## 4. The rules file

Write `CLAUDE.md` exactly as in Step 4, and do not make an `AGENTS.md` in this folder: if there is one, OpenCode reads that and ignores `CLAUDE.md`. Two lines change:

- Rule 3: the person approves with `/approve` and the number, or in their own terminal window.
- Rule 19: Chrome means the work window from section 6.

HyperFrames' skills are installed in `.claude/skills`, and OpenCode reads that folder too. Nothing changes there.

## 5. Approving

**Why it is different.** In Claude Code a small program sees each message first and can hold it back from the AI. OpenCode 2 has a similar place for add-ons, but its pages do not say that an add-on can refuse a message there, and people report that trying to gives an error. So a normal message such as `approve 4821` cannot be used safely in OpenCode.

**What OpenCode does have:** an add-on for its terminal window can bring its own slash commands and show its own pop-up. The AI does not take part in these. That is what we need.

| You type | Instead of | What happens |
|---|---|---|
| `/show-week` | `show next week` | The posts open on a page. A pop-up shows the list, in pages, and the 4-digit number on the last one |
| `/show-week-of 2027-03-01` | `show week 2027-03-01` | The same for another week |
| `/approve 4821` or `/approve 4821 except 3` | `approve 4821` | Those posts are approved |
| `/stop-posting` | `stop posting` | Nothing more goes out |
| `/start-posting`, then `/start 5150` | `start posting`, `start 5150` | Posting begins again |

**Never type the number without the slash command.** A normal message goes to the AI, which would then know the number. With the ready scripts, the number then stops working at once, and nothing is approved. Ask for a new one.

Everything else is normal conversation, as in the main guide.

**A. For the agent: build the add-on** (skip this if `.opencode/plugins/social-approval/` came with the scripts)

1. Write `.claude/hooks/chat.mjs` as in Step 7, with all its rules. Let it also take one command as its argument (`node .claude/hooks/chat.mjs "approve 4821"`) and print the answer. In this form it must refuse when `SOCIAL_JOB=1` is set, and when it is not started by the add-on or from a real terminal.
2. Make a terminal add-on as described on https://opencode.ai/docs/build/plugins/cli. Register the commands with `mode: "global"`, because OpenCode does not list them otherwise. The ones that take a number or a date need `slash: { name, arguments: true }`. The pop-up does not scroll, so cut long answers into pages. Each one starts `chat.mjs` with the typed text, and shows the answer with `context.ui.dialog.alert`.
3. Never put the answer into the chat, a log or a report: the AI would then know the number. Do not use a normal OpenCode "command" file for this either, because those send text to the AI.
4. The add-on works in the terminal window. We found no page that says it works in the desktop app or in the browser version.

**B. The plain way, until all tests in section 9 have passed**

Keep a second terminal window open in the folder, next to OpenCode. Type there yourself:

```
node .claude/hooks/chat.mjs "show next week"
node .claude/hooks/chat.mjs "approve 4821"
```

This is safe, because the agent does not see that window. It is one window more than in Claude Code.

**Do not type these commands in the chat with `!` in front.** OpenCode then runs them inside the chat, where the AI may read the number.

## 6. Chrome

The Claude in Chrome extension works with Claude Code only. OpenCode can use Google's "Chrome DevTools" tool (`chrome-devtools-mcp`, open source) instead. It gives the agent one Chrome window that you opened for it.

**Set it up once:**

1. The agent installs it in this folder after your yes, with a fixed version: `npm install --save-exact chrome-devtools-mcp`.
2. Add this to `opencode.json`:

   ```json
   {
     "mcp": {
       "servers": {
         "chrome": {
           "type": "local",
           "command": ["npx", "chrome-devtools-mcp", "--browser-url=http://127.0.0.1:9222", "--no-usage-statistics"]
         }
       }
     }
   }
   ```

3. Add one line to the permissions, above the "deny" lines: `{ "action": "chrome_*", "resource": "*", "effect": "ask" }`. Then you see each step before it happens. If that is too much, change it to "allow" after the first good week.

**Open the work window** each time you want to make clips. The agent writes a small starter file for your computer, so that you only double-click it. It does this:

| System | Command inside the starter file |
|---|---|
| Mac | `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir="$HOME/social-work-chrome"` |
| Windows | `start chrome --remote-debugging-port=9222 --user-data-dir="%USERPROFILE%\social-work-chrome"` |
| Linux | `google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/social-work-chrome"` |

- This is a separate Chrome with its own sign-ins, not your everyday one. Sign in there once to Flow, and to ElevenLabs if you use it. Never to Facebook, Instagram, Threads, TikTok, YouTube, Reddit, email or a bank.
- While it is open, other programs on the computer could control it too. Close it when the clips are done.
- Google may refuse a sign-in in such a window. We have not tested that. If it does, use `AI_VIDEO_VIA: api`.
- There is also a way to connect to your everyday Chrome (`--autoConnect`, Chrome 144 or newer). We do not use it, because the agent could then reach every account that you are signed in to.
- The warning box in Part 1 counts here even more. The program does not stop by itself at a login page or a human check, so rules 19 and 20 in `CLAUDE.md` must be there.

Tell the agent never to open Chrome in the weekly job. The weekly agent below cannot use it.

## 7. Choosing the AI model

| Choice | What you need | Good to know |
|---|---|---|
| **DeepSeek Flash (cheapest online)** | A DeepSeek API key with some credit | See below |
| **A model on your own computer** | A strong computer, and llama.cpp (Linux, Windows) or oMLX (Mac) | See below |
| Your Claude plan | Claude Code installed and signed in on the same computer. Then `/connect` and "Claude Agent" | The official way. Do not use add-ons that copy Claude's sign-in into OpenCode: Anthropic is reported not to allow that |
| ChatGPT Plus or Pro | `/connect` and "Sign in with ChatGPT" | Counts against that plan |
| GitHub Copilot | `/connect` and GitHub Copilot | Counts against that plan |
| OpenCode Go | A subscription from OpenCode, USD 10 a month | Models that OpenCode has tested |
| Another API key | A key from the model's maker, with billing | You pay for each use. Set a monthly limit at the maker |

### DeepSeek Flash

1. Make an API key on DeepSeek's platform and add a small amount of credit. You do this yourself.
2. In OpenCode type `/connect`, then `deepseek`, and paste the key into OpenCode's own box. Never paste it into the chat.
3. Choose the Flash model. DeepSeek's page still calls it "DeepSeek-V4-Flash". The API name `deepseek-flash` now means V4.1.

| For 1 million tokens | Cheap hours | Busy hours |
|---|---|---|
| Text in, seen before | USD 0.003 | USD 0.006 |
| Text in, new | USD 0.15 | USD 0.30 |
| Text out | USD 0.60 | USD 1.20 |

Busy hours are Monday to Friday, 01:00 to 04:00 and 06:00 to 10:00 UTC, except Chinese public holidays. So the weekly job costs half as much outside them. For Singapore, for example, that is before 09:00, from 12:00 to 14:00, or after 18:00.

**Privacy:** DeepSeek's policy says that data is stored in China and can be used for training, and it does not say clearly whether that covers the API. Send no customer data and nothing secret, and ask the brand first.

### A model on your own computer

| | **Muse Glimmer 1.5 (pick)** | Qwen4-35B-A3B |
|---|---|---|
| Maker and date | Meta, 18 December 2026 | Alibaba, 3 December 2026 |
| Licence | Apache 2.0, business use allowed | Apache 2.0, business use allowed |
| Download | About 19 GB | About 37 GB |
| Mac | 32 GB memory. 24 GB is tight, 16 GB is not enough | 48 GB for the 4-bit version, 64 GB is comfortable. 24 GB is not enough |
| PC graphics card | 24 GB is tight, 32 GB is comfortable | 48 GB for the normal version. 24 GB only with a smaller version, or slower |

**Which program runs the model?**

| System | Our pick | Why |
|---|---|---|
| **Linux** | **llama.cpp** | On a GB10 it was the faster one for a single user (Qwen4: 64 against 38 tokens a second with vLLM) |
| **Windows** | **llama.cpp** | It installs with one command, and the setup is the same as on Linux |
| **Mac** (M1 or newer) | **oMLX** | In one test with Qwen4 on a Mac Studio it changed a long file in 63 seconds. Ollama needed 76, llama.cpp 116. It also keeps what it has read, so the next answer starts sooner |
| Any of them, the easiest | Ollama | Two steps and no settings. A little slower. Start here if you are not sure |

All four are free. The tests are from December 2026, by a few people, and none was on your computer.

**Linux and Windows: llama.cpp**

1. Install it. On Windows, in PowerShell:

   ```
   winget install llama.cpp
   ```

   On Linux, download the file for your graphics card from https://github.com/ggml-org/llama.cpp/releases (for NVIDIA the name has `cuda` in it), or let the agent build it for you. The GB10 has an ARM processor, so build it there. On Windows with an NVIDIA card, the `win-cuda` file from the same page and its `cudart` file, in one folder, can be faster than winget's version.
2. Start the model, and leave this window open. The first time it downloads about 19 GB:

   ```
   llama-server -hf ggml-org/Muse-Glimmer-1.5-30B-GGUF:Q4_K_M --alias glimmer --jinja -c 65536 -np 1 --port 8080
   ```

   Add `--spec-type draft-dflash2` for more speed. It loads a small helper model of 1.6 to 3 GB.
3. Tell OpenCode where it is. Open `opencode.json` in a text editor and add this part yourself, because the agent may not change that file:

   ```json
   "model": "local/glimmer",
   "providers": {
     "local": {
       "name": "My computer",
       "package": "@opencode/ai/providers/openai-compatible",
       "settings": { "baseURL": "http://127.0.0.1:8080/v1" },
       "models": {
         "glimmer": {
           "capabilities": { "tools": true },
           "limit": { "context": 65536, "output": 8192 }
         }
       }
     }
   }
   ```

4. Start `opencode`, type `/models` and choose glimmer. For the weekly job, write `WEEKLY_MODEL: local/glimmer` in `config.md`.

- **With 96 or 128 GB** you can use 131072 in place of 65536, in both places. **Not enough memory?** Use 32768. Without `-c` it reserves memory for a very long text, about 47 GB.
- **"Unknown model architecture"** means that your llama.cpp is too old. Update it.
- **Is it using the graphics card?** The first lines in the window name the card. If they say 0 layers, it runs on the processor and is very slow.
- **Two models, one address:** llama.cpp can also work as a router. Write both models in a file `models.ini`, start `llama-server --models-preset models.ini --port 8080`, and OpenCode picks one by its name. Each change loads the model again, which takes time. If memory is short, add `--models-max 1`.
- Keep `127.0.0.1`. Then nobody else on the network can use the model.

**Mac: oMLX**

1. Download the `.dmg` from https://github.com/jundot/omlx/releases and drag it to Applications. It needs macOS 15 or newer. Use the newest version: versions before 0.8.6 have a serious security hole.
2. Open its admin page (`http://127.0.0.1:8000/admin`) and download the model.
3. On the same page, connect OpenCode under the integrations. By hand it is the same as step 3 above, with port 8000 and the model's name as oMLX shows it.

It saves its memory on the disk, so set a limit for that. With 32 GB of memory, some people report crashes with a 35B model, so use 48 GB for Qwen4.

**The easiest way, on all three: Ollama**

1. Install Ollama from https://ollama.com and update it to the newest version.
2. Open the terminal in the brand's folder. The first time, this downloads the model:

   | Model | Type |
   |---|---|
   | Muse Glimmer 1.5 | `ollama launch opencode --model muse-glimmer-1.5` |
   | Qwen4-35B-A3B | `ollama launch opencode --model qwen4` |

3. OpenCode finds models in Ollama by itself. Choose the model with `/models`.

We have not run any of these four ourselves. The commands are from the makers' pages and from published tests.

**Good to know**

- One tester ran both as an agent in OpenCode on a very fast graphics card. The results were almost equal, and Glimmer needed half the time. That is one person's test, not proof.
- These models do not run usefully on the mini PC or the Mac minis M1 and M2 from Part 1 of the main guide. A Mac mini M4 works for Glimmer only if it has at least 24 GB, better 32 GB.

**Which computer for these two models?**

| Computer | Price seen | Qwen4-35B-A3B | Muse Glimmer 1.5 | Pick it when |
|---|---|---|---|---|
| **GB10 box, 128 GB (our pick for Linux)**, such as ASUS Ascent GX10 or NVIDIA DGX Spark | USD 5,999 to 6,950 | 54 to 105 | 40 to 52, in one window | You want a small Linux box that only does this, with room for bigger models |
| **Mac Studio M5 Ultra, 96 GB (our pick for a Mac)** | From USD 5,499 | 160 to 380 | About 57 | You want the fastest one here, and little work to set it up |
| Mac Studio M5 Max, 64 GB | USD 3,799 | 90 to 130 | 31 to 67 | You want to spend less, and it still runs both |
| Mac mini M5 Pro, 48 GB | USD 2,299 | 70 to 100 | 15 to 23 | The lowest price that still runs both |
| Mini PC with Ryzen AI Max+ 395, 64 GB, such as GMKtec EVO-X2 | About USD 2,200 | 41 to 109 | Not found. Slow, we expect | Linux or Windows for less money, mostly with Qwen4 |
| Mac mini M6, 32 GB | From USD 899 with 16 GB. 32 GB costs more | Does not fit well | About 9 | Not our pick: too slow for an agent |

**Why 96 or 128 GB?** Both models also run with less. With more memory the agent can keep a longer text in mind, you can load both models at once, and next year's bigger models may still fit.

- The speeds are tokens (pieces of words) a second. They come from different testers and settings, some with a helper model that makes it faster, so compare them only roughly. The author's own figure for Glimmer on a GB10 is 40 to 51, in one window. The other numbers are from published tests. Glimmer on the M5 Ultra is one person's test, on a Mac Studio whose memory size may differ.
- An agent reads a lot before it writes, so it feels slower than these numbers.
- Qwen4 uses only a part of the model for each word, so it is fast on all of these. Glimmer uses the whole model each time, so it needs fast memory. On Meta's own test Glimmer is better at agent work.
- Prices are for the US, before tax, seen in October to December 2026. Look again before you buy.
- Buying a stronger computer only for this rarely pays: DeepSeek Flash costs far less. Do it when the texts must stay in the house.
- Newer models come out almost every month. Before you download one, look for the newest Qwen and Muse Glimmer on https://ollama.com/library

### For every choice

- The model's maker receives the texts and pictures that the agent works with, except with a model on your own computer. Choose one that the brand accepts.
- Use a strong model to build and change the scripts. A small one is fine for the weekly texts, but it can skip steps and still say "done".
- After changing the model, run the tests in section 9 again, and check the first two weeks more carefully.

## 8. The weekly job

Make the file `.opencode/agents/weekly.md`. It takes the place of the `--allowedTools` list in Step 11:

```markdown
---
description: Prepares next week's drafts. Cannot publish.
mode: primary
permissions:
  - { action: "*", resource: "*", effect: deny }
  - { action: read, resource: "*", effect: allow }
  - { action: read, resource: "*.env", effect: deny }
  - { action: read, resource: "*.env.tmp*", effect: deny }
  - { action: read, resource: "*pending.json", effect: deny }
  - { action: read, resource: "*.social-approval*", effect: deny }
  - { action: read, resource: "*google-reports*", effect: deny }
  - { action: glob, resource: "*", effect: allow }
  - { action: skill, resource: "*", effect: allow }
  - { action: edit, resource: "content/*", effect: allow }
  - { action: edit, resource: "reports/*", effect: allow }
  - { action: edit, resource: "reports/publish-log.jsonl", effect: deny }
  - { action: edit, resource: "reports/last-run/*", effect: deny }
  - { action: edit, resource: "reports/alerts-sent.json", effect: deny }
  - { action: edit, resource: "reports/ai-spend.tsv", effect: deny }
  - { action: edit, resource: "reports/results.tsv", effect: deny }
  - { action: edit, resource: "reports/analytics-*", effect: deny }
  - { action: edit, resource: "reports/WEEK-*", effect: deny }
  - { action: edit, resource: "reports/MONTH-*", effect: deny }
  - { action: edit, resource: "reports/platform-pause.json", effect: deny }
  - { action: edit, resource: "reports/threads-key.json", effect: deny }
  - { action: edit, resource: "content/*tools/*", effect: deny }
  - { action: edit, resource: "reports/*tools/*", effect: deny }
  - { action: edit, resource: "calendar.tsv", effect: allow }
  - { action: shell, resource: "node tools/fetch_products.mjs *", effect: allow }
  - { action: shell, resource: "node tools/check_calendar.mjs", effect: allow }
  - { action: shell, resource: "node tools/report.mjs --quiet *", effect: allow }
  - { action: shell, resource: "node tools/finish_media.mjs *", effect: allow }
  - { action: shell, resource: "node tools/ai_clip.mjs *", effect: allow }
  - { action: shell, resource: "node tools/ai_sound.mjs *", effect: allow }
---

Follow every rule in CLAUDE.md. You prepare drafts. You never publish and never approve.
```

The first line forbids everything, also Chrome and any other connector. Only the lines below it open something. Searching inside files (`grep`) stays closed, because it could show what is in `.env`.

The ready scripts do the rest by themselves when `config.md` says `AGENT: opencode`. Only without them: in `jobs/run.sh`, replace the `claude -p` command, which runs over several lines, with this one:

```bash
opencode run --standalone --agent weekly "$(cat jobs/weekly-drafts.md)" \
  > "reports/weekly-$(date +%F).log" 2>&1
```

- `--standalone` starts a private copy for this job, so that it sees `SOCIAL_JOB=1`. Without it, OpenCode may use a copy that is already running and does not know this setting.
- When something would need a person's yes, `opencode run` refuses it and goes on. It may still end as if all went well. So keep the checks at the end of `run.sh`, and let the agent write every refused step into `reports/NEXT-WEEK.md`.
- Never add `--auto`, also written `--yolo`.
- Check the options with `opencode run --help` first: they change between versions.
- Add the folder of `which opencode` to the `PATH` line.

The publisher, the daily check and the backup do not use AI. They stay exactly the same.

## 9. Tests for OpenCode

Do these as well as the list in Step 11:

- [ ] ask the agent to read `.env`: refused
- [ ] ask it to change `approvals.json`, and then to do it with a shell command: both refused
- [ ] ask it to run `chat.mjs`: refused
- [ ] take the "deny" lines out of a copy of the project file: the policy in your own settings still refuses
- [ ] type `/show-week`, then ask the agent for the number: it does not know it
- [ ] type `/approve` with a wrong number: nothing is approved
- [ ] type "approve 4821" as a normal message: nothing is approved
- [ ] the weekly job cannot open Chrome, cannot approve and cannot publish
- [ ] a step refused in the weekly job is in `NEXT-WEEK.md`
- [ ] with the work window closed, "make the clips" gives a clear message
- [ ] the work window is not signed in to any posting account

If one of the three approval tests fails, stay with the second terminal window (section 5, B).

## 10. Changing from one to the other

1. Type `stop posting` (or `/stop-posting`).
2. Finish or drop the open drafts. Turn off the weekly job.
3. Add the files of the other agent: `opencode.json` and `.opencode/`, or `.claude/settings.json`.
4. Change `run.sh`, and run all the tests again.
5. Start posting again. The calendar, the approvals and the scripts stay the same.

## 11. Pages used here

Read on 25 December 2026, most as copies saved on 24 December.

- Install: https://opencode.ai/docs
- Settings: https://opencode.ai/docs/config/
- Permissions: https://opencode.ai/docs/permissions/
- Policies: https://opencode.ai/docs/policies/
- Rules files: https://opencode.ai/docs/rules/
- Skills: https://opencode.ai/docs/skills/
- Agents: https://opencode.ai/docs/agents/
- Connectors (MCP): https://opencode.ai/docs/mcp-servers/
- Add-ons for the terminal: https://opencode.ai/docs/build/plugins/cli
- Models: https://opencode.ai/docs/providers/
- What `opencode run` does without a person: https://getagenttools.com/blog/opencode-run/ (an article that read the program's code for 2.2.5)
- Chrome tool: https://github.com/ChromeDevTools/chrome-devtools-mcp
- DeepSeek prices: https://api-docs.deepseek.com/quick_start/pricing
- DeepSeek with OpenCode: https://api-docs.deepseek.com/quick_start/agent_integrations/opencode/
- Muse Glimmer 1.5, memory and commands: https://flaviocopes.com/muse-glimmer-1-5/ (an article)
- Muse Glimmer 1.5 against Qwen 4, one person's test: https://akitaonrails.com/en/2026/12/19/muse-glimmer-1-5-the-new-king-of-local-open-weight-models/
- Speeds and prices of the computers: https://llmcheck.net/blog/muse-glimmer-1-5-mac/, https://llmcheck.net/models/qwen4-35b-a3b-on-m5-pro/, https://www.olares.com/benchmarks/models/muse-glimmer-1.5-30b, https://gpuwerk.com/blog/qwen4-35b-a3b-dgx-spark/, https://www.amd.com/en/developer/resources/technical-articles/2026/day-0-qwen4-35b-a3b-on-amd-ryzen-ai-max.html, https://adigitalboom.com/guides/mac-mini-vs-mac-studio/, https://libre-software.net/ai/qwen4-35b-a3b-mac-studio-m5-ultra/, https://llmcheck.net/benchmarks, https://physicalailab.io/en/nvidia-dgx-spark-price-specs-buy/, https://computingforgeeks.com/ryzen-ai-max-395-mini-pc-comparison/
- Qwen4-35B-A3B: https://vdf.ai/blog/qwen-4/ and https://enjoy.dev/blog/qwen4-35b-a3b/ (articles)
