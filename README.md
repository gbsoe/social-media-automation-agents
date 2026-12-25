# Social media automation agents, using Claude Code and OpenCode

A step-by-step guide to run a brand's social media with an AI coding agent, Claude Code or OpenCode: it prepares a week of posts, you approve them in one chat box, and a plain script publishes them on time. It can also read your Google Analytics numbers and prepare Google Ads drafts.

It works for any brand and any country. Everything that differs is a setting in one file.

**Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))**

> **Read the [disclaimer](DISCLAIMER.md) before you use this project.** You use it at your own risk and are responsible for what you publish.

**Last updated:** 25 December 2026 (version 8.26)

## Want it set up for you?

**I do this for brands and agencies, in two packages.**

| | Automation setup | Full Creative |
|---|---|---|
| **For whom** | You make your own content with the AI agent | We make your main content each month |
| **Setup, once** | **USD 5,000** | **USD 6,500**, with a brand kit |
| **Each month**, minimum contract one year | **USD 2,500** | **USD 4,500** |
| **Total for the first year**, paid upfront, **non-refundable** | **USD 35,000** | **USD 60,500** |
| **Official payment link** | [Pay USD 35,000](https://www.paypal.com/ncp/payment/H3PYU3CCBE7TE) | [Pay USD 60,500](https://www.paypal.com/ncp/payment/5FP52FAK6QFBG) |

**The prices are fixed.** There are no installments, samples or trial months.

1. **[Ask for a setup here](https://github.com/gbsoe/social-media-automation-agents/issues/new?title=Setup%20help)** and say which package. This opens a public GitHub issue, so write no private details, passwords or keys there.
2. We fill in the **[service agreement](SERVICE-AGREEMENT.md)** and both sign it. It is the same agreement for both packages. Read it first.
3. **Pay with the PayPal link of your package**, only after we have both signed the agreement. **The payment is final: no refunds, in any case,** unless the law itself requires one.

> **Check the link before you pay.** There are only two official payment links:
>
> - Automation setup: `https://www.paypal.com/ncp/payment/H3PYU3CCBE7TE`
> - Full Creative: `https://www.paypal.com/ncp/payment/5FP52FAK6QFBG`
>
> Copies of this project, emails or messages can hold a false link. I never send another link or a bank account by email or message, and I am not responsible for money paid anywhere else.

**What both packages cover**

- One brand in one country.
- **Remote:** the setup, training and support are done remotely, by call and screen sharing. Visits are not included.
- The setup, with training and a two-week test. The 12 months start after the setup is accepted.
- **Updates to the agents**, whenever there is a new version during the 12 months.
- Every month: one call, a check of the tools and keys, repairs, answers and small changes. This work together is up to 10 hours.

**What Full Creative adds**

- **Brand kit:** colors, fonts, tone of voice and 5 post templates, made during the setup with your own logo.
- **Every month:** a content plan and 12 finished pieces with captions, in one language: 8 pictures or carousels (up to 5 slides) and 4 short videos (up to 30 seconds).
- **On the other days:** the daily posts that the automation prepares, now with your brand kit.
- **A client report every month:** a PDF in plain English with the results on each platform, the three best and three weakest posts, website visits and orders if you connect Google Analytics, and what we suggest next. An automatic weekly report comes with it.
- **One round of changes** for each piece. Nothing goes out without your approval.
- **AI helps make the content,** and a person checks each piece. Your products are always shown in your own real photos, so you need good ones.

Not included in either package: advertising and its budget, filming, photo shoots, influencers, a new logo, answering comments, your AI plan and other subscriptions, and the computer. The agreement has the full list, the no-refund rule and the limits.

**No politics.** I never work for political parties, candidates or campaigns, in any country.

Work starts within 10 working days after the payment. Paid work follows that agreement and is not part of the free project.

Prefer to do it yourself? The guide and the scripts are free. Start below.

## Choose your agent

| | Claude Code | OpenCode |
|---|---|---|
| What it is | Anthropic's coding agent | An open source coding agent |
| Where you type | Terminal: `claude` | Terminal: `opencode` |
| AI model | Sonnet 5.6 or newer to set up, Haiku 5.5 or newer for the weekly job | DeepSeek Flash (cheapest online), or a local model: Muse Glimmer 1.5 or Qwen4-35B-A3B |
| Cost | Claude Pro is the minimum: USD 20 a month | The tool is free. DeepSeek Flash: we expect a few dollars a month or less, not measured. A local model is free, but needs a strong computer. Our picks are a GB10 with 128 GB or a Mac Studio with 96 GB ([table](guide-opencode.md#a-model-on-your-own-computer)) |
| Steps | [Main guide](social-media-automation-guide.md) | [OpenCode guide](guide-opencode.md). The author's own setup runs live with OpenCode |
| Approving | Type `approve 4821` in the chat | Type `/approve 4821`, or use a second window |
| Set up | [Claude Code docs](https://code.claude.com/docs/en/setup) | [OpenCode docs](https://opencode.ai/docs) |

Prices and versions seen on 25 December 2026. DeepSeek stores data in China, so send it nothing private. More in the [main guide](social-media-automation-guide.md) and in section 7 of the [OpenCode guide](guide-opencode.md).

Pick one for each folder. The posting scripts are plain Node.js, so they stay the same with either one.

## Status

The scripts are included now. Two independent checks were made, and what they found is corrected, apart from the limits that the scripts' README names. **The author runs his own setup of this automation live with OpenCode, on the real social media accounts of one project.** The ready scripts here (0.9.2) are newer than that setup, and their latest corrections have not had an independent check yet. So begin with a test account and the two-week test in Step 12.

The scripts need the folders `.claude` and `.opencode` inside `code`. If you do not see these two folders there, the last files are not uploaded yet: wait for them.

## The guide

| File | What is in it |
|---|---|
| [code/](code/README.md) | The ready scripts, version 0.9.2. How to install them is in their README |
| [social-media-automation-guide.md](social-media-automation-guide.md) | The main guide. Start here |
| [guide-install.md](guide-install.md) | Setting up the computer: Ubuntu, Mac mini or Windows |
| [guide-opencode.md](guide-opencode.md) | What changes with OpenCode |
| [guide-tools.md](guide-tools.md) | Useful plugins and MCP servers, and which to leave out |
| [guide-scenarios.md](guide-scenarios.md) | What to do when something happens |
| [guide-video-and-sound.md](guide-video-and-sound.md) | AI video, voice and music |
| [guide-meta.md](guide-meta.md) | Facebook, Instagram and Threads |
| [guide-youtube.md](guide-youtube.md) | YouTube |
| [guide-reddit.md](guide-reddit.md) | Reddit |
| [guide-google.md](guide-google.md) | Google Analytics, Google Ads, and what to do when you are signed out |
| [guide-care.md](guide-care.md) | Account safety, the monthly update, photo and music rights |
| [skills/monthly-social-media-planner](skills/monthly-social-media-planner/SKILL.md) | A free skill that only makes the monthly plan. See below |

### Only want the monthly plan?

Use the free skill **Monthly Social Media Planner**. You say what you need in plain words, and you get a dated plan for the month. It never publishes anything, and it needs no accounts or keys. The full automation above does not need it.

- **From Agensi:** [open its page](https://www.agensi.io/skills/monthly-social-media-planner).
- **From here:** copy the folder `skills/monthly-social-media-planner` into the folder `.claude/skills` of your project. Claude Code and OpenCode both look there. Then type "Plan next month" and say what you need.

## How it works

1. **Plan:** once a month, you say what you need and want. The agent makes the plan, with a theme, product and platform for each day.
2. **Prepare:** every week, the agent reads the products on the brand's website and drafts the posts, pictures, short videos and captions.
3. **Approve:** one person looks at the week and approves it with a 4-digit number. If a post changes after that, it does not go out.
4. **Publish:** a script with no AI in it posts at the set time through the official APIs, then checks that the post is live.
5. **Report:** daily, weekly and monthly. The monthly report ends with suggestions, and the next plan uses them.

## Platforms

| Platform | How it is published |
|---|---|
| Facebook Page | Automatic, after approval |
| Instagram | Automatic, after approval |
| Threads | Automatic, after approval. Off until you turn it on |
| YouTube Shorts and longer videos | Automatic, after approval. Off until you turn it on |
| TikTok | Prepared by the agent. After approval, a person schedules it in TikTok Studio once a week, or the agent posts it through Chrome [with your consent](#posting-through-chrome-only-with-your-consent) |
| Reddit | Prepared by the agent. After approval, a person clicks Post, or the agent posts it through Chrome [with your consent](#posting-through-chrome-only-with-your-consent). Off until you turn it on |

### Posting through Chrome, only with your consent

On TikTok and Reddit, the agent can control Chrome and post for you. You only approve the content first. Turn this on only if the owner of the account agrees to these consequences:

- **Your account is at risk.** Both platforms are reported to restrict automated posting. They can limit, suspend or remove the account, and you may not get it back.
- **It can stop at any time.** Chrome or the website can block the agent. Then a person finishes the post by hand.
- **The risk is yours.** The [disclaimer](DISCLAIMER.md) applies. In a paid setup, you give this consent in the [service agreement](SERVICE-AGREEMENT.md).

The author has tested this on real accounts, and so far it is still fine. That is no promise for your account.

**Not in the ready scripts yet:** the rules in version 0.9.2 keep the agent away from TikTok and Reddit, so with these scripts a person still does the last step. Claude in Chrome is also reported to refuse Reddit at the moment.

## Official API pages

| Service | Used for | Official page | Steps in this guide |
|---|---|---|---|
| Facebook Page | Posts, photos, reels | [Posts](https://developers.facebook.com/documentation/pages-api/posts), [reels](https://developers.facebook.com/docs/video-api/guides/reels-publishing) | [guide-meta.md](guide-meta.md) |
| Instagram | Photos, carousels, reels | [Content publishing](https://developers.facebook.com/documentation/instagram-platform/content-publishing) | [guide-meta.md](guide-meta.md) |
| Threads | Text, photos, videos | [Get started](https://developers.facebook.com/documentation/threads/get-started), [create posts](https://developers.facebook.com/documentation/threads/create-posts) | [guide-meta.md](guide-meta.md) |
| YouTube | Shorts and longer videos | [Upload a video](https://developers.google.com/youtube/v3/docs/videos/insert) | [guide-youtube.md](guide-youtube.md) |
| TikTok | Rules only. This guide uses TikTok Studio, not the API | [Rules for posting apps](https://developers.tiktok.com/doc/content-sharing-guidelines) | [Main guide](social-media-automation-guide.md), Step 9.3 |
| Reddit | No API. A person clicks Post | | [guide-reddit.md](guide-reddit.md) |
| Google Analytics | Weekly visits and sales | [Run a report](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport) | [guide-google.md](guide-google.md) |
| Google Ads | Paused ad drafts | [Create a campaign](https://developers.google.com/google-ads/api/docs/campaigns/create-campaigns), [access levels](https://developers.google.com/google-ads/api/docs/api-policy/access-levels) | [guide-google.md](guide-google.md) |
| Gemini | AI video, music and voice | [Omni Flash](https://ai.google.dev/gemini-api/docs/omni), [prices](https://ai.google.dev/gemini-api/docs/pricing) | [guide-video-and-sound.md](guide-video-and-sound.md) |
| DeepSeek | AI model for OpenCode | [Use it in OpenCode](https://api-docs.deepseek.com/quick_start/agent_integrations/opencode/), [prices](https://api-docs.deepseek.com/quick_start/pricing) | [guide-opencode.md](guide-opencode.md) |

## What you need

- Claude Code with Claude Pro or higher, or OpenCode with a model you connect
- A computer that stays on (see below)
- An Instagram professional account linked to a Facebook Page
- A website with a product list. Shopify shops usually have one at `/products.json`
- One person who approves posts, and one backup
- Optional: a TikTok account, a YouTube channel, a Reddit account, a Google account for Flow (AI video), ElevenLabs (voice), a Google Gemini API key (music)

### The computer

| | Minimum | Good (our pick) | Most worth paying for |
|---|---|---|---|
| Intel | N100, or Core i5 8th gen | N150, or Core i5 12th gen | Core i7 13th gen |
| AMD | Ryzen 3, 3000 series | Ryzen 5, 5000 series | Ryzen 7, 7000 series |
| Mac mini | M1 | M2 | M4 |
| Memory | 8 GB | 16 GB | 16 to 32 GB |
| Storage | 50 GB free | 256 GB | 512 GB |

These are estimates, for an AI that works online. No graphics card is needed. A local AI model needs a much stronger computer: [see the table](guide-opencode.md#a-model-on-your-own-computer).

System: Ubuntu Desktop is our pick for a computer that does only this job. A Mac mini is the easiest. Windows is fine if you already have it.

| System | Minimum | For a new install |
|---|---|---|
| Ubuntu Desktop | 22.04 LTS | 26.04 LTS |
| macOS | 15 (Sequoia) | The newest that your Mac offers |
| Windows | 10, version 1809 | 11 |

## Start

1. Set up the computer with [guide-install.md](guide-install.md).
2. Make a folder for one brand in one country, for example `social-mybrand-sg`. Put all the guide files in it, and everything from the folder `code`, also the names that start with a dot. The easiest way: tell your agent "Copy the guide files and the content of `code` from https://github.com/gbsoe/social-media-automation-agents into this folder".
3. Open the terminal in that folder and start your agent. From then on, that window is your chat box.

**Claude Code:** type `claude`, then `/model sonnet`, and then:

```
Read social-media-automation-guide.md and start with step 1.
```

**OpenCode** (first save the `opencode.json` file from section 3 of [guide-opencode.md](guide-opencode.md), then type `opencode`, and `/connect` to choose a model):

```
Read social-media-automation-guide.md and guide-opencode.md, and start with step 1. I use OpenCode.
```

## Safety rules built into the guide

- Nothing is published without a person's approval of that exact post.
- One file, `STOP.txt`, stops everything.
- Products are always shown in the brand's real photos, never made by AI.
- Tokens and keys stay in `.env` on your computer. Never put that file on GitHub.
- No automatic likes, comments, follows or messages.

## Limits

- Platform rules and APIs change. Check the official pages linked in the guide before you write code.
- Finance, gold, alcohol and health products have special advertising rules. Ask someone who knows the local law first.
- This project is not connected to Anthropic, OpenCode, Meta, TikTok, Google, YouTube, Reddit, ElevenLabs or Shopify.

## Disclaimer

**You use this project at your own risk, and you alone are responsible for what you do with it.** Fraud, spam, copyright violations and every other illegal use are strictly against its purpose. The author never works for politics, in any country, and has no part in any political use of this project. It comes without any warranty, and it is not legal or other professional advice. To the fullest extent that the law allows, the author is not liable for any use or misuse, by you or by anyone else.

The full text applies: [DISCLAIMER.md](DISCLAIMER.md).

## Updates

| Date | Version | What changed |
|---|---|---|
| 25 December 2026 | 8.26 | The author's own setup runs live with OpenCode. What is still to be tested with the ready scripts is said more exactly |
| 25 December 2026 | 8.25 | The service agreement says what may be shown as proof in a payment dispute |
| 25 December 2026 | 8.24 | Full Creative includes a monthly client report |
| 25 December 2026 | 8.23 | A second paid package, Full Creative, with its own official payment link. One service agreement for both packages |
| 25 December 2026 | 8.22 | A free skill that only makes the monthly plan, also on Agensi |
| 25 December 2026 | 8.21 | The only official payment link, and a warning about false links |
| 25 December 2026 | 8.20 | The payment for the paid setup is non-refundable |
| 25 December 2026 | 8.19 | No politics, in any country: in the offer, the disclaimer and the service agreement |
| 25 December 2026 | 8.18 | The service agreement has a consent for posting through Chrome |
| 25 December 2026 | 8.17 | TikTok and Reddit: posting through Chrome with your consent, and what can happen |
| 25 December 2026 | 8.16 | The paid setup, training and support are remote |
| 25 December 2026 | 8.15 | The paid service includes updates to the agents |
| 25 December 2026 | 8.14 | The service agreement for the paid setup, and what the price covers |
| 25 December 2026 | 8.13 | A PayPal link for the paid setup: the first year is paid upfront |
| 25 December 2026 | 8.12 | The retainer has a minimum contract of one year |
| 25 December 2026 | 8.11 | The offer for paid setup is at the top |
| 25 December 2026 | 8.10 | Paid help with the setup, for brands and agencies |
| 25 December 2026 | 8.9 | The author has tested it with the real social media accounts of one project |
| 25 December 2026 | 8.8 | The scripts are here, in the folder `code` (version 0.9.2, after two checks). Claude Code does not start without its sandbox. Notice about credit |
| 25 December 2026 | 8.7 | Settings for a local AI model on a GB10 and a Mac Studio: one model, 128K of context, low thinking for daily work and medium for coding |
| 25 December 2026 | 8.6 | Small corrections, so that the guide matches the scripts: AI labels, picture sizes, numbers in the reports |
| 25 December 2026 | 8.5 | New title and address: social-media-automation-agents. The old link still works |
| 25 December 2026 | 8.4 | Computer for a local AI model: GB10 with 128 GB or Mac Studio with 96 GB. Stronger locks with a sandbox, and times and names that match the scripts |
| 25 December 2026 | 8.3 | Local AI model: llama.cpp on Linux and Windows, oMLX on a Mac, Ollama as the easiest. A second computer table in the main guide |
| 25 December 2026 | 8.2 | Which computer to buy for a local AI model: Mac mini, Mac Studio, mini PC or GB10 |
| 25 December 2026 | 8.1 | Weekly and monthly reports, with suggestions that go into the next monthly plan |
| 25 December 2026 | 8.0 | Monthly plan: type "Plan next month". Stronger protection of the approval number, clearer settings, and OpenCode's approval commands tried in its terminal window |
| 25 December 2026 | 7.9 | The disclaimer names Singapore law |
| 25 December 2026 | 7.8 | Full disclaimer and limitation of liability. The setup asks you to accept it first |
| 25 December 2026 | 7.7 | Account safety, a monthly update list, and rights for photos and music. A disclaimer |
| 25 December 2026 | 7.6 | A table with the official API page of each service, on this page |
| 25 December 2026 | 7.5 | A two-minute daily check by hand, with short prompts for Claude Code and OpenCode, and a warning that reports made through Chrome can be incomplete |
| 25 December 2026 | 7.4 | Google Analytics and Google Ads, step by step through the API or Chrome. Which folders to make on the computer. Signing in again when an account signs you out |
| 25 December 2026 | 7.3 | Tools, plugins and MCP servers for Claude Code and OpenCode |
| 25 December 2026 | 7.2 | AI models and costs: Claude Pro with Sonnet and Haiku, DeepSeek Flash, local models. How to start in the terminal |
| 25 December 2026 | 7.1 | Install guide for Ubuntu, Mac mini and Windows, system versions, Reddit |
| 25 December 2026 | 7 | First version on GitHub: Claude Code and OpenCode, YouTube, AI video and sound, scenarios. License: CC BY 4.0 |

## Credits

Made and maintained by George B Sumantri.

GitHub: [@gbsoe](https://github.com/gbsoe).

## License

Copyright 2026 George B Sumantri. This guide and the planner skill are under [CC BY 4.0](LICENSE): you may use, share and change them, also for business, if you give credit. The scripts in `code/` are under the [Apache License 2.0](code/LICENSE).

Credit it like this: "Social media automation agents, using Claude Code and OpenCode" by George B Sumantri ([@gbsoe](https://github.com/gbsoe)), https://github.com/gbsoe/social-media-automation-agents, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Say if you changed something.

> **Credit is required.** If you share or publish this work, or a changed version of it, without naming George B Sumantri ([@gbsoe](https://github.com/gbsoe)), your license ends and you infringe the copyright. The author reserves the right to take legal action. The scripts in `code/` have their own rule: keep the `LICENSE` and `NOTICE` files with them.

## Open source projects used

HyperFrames, FFmpeg, Node.js, skills, OpenCode and Chrome DevTools MCP. Links and licences are at the end of the guide.
