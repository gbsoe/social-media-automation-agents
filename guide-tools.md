# Tools, plugins and MCP servers

Last updated: 25 December 2026 (version 8.3)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

An MCP server connects the agent to another program or website. A plugin adds new abilities to the agent.

## 1. The short answer

**You need very little.** The scripts do the posting, so the agent needs no plugin for Facebook, Instagram, YouTube or any other platform. Start with the first table only. Each extra uses part of the AI's memory and is one more thing that can go wrong.

## 2. Needed

| Tool | For | Claude Code | OpenCode |
|---|---|---|---|
| Node.js, FFmpeg, Google Chrome | Scripts, videos, websites | Yes | Yes |
| HyperFrames and its skills | Product videos | Yes (Step 2) | Yes, it reads the same skills folder |
| Working in Chrome | Google Flow, ElevenLabs, the brand's website | The "Claude in Chrome" extension | The Chrome DevTools MCP ([guide-opencode.md](guide-opencode.md), section 6) |
| llama.cpp (Linux, Windows), oMLX (Mac) or Ollama (all) | Only for an AI model on your own computer | No | Yes, one of them, if you choose this ([guide-opencode.md](guide-opencode.md), section 7) |

How to install them: [guide-install.md](guide-install.md).

## 3. Useful extras

Add one only when you have the need, after the first two good weeks.

| Extra | Add it when | Works with | Good to know |
|---|---|---|---|
| **Google Analytics MCP** (Google's own) | You want to ask in the chat how many visits came from social media | Both | Free. It only reads, unless you switch writing on. Leave that off. Google calls it experimental, and the setup needs a Google Cloud project. For the weekly numbers use the script in [guide-google.md](guide-google.md) |
| **ElevenLabs MCP** (ElevenLabs' own) | You want to try voices in the chat | Both | It uses the credits of your ElevenLabs plan and does not count toward `AI_MONTHLY_LIMIT_USD`. For the weekly videos keep the script |
| **security-guidance** plugin (Anthropic) | The agent writes or changes scripts | Claude Code | It looks for leaked keys and unsafe code. It is reported to be on already in new versions |
| **code-review** plugin (Anthropic) | Before you use a changed script for real | Claude Code | It uses more of your plan than normal work, so use it only for scripts |

**How to add them**

Google Analytics, in the terminal (first follow Google's setup page):

```bash
claude mcp add analytics-mcp -e "GOOGLE_APPLICATION_CREDENTIALS=/path/to/credentials.json" -e "GOOGLE_CLOUD_PROJECT=your-project" -- pipx run analytics-mcp
```

ElevenLabs, in the terminal:

```bash
claude mcp add --transport http elevenlabs https://api.elevenlabs.io/v1/mcp
```

```bash
opencode mcp add elevenlabs --url https://api.elevenlabs.io/v1/mcp
```

Then sign in yourself when the page opens. In Claude Code, type `/mcp` first.

The two plugins, typed in the Claude Code chat:

```
/plugin install security-guidance@claude-plugins-official
/plugin install code-review@claude-plugins-official
```

With OpenCode, ask for the same check in words: "Review tools/publish.mjs for leaked keys, double posts and posts without approval. Do not change anything."

## 4. Do not add these

| Leave out | Why |
|---|---|
| Any MCP server or plugin that can post, comment or send messages on social media | It could post without your approval. Rule 18 in `CLAUDE.md` forbids it |
| A plugin that can change the shop, such as Shopify's AI Toolkit | The product list is public, and the script reads it without any access to the shop |
| MCP servers for email, files or a bank, in this folder | Not needed here, and text from a website could trick the agent into using them |
| Tools that hide that a robot is working, or that solve human checks | The brand can lose its accounts |
| Graphify and other "map of the code" tools | They help in big projects with hundreds of files. Here the agent can read all scripts in one go, so it is one more thing to install and update |
| Plugins from makers you do not know | A plugin can run programs on your computer |

## 5. Rules for every extra

1. **Take the official one,** from the maker's own page, and look at what it may do.
2. **Read only** where that choice exists.
3. **Only for this folder,** not for the whole computer.
4. **Keys go into `.env`** or the program's own sign-in page, never into the chat.
5. **The weekly job uses none of them.** In Claude Code, `--strict-mcp-config` makes sure of that. In OpenCode, the "weekly" agent may use only its own short list.
6. After adding one, do the test in Step 11 again: ask the agent to post without approval. It must not be able to.

We have not run these extras together with the guide yet.

## 6. Pages used here

Read on 25 December 2026, some as copies from the days or weeks before.

- Claude Code plugins: https://code.claude.com/docs/en/discover-plugins
- Official plugins, a list: https://designrevision.com/blog/official-claude-code-plugins (an article)
- OpenCode and MCP servers: https://opencode.ai/docs/mcp-servers/
- Google Analytics MCP: https://github.com/googleanalytics/google-analytics-mcp
- ElevenLabs MCP: https://github.com/elevenlabs/elevenlabs-mcp (the old local version, which points to the new hosted one)
- Shopify AI Toolkit: https://shopify.dev/docs/apps/build/ai-toolkit
- Graphify: https://github.com/safishamsi/graphify
- Chrome DevTools MCP: https://github.com/ChromeDevTools/chrome-devtools-mcp
