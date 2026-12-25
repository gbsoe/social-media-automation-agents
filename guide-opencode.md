# Using OpenCode instead of Claude Code

Last updated: 25 December 2026 (version 7.1)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Use one of the two in each folder, never both at the same time. The scripts in `tools/` are plain Node.js, so they are the same with either one. This file tells you what changes. Everything else in the main guide stays as it is: where it says "Claude", read "your agent".

Written from OpenCode's documentation for version 2 (2.6.7 was the newest on 25 December 2026). **We have not run this path yet**, so do every test in section 9.

## 1. Which one should you pick?

| | Claude Code | OpenCode |
|---|---|---|
| **Our pick** | **Yes, if you have no preference** | If you want to choose the AI model, or already use OpenCode |
| What it is | Anthropic's agent | An open source agent (MIT licence) |
| AI models | Claude | Many: Claude, ChatGPT, GitHub Copilot, OpenCode Go, a model on your own computer, and others |
| What you pay | A Claude plan that includes it | The tool is free. You pay for the plan or the model |
| Approving in the chat | You type `approve 4821` as a normal message. The part that holds back the message was tested | You type `/approve 4821`, with a small add-on. Not tested. Until it is, approve in a second window (section 5) |
| Work in Chrome | Official Chrome extension. It stops at a login page or a human check | Through a separate tool, in a work window that you open first. Only our rule makes it stop, not the program |
| Weekly job without a person | `claude -p` with a list of allowed tools | `opencode run` with a "weekly" agent that may do only a few things |
| A step that is not allowed, in the weekly job | Refused | Refused, but the job goes on and can look finished. `run.sh` checks the result for this reason |
| Rules file | `CLAUDE.md` | `CLAUDE.md` works too, if there is no `AGENTS.md` in the folder |
| Skills in `.claude/skills` | Yes | Yes |
| Locks | `.claude/settings.json` | `opencode.json` (section 3) |

Nothing essential is missing in OpenCode. Two things are weaker until you have tested them: approving in the chat, and stopping by itself on a website.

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
    { "action": "shell", "resource": "node tools/fetch_products.mjs", "effect": "allow" },
    { "action": "shell", "resource": "node tools/check_calendar.mjs", "effect": "allow" },
    { "action": "shell", "resource": "node tools/reddit_open.mjs *", "effect": "allow" },
    { "action": "shell", "resource": "npx hyperframes render *", "effect": "allow" },

    { "action": "grep", "resource": "*", "effect": "ask" },
    { "action": "external_directory", "resource": "*", "effect": "ask" },

    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "read", "resource": "*pending.json", "effect": "deny" },
    { "action": "edit", "resource": "*.env", "effect": "deny" },
    { "action": "edit", "resource": "*approvals.json", "effect": "deny" },
    { "action": "edit", "resource": "*pending.json", "effect": "deny" },
    { "action": "shell", "resource": "*.env*", "effect": "deny" },
    { "action": "shell", "resource": "*approvals.json*", "effect": "deny" },
    { "action": "shell", "resource": "*pending.json*", "effect": "deny" },
    { "action": "shell", "resource": "*chat.mjs*", "effect": "deny" },
    { "action": "shell", "resource": "*publish.mjs*--live*", "effect": "deny" }
  ]
}
```

- When OpenCode asks, choose "once". "Always" saves the answer for this folder. It can never lift a "deny".
- When all the tests have passed, add "deny" lines for editing `*opencode.json`, `*.opencode/*`, `*chat.mjs` and `*publish.mjs`. Take them out only while a person is there to update a script.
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

**The same limit as in Claude Code:** these locks stop the agent's own tools and the commands as written. They do not stop a new script from opening the same file. So read what the agent asks for before you say yes to a command that you do not know.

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
| `/show-week` | `show next week` | The posts open on a page. A pop-up shows the 4-digit number |
| `/approve 4821` or `/approve 4821 except 3` | `approve 4821` | Those posts are approved |
| `/stop-posting` | `stop posting` | Nothing more goes out |
| `/start-posting`, then `/start-posting 5150` | `start posting`, `start 5150` | Posting begins again |

Everything else is normal conversation, as in the main guide.

**A. For the agent: build the add-on**

1. Write `.claude/hooks/chat.mjs` as in Step 7, with all its rules. Let it also take one command as its argument (`node .claude/hooks/chat.mjs "approve 4821"`) and print the answer. In this form it must refuse when `SOCIAL_JOB=1` is set, and when it is not started by the add-on or from a real terminal.
2. Make a terminal add-on as described on https://opencode.ai/docs/build/plugins/cli. Register the four commands with `slash: { name, arguments: true }`. Each one starts `chat.mjs` with the typed text, and shows the answer with `context.ui.dialog.alert`.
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
| Your Claude plan | Claude Code installed and signed in on the same computer. Then `/connect` and "Claude Agent" | The official way. Do not use add-ons that copy Claude's sign-in into OpenCode: Anthropic is reported not to allow that |
| ChatGPT Plus or Pro | `/connect` and "Sign in with ChatGPT" | Counts against that plan |
| GitHub Copilot | `/connect` and GitHub Copilot | Counts against that plan |
| OpenCode Go | A subscription from OpenCode | Models that OpenCode has tested |
| An API key | A key from the model's maker, with billing | You pay for each use. Set a monthly limit at the maker |
| A model on your own computer | Ollama or LM Studio | Free to run, but needs a much stronger computer than any in the table of Part 1, and small models make more mistakes |

- The model's maker receives the texts and pictures that the agent works with. Choose one that the brand accepts.
- Use a strong model for the weekly job. A weak one skips steps and still says "done".
- After changing the model, run the tests in section 9 again, and check the first week more carefully.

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
  - { action: read, resource: "*.env.*", effect: deny }
  - { action: read, resource: "*pending.json", effect: deny }
  - { action: glob, resource: "*", effect: allow }
  - { action: skill, resource: "*", effect: allow }
  - { action: edit, resource: "content/*", effect: allow }
  - { action: edit, resource: "reports/*", effect: allow }
  - { action: edit, resource: "calendar.tsv", effect: allow }
  - { action: shell, resource: "node tools/fetch_products.mjs", effect: allow }
  - { action: shell, resource: "node tools/check_calendar.mjs", effect: allow }
  - { action: shell, resource: "node tools/ai_clip.mjs *", effect: allow }
  - { action: shell, resource: "node tools/ai_sound.mjs *", effect: allow }
  - { action: shell, resource: "npx hyperframes render *", effect: allow }
---

Follow every rule in CLAUDE.md. You prepare drafts. You never publish and never approve.
```

The first line forbids everything, also Chrome and any other connector. Only the lines below it open something. Searching inside files (`grep`) stays closed, because it could show what is in `.env`.

In `jobs/run.sh`, replace the `claude -p` command, which runs over several lines, with this one:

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
