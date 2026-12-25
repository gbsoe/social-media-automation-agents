# Social media automation using Claude Code and OpenCode

A step-by-step guide to run a brand's social media with an AI coding agent, Claude Code or OpenCode: it prepares a week of posts, you approve them in one chat box, and a plain script publishes them on time.

It works for any brand and any country. Everything that differs is a setting in one file.

**Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))**

## Choose your agent

| | Claude Code | OpenCode |
|---|---|---|
| What it is | Anthropic's coding agent | An open source coding agent |
| AI models | Claude | Many providers. You connect the one you want |
| Cost | A Claude plan that includes Claude Code | The tool is open source. You pay for the model you use |
| Steps in the guide | Written for it first | Being added |
| Set up | [Claude Code docs](https://code.claude.com/docs/en/setup) | [OpenCode docs](https://opencode.ai/docs) |

Pick one for each folder. The posting scripts are plain Node.js, so they stay the same with either one.

## Status

The guide is being finished and will be added here soon. It has not been tested with a real brand yet. The scripts are not included: your agent writes and tests them on your computer, one step at a time, by following the guide.

## How it works

1. **Prepare:** every week, the agent reads the products on the brand's website and drafts the posts, pictures, short videos and captions.
2. **Approve:** one person checks the week and approves each post. If anything changes after that, the post does not go out.
3. **Publish:** a script with no AI in it posts at the set time through Meta's official API, then checks that the post is live.
4. **Watch:** a daily check warns about anything late, missing or unclear.

## Platforms

| Platform | How it is published |
|---|---|
| Facebook Page | Automatic, after approval |
| Instagram | Automatic, after approval |
| Threads | Automatic, after approval. Off until you turn it on |
| TikTok | Prepared by the agent, scheduled by a person |

## What you need

- Claude Code with a Claude plan that includes it, or OpenCode with a model you connect
- A computer that stays on, with Node.js 22.19 or newer, ffmpeg and Google Chrome
- An Instagram professional account linked to a Facebook Page, and a TikTok account
- A website with a product list. Shopify shops usually have one at `/products.json`
- One person who approves posts, and one backup
- Optional: a Google Gemini API key, for AI clips that show no products

## Start with Claude Code

1. Install Claude Code, using the link above.
2. Make an empty folder for one brand in one country, for example `social-mybrand-sg`.
3. Put `social-media-automation-guide.md` in it, once it is added here.
4. Open Claude Code in that folder and type:

```
Read social-media-automation-guide.md and start with step 1.
```

## Start with OpenCode

1. Install it. On Mac or Linux:

```
curl -fsSL https://opencode.ai/v2/install | bash
```

On Windows, download the desktop app or the zip file from the [OpenCode docs](https://opencode.ai/docs).

2. Make the same kind of folder, for example `social-mybrand-sg`, and put `social-media-automation-guide.md` in it, once it is added here.
3. Before you start, save this in the folder as `opencode.json`. It keeps the agent away from your keys and your approvals:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "permissions": [
    { "action": "read", "resource": "*.env", "effect": "deny" },
    { "action": "read", "resource": "*.env.*", "effect": "deny" },
    { "action": "edit", "resource": "*.env", "effect": "deny" },
    { "action": "edit", "resource": "*approvals.json", "effect": "deny" },
    { "action": "shell", "resource": "*publish.mjs*", "effect": "deny" },
    { "action": "shell", "resource": "*approve*", "effect": "deny" }
  ]
}
```

4. Open a terminal in that folder, type `opencode`, then `/connect`, and choose your AI model provider.
5. Type:

```
Read social-media-automation-guide.md and start with step 1.
```

What is different from Claude Code:

- **Rules file:** OpenCode reads `AGENTS.md` first, and uses `CLAUDE.md` when there is no `AGENTS.md`. One `CLAUDE.md` works for both.
- **Locks:** the `.claude/settings.json` file in the guide does not work in OpenCode. The `opencode.json` above takes its place. Test each line: ask the agent to do it, and check that it is refused.
- **Approval:** the typed approval in the chat is built for Claude Code. With OpenCode, a person approves in their own terminal until the guide has tested steps for it.
- **Weekly job:** use `opencode run "..."`. Do not add `--auto`: it approves everything that is not blocked.

## Safety rules built into the guide

- Nothing is published without a person's approval of that exact post.
- One file, `STOP.txt`, stops everything.
- Products are always shown in the brand's real photos, never made by AI.
- Tokens and keys stay in `.env` on your computer. Never put that file on GitHub.
- No automatic likes, comments, follows or messages.

## Limits

- Platform rules and APIs change. Check the official pages linked in the guide before you write code.
- Finance, gold, alcohol and health products have special advertising rules. Ask someone who knows the local law first.
- This project is not connected to Anthropic, OpenCode, Meta, TikTok, Google or Shopify.

## Credits

Made and maintained by George B Sumantri.

GitHub: [@gbsoe](https://github.com/gbsoe). LinkedIn: [georgebsumantri](https://www.linkedin.com/in/georgebsumantri).

Copyright 2026 George B Sumantri.

## Open source projects used

HyperFrames, FFmpeg, Node.js and skills. Links and licences are at the end of the guide.
