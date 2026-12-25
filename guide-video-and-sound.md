# Video and sound: the detail behind Step 8

Last updated: 25 December 2026 (version 8.6)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Claude Code opens this file when it builds the video tools. A person only needs the tables in sections 1 and 2.

## 1. Two kinds of video

| Kind | Made with | Used for |
|---|---|---|
| Product video | HyperFrames on your computer, from the brand's real photos | Every product, always. No cost for each video |
| AI scene | One of the options below | Short scenes without products: a street in the morning, a table set for dinner, decorations for a holiday |

AI never draws, changes or animates a product. Customers must see what they will get.

## 2. Options, with our pick first

**AI video** (`AI_VIDEO_VIA` in `config.md`)

| Option | Setting | Price | Best for | The catch |
|---|---|---|---|---|
| **Google Flow through your Chrome (pick)** | `flow` | 50 free credits a day. A 5 second clip at 720p takes 15 credits, a 10 second clip 30. Paid Google AI plans add credits, from USD 4.99 a month | A few clips a week, at no extra cost | The computer must be on, with Chrome open and signed in. It can be blocked (section 4) |
| Gemini API (backup) | `api` | About USD 0.07 a second at 720p, 0.10 at 1080p. No free tier | Clips made on a schedule, with nobody there | Needs a key with billing |
| Seedance 2.0 (from ByteDance, through BytePlus) | `seedance` | About USD 0.15 a second at 720p, twice the Gemini price. The smaller "mini" model is about 0.08 | Bringing a still picture of your own to life. It ranked above Gemini at that in one public comparison in December 2026, and level with it on clips made from text | At least USD 30 paid first and not refunded, not offered in every country (not in the US or India), and a visible watermark until the script turns it off |

**Voice-over** (`VOICE_VIA`)

| Option | Setting | Price | Best for | The catch |
|---|---|---|---|---|
| **ElevenLabs (pick)** | `elevenlabs` | Starter, USD 6 a month: about 30 minutes of speech | The most natural voices | The free plan may not be used for business. Starter and higher may |
| Gemini text to speech | `gemini` | About USD 0.01 a minute, about 0.03 from 1 January 2027. A free tier exists | Lowest cost, over 130 languages, and the same key as Gemini video | On the free tier Google may use your text to improve its products |
| No voice | `none` | USD 0 | Short clips. Many people watch without sound | |

**Music** (`MUSIC_VIA`)

| Option | Setting | Price | Best for | The catch |
|---|---|---|---|---|
| **Google Lyria (pick)** | `lyria` | USD 0.04 for a 30 second clip, 0.08 to 0.10 for a full song | Music made to fit the video | Same Gemini key with billing. Ask for "instrumental only, no vocals" |
| Free tracks | `free` | USD 0 | No budget | Only CC0 or CC BY licences. CC BY needs a credit line in the caption |
| ElevenLabs Music | `elevenlabs` | Scale, USD 299 a month | Only if the brand already pays for that plan | Its music terms make Free, Starter, Creator and Pro "for individual use only". A business needs Scale (fewer than 10 staff), Business (fewer than 50) or Enterprise |

**Sound effects** (`SFX_VIA`)

| Option | Setting | Price | Best for | The catch |
|---|---|---|---|---|
| **The sound inside the AI clip (pick)** | `clip` | Included | Street, rain, kitchen, birds | You cannot change it afterwards |
| ElevenLabs sound effects | `elevenlabs` | 200 credits each, so about 150 a month on Starter if you use it for nothing else | One exact sound, such as a door or a bell | Business use needs Starter or higher |

Do not take popular songs from TikTok's or Instagram's own music lists. TikTok says that a business cannot use its general music library for commercial posts.

ElevenLabs is ending two models: `music_v1` on 31 January 2027, and the older sound effects model on 1 March 2027. Use the newest names on its models page.

**Start with this set:** Flow, ElevenLabs Starter, Lyria, and the sound inside the clip. That is about USD 7 a month.

## 3. Making clips in Flow through Chrome

The person types `make the clips` (any words will do). Then Claude:

1. Reads the scene ideas that the weekly job wrote in `content/<date>/clip.md`.
2. Opens Flow in the "Claude work" Chrome profile, looks at the credits left, and stops if there are not enough. It never buys credits and never changes the plan.
3. Makes each clip: vertical 9:16 for Reels, TikTok and Shorts, or wide 16:9 for long YouTube videos. 720p, 5 to 8 seconds. Through the Gemini API, a clip can be 3 to 15 seconds long.
4. Downloads it to `content/from-chrome/`, checks its length, size and sound with `ffprobe`, and looks at frames from the start, middle and end.
5. Throws away a clip that shows a product, a brand, a real person, broken text or a wrong hand, and tries once more. Two tries for each scene, no more.
6. Puts the clip into the video, runs `check_calendar.mjs`, writes the credits used in `reports/ai-spend.tsv`, and says "The clips are ready. Type: show next week".

This job makes files. It never posts anything, and the profile it works in is not signed in to any posting account.

**Set up the Chrome profile once** (Claude explains it, the person clicks). This is for Claude Code. For OpenCode, use [guide-opencode.md](guide-opencode.md), section 6:

- Make a new Chrome profile called "Claude work". Install the Claude in Chrome extension there, and only there, and sign it in with the same Claude account as Claude Code.
- Sign in there to the Google account for Flow, and to ElevenLabs if it is used. Use a Google account that does **not** own the YouTube channel.
- Do not sign in there to Facebook, Instagram, Threads, TikTok, Reddit or the shop's admin page.
- Set the download folder of that profile to `content/from-chrome/`, and turn off "Ask where to save each file".
- In Claude Code type `/chrome` once and turn on "Enabled by default".
- In Flow, turn off the visible watermark in the profile settings if the switch is there. In some countries (India, South Korea and Vietnam) it stays on, except on the highest plan. An invisible mark (SynthID) is always inside, and that is fine.

**Can it run on a schedule, with nobody there?** Not safely. Anthropic's pages describe Chrome only for sessions with a person, and it stops at any sign-in page. So the Thursday job writes the scene ideas, and the clips are made when the person types the line above. With `AI_VIDEO_VIA: api` the Thursday job makes them by itself.

**When Chrome or Flow does not work:** Claude says so in the chat. If a Gemini key and a monthly limit are set, it offers to make the clip through the API and names the cost first. If not, the post goes out with real photos only.

## 4. Do Google's rules allow this?

It is not clear, so check before the first clip:

- Google's terms (30 July 2026) forbid automated access that goes against the "machine-readable instructions" of a page, such as its `robots.txt` file, and forbid going around protective measures.
- We found no Flow page that allows or forbids an assistant in the person's own browser, and we could not open that file for Flow.
- People report that Flow sometimes answers "We detected unusual activity" and refuses to make a clip, also on paid accounts.

**Claude's first step:** read https://policies.google.com/terms and the `robots.txt` file of the site where Flow opens. If they forbid it, tell the person, set `AI_VIDEO_VIA: api`, and do not use Flow through Chrome. If Flow shows a human check or a warning, follow the warning box in Part 1 of the guide.

The Gemini API is the way that Google offers for programs. For a brand that cannot risk its Google account, choose `api` from the start.

## 5. The scripts

**`tools/ai_clip.mjs`** (only for `api` or `seedance`): sends a text prompt, waits, and saves the MP4.

- Gemini: use the newest Omni Flash model on Google's price page. Key: `GEMINI_API_KEY`. The script can ask for 9:16 or 16:9.
- Seedance: key `SEEDANCE_API_KEY`. Set its `watermark` field to off.

**`tools/ai_sound.mjs`**: makes a voice-over, a piece of music or a sound effect, and saves a WAV or MP3.

- ElevenLabs: key `ELEVENLABS_API_KEY`, made by the person on its website, with a spending limit on the key if the page offers one. We did not find a page that says plainly which plans include the API, so make one test call. If a key is not possible, Claude can make the voice-over on the ElevenLabs website through Chrome, like the Flow clips.
- Gemini voice and Lyria use `GEMINI_API_KEY`.

**Spending.** Both scripts add their cost to `reports/ai-spend.tsv` before each call and refuse to go over `AI_MONTHLY_LIMIT_USD` in `config.md`. The limit covers video, music, voice and sound effects together. Fixed plans, such as ElevenLabs Starter, are bought by the person and are not in this limit.

**Mixing.** Voice first, music about 18 dB lower, sound effects in between. Finish with `loudnorm` in ffmpeg at about -14 LUFS, so that every video sounds equally loud:

```
ffmpeg -i in.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -ar 48000 out.mp4
```

Always put the words on the screen too.

## 6. Rules for voices and labels

- **Never copy a real person's voice** without that person's written permission. Keep the permission in the brand's own files, not in this folder. The ready-made voices need none.
- No voice that pretends to be a customer, a doctor, a famous person or the owner.
- A person who speaks the language listens to every voice-over before approval.
- Mark AI like this:

| Platform | AI scene in the video | AI voice, no AI scene |
|---|---|---|
| Instagram, Facebook Reels | `is_ai_generated=true` | We turn it on too, to be safe |
| TikTok | AI-generated label in TikTok Studio | We turn it on too, to be safe |
| Reddit | No setting found. Say it in the text | Say it in the text |
| Threads | No setting found. Write "Opening scene made with AI" | Write "Voice made with AI" |
| YouTube | `containsSyntheticMedia=true` | Not on YouTube's list, unless it sounds like a real person. If AI music is the main point of the video, turn it on |

## 7. Templates

Build each one once with HyperFrames, show the person one still frame, then reuse it.

| Template | Shape and length | Where |
|---|---|---|
| **A, one product** | 1080 x 1920, 8 to 12 seconds | Reels, TikTok, Threads, Shorts |
| **B, three picks** | 1080 x 1920, 8 to 12 seconds | The same |
| **C, one tip** | 1080 x 1920, 8 to 12 seconds | The same |
| **D, YouTube Short with a story** | 1080 x 1920, 20 to 40 seconds | Shorts, and the same file for Reels and TikTok |
| **E, product video** | 1920 x 1080, 1 to 2 minutes | YouTube |
| **F, how-to video** | 1920 x 1080, 1 to 3 minutes | YouTube |

**A:** real photo with a slow zoom, product name, "Order at" and the country's website, in its language.
**B:** an occasion title, three real photos, the website.
**C:** one real photo and three short lines of advice.

**D, second by second**

| Seconds | Picture | Words |
|---|---|---|
| 0 to 3 | AI scene, or the best real photo | The question a customer really asks |
| 3 to 25 | 3 to 5 real photos, a new one every 4 to 6 seconds | The answer in short sentences, spoken and on the screen |
| 25 to 35 | Real product photo, logo | The website's name, said and shown. Links in a Short cannot be clicked |

**E, product video**

| Time | Picture | Words |
|---|---|---|
| 0:00 to 0:10 | AI scene of the moment it is for | Who it is for and what problem it solves |
| 0:10 to 0:50 | Real photos: whole, close up, size next to something known | What it is, from the website only |
| 0:50 to 1:20 | Real photos in use, if the brand has them | How to choose, use or care for it |
| 1:20 to 1:40 | Two or three other products | Which one for whom |
| Last 10 seconds | Logo and website | Where to order. The link is in the description |

**F, how-to video**

| Time | Picture | Words |
|---|---|---|
| 0:00 to 0:10 | The finished result, a real photo | What the viewer will be able to do |
| 0:10 to 0:20 | List on the screen | What you need |
| 0:20 to 2:20 | One screen for each step, 3 to 6 steps | One sentence or two for each step |
| 2:20 to 2:40 | Common mistake | What to avoid |
| Last 10 seconds | Logo and website | Where to find the products |

A how-to video needs photos of each step. If the brand has none, ask for them: five phone photos are enough. Do not fill the gap with AI pictures of the product.

**What one video costs to make** (our sums, from the prices above)

| | Short, 30 seconds, one 5 second AI scene | Long, 2 minutes, three 8 second AI scenes |
|---|---|---|
| AI scenes in Flow | 15 credits: free inside the daily 50 | 72 credits: two days of free credits |
| AI scenes through the Gemini API | USD 0.35 | USD 1.68 |
| Voice with ElevenLabs | About 500 of the 30,000 credits | About 2,000 of the 30,000 credits |
| Voice with Gemini, from 2027 | About USD 0.01 | About USD 0.05 |
| Music with Lyria | USD 0.04 | USD 0.10 |
| **All through the API** | **About USD 0.40** | **About USD 1.85** |

A 720p scene inside a 1080p video looks a little soft. If that bothers the approver, use 1080p in the API, or the free enlargement in Flow on a paid Google plan.

## 8. Check every video

- Look at frames from the start, middle and end: no cut-off text, no wrong photo.
- Every fact and delivery promise is on the website. No prices.
- Words stay inside the middle of the picture, away from the buttons that each app draws at the bottom and the right.
- Save as MP4, H.264 video and AAC audio, 24 to 60 frames a second, then run the faststart command in [guide-meta.md](guide-meta.md), section 4.

## 9. Pages used here

Read on 24 and 25 December 2026. Prices change: open the price page before turning anything on.

- Gemini API prices: https://ai.google.dev/gemini-api/docs/pricing
- Gemini API video guide: https://ai.google.dev/gemini-api/docs/omni
- Gemini API terms: https://ai.google.dev/gemini-api/terms
- Flow credits: https://support.google.com/flow/answer/16526234
- Flow plan prices: https://wavespeed.ai/blog/cost-and-billing/google-flow-pricing-2026/ (an article, US prices)
- Seedance prices: https://docs.byteplus.com/docs/en/modelark/model-pricing.md
- ElevenLabs plans: https://elevenlabs.io/pricing
- ElevenLabs terms: https://elevenlabs.io/terms-of-use
- ElevenLabs music terms (9 October 2026): https://elevenlabs.io/eleven-music-model-specific-terms
- TikTok on music for businesses: https://ads.tiktok.com/resources/help/article/commercial-music-library
- Claude Code with Chrome: https://code.claude.com/docs/en/chrome
