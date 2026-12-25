# Taking care of it: accounts, monthly update, photo and music rights

Last updated: 25 December 2026 (version 7.7)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Do section 1 before the first post. Do section 2 once a month. Read section 3 before you use a photo or a song that the brand did not make.

## 1. Account safety

### Before the first post

- [ ] **Two-step sign-in** is on for every account: Facebook, Instagram, Threads, TikTok, YouTube (Google), Reddit, Claude or the other AI service, ElevenLabs, GitHub, the online shop, and the email address behind them. Use an authenticator app or a security key where you can, not text messages.
- [ ] **Meta asks everybody for it.** In Meta Business Suite: Settings > Business portfolio info > Business options > Two-factor authentication > Everyone. Only a person with full control can change this.
- [ ] **Two people have full control** of the Facebook Page, the Meta business portfolio, the YouTube channel and the website. If one is ill, leaves or is locked out, the other can act. More than that is usually not needed.
- [ ] **The accounts belong to the brand,** with a company email address, not to one employee or an agency.
- [ ] **Every account has its own password,** kept in a password manager.
- [ ] **Backup codes** are printed or in the password manager, not in the project folder.
- [ ] **The computer** has a password, locks its screen, and its disk is encrypted. After a power cut an encrypted disk can wait for its password, and then nothing is posted. If nobody is near the computer, choose which matters more to you, and write it down.

Write in a private place, not in the project folder: each account, who has full control, and who has the second key. **Never write passwords or codes in the chat, in `config.md` or on GitHub.**

### When someone leaves, or a computer is lost or sold

Do this the same day:

| What | How |
|---|---|
| 1. Stop | Type `stop posting` |
| 2. People | Remove the person from the Meta business portfolio, the Page, the YouTube channel, Google Cloud, Google Analytics, Google Ads, TikTok, Reddit (if shared), the AI service, GitHub and the shop |
| 3. Sessions | In each account, sign out all other devices |
| 4. Keys | Make new keys for Meta, Threads, YouTube, Google, Gemini, ElevenLabs, DeepSeek and the alert webhook, and **switch off the old ones**. A new key does not always stop the old one |
| 5. Approver | Change the approver in `config.md` |
| 6. Start again | Do a dry run, look at next week, then type `start posting` |

Ask the agent: "Someone left. Make me the list of accounts and keys from config.md, and go through it with me." It reads the names only. You do each step yourself.

### If an account is hacked

1. Type `stop posting`.
2. Use the platform's own help page for hacked accounts. Open it yourself, never from a message.
3. Change the password of the **email address** first, then of the account.
4. Do the list above.
5. Delete wrong posts by hand, and tell customers in one short post when the account is yours again.

**False warnings.** Messages such as "your Page will be deleted, click here" are often fake, also when they come by chat or email. Open the platform yourself and look at its own notices.

## 2. The monthly update (about 45 minutes)

Pick a fixed day, for example the **first Tuesday of the month at 10:00**, after the day's work and not before a sales day. Put it in your calendar. Then type:

> Do the monthly update with guide-care.md, section 2. Go one step at a time, and ask me before you change anything.

| Step | What the agent does | What you do |
|---|---|---|
| 1. Stop | | Type `stop posting` |
| 2. Save | Runs the backup, and makes a copy of the whole folder except `.env` | Check that the backup is there |
| 3. System | Lists the updates for the computer | Install them, and restart |
| 4. Agent | Shows the version of Claude Code (`claude --version`) or OpenCode (`opencode --version`) and what is new | Say yes to the update |
| 5. Video tool | Shows what changed in HyperFrames, installs one fixed version and makes one still picture of each template | Compare the pictures |
| 6. Meta | Compares `META_API_VERSION` with the newest version | Say yes to a change |
| 7. Google | Reads the change pages of YouTube, Analytics and, if used, Google Ads | |
| 8. Keys | Shows which keys end in the next 60 days | Make new ones |
| 9. Rules | Reads the platforms' rule pages in the guides and lists what changed | Decide |
| 10. AI model | Checks whether the model still exists, and its price | Decide |
| 11. Test | Runs all automatic tests and a dry run of next week | Look at the result |
| 12. Start | Writes `reports/update-YYYY-MM.md` | Type `start posting` and the number |

**If a test fails,** go back to the copy from step 2, start posting again, and look at the problem in peace. Change one thing at a time, so that you know what broke it.

**What happens if you skip it?**

- **Meta:** each version works for at least two years. After that, Meta sends the calls to an older version that still works, without an error. So posts can change or fail without a clear reason.
- **Google Ads:** versions end faster. Look at Google's page for the dates.
- **Everything else:** security holes stay open.

**Nothing updates by itself during the week.** Claude Code may update itself. If the daily check fails right after that, look at the version first.

**Every three months,** also restore the backup on another computer or in another folder, with `STOP.txt` in it. A backup that nobody has tested is only a hope.

## 3. Photo and music rights

This is a practical checklist, not legal advice. For a big campaign, ask a lawyer in that country.

### Photos and videos

| Where it comes from | May you use it? |
|---|---|
| Made by the brand's own staff | Yes, usually. Ask people who can be recognised |
| Made by a paid photographer or agency | Only as the contract says. Check: social media, advertising, which countries, how long |
| The supplier's or maker's product photos | Only with their yes |
| **A customer's photo or review** | **Only with their written yes.** A tag, a hashtag or a public post is not a yes |
| A photo with other people in it | Ask them too. For anyone under 18, ask the parents in writing |
| Found on Google, Pinterest or another account | No |
| A free photo website | Read its licence. Many do not cover logos, or people who seem to recommend a product |
| Made with AI | Follow the rules in [guide-video-and-sound.md](guide-video-and-sound.md). Never a real person, a brand or a known character |

**A message to ask a customer.** The person sends it, not the agent:

> Hello! We love your photo. May we show it on our Instagram, Facebook, TikTok and website, with your account name? It is free of charge, and you can ask us to take it down at any time. If you agree, please reply "Yes, you may use my photo".

**Keep the proof.** Save a picture of the message and the answer in a private folder **outside** the project, because the project folder holds no customer names (rule 10). Give each one a number, such as `P-012`, and write only that number in the `notes` column of `calendar.tsv`.

If a customer changes their mind, take the photo down the same day, on every platform.

### Music

A song that you can choose in an app is not always free for a business.

| Music | For a brand |
|---|---|
| Popular songs from Instagram's, Facebook's or TikTok's lists | No, unless you have a licence |
| TikTok's Commercial Music Library | Yes, on TikTok. TikTok says that businesses must use it for all commercial posts. Do not take a song from there to another platform without checking its terms |
| Meta Sound Collection | Meant for Facebook and Instagram. Read its terms before you use a song elsewhere |
| YouTube Audio Library | Safe on YouTube. Some songs need the artist's name in the description. YouTube does not say that you may use them on other platforms |
| Google Lyria or ElevenLabs, made with AI | As their plan and terms allow: [guide-video-and-sound.md](guide-video-and-sound.md), section 2 |
| CC0 or CC BY songs | Yes. CC BY needs the artist's name in the text |
| "Royalty free" from a website | Read the licence. It often covers one channel or one project only |

**The simple way:** one video goes to several platforms, so use music that is allowed on all of them: AI music from your own plan, or CC0. Keep the licence or the receipt in the same private folder, and write its number (such as `M-004`) in `notes`.

**If a platform mutes or blocks a video:** do not upload it again. Look at the licence. If you have it, send it through the platform's own form. If not, take the video down and use other music.

## 4. Tests

- [ ] a post with a customer's photo and no `P-` number is stopped before approval
- [ ] a video with music that is not from `MUSIC_VIA` and has no `M-` number is stopped before approval
- [ ] the second person can really sign in and stop the posting
- [ ] the monthly update was done once from start to end, with a failed test on purpose

None of this has been run yet.

## 5. Pages used here

Read on 25 December 2026, some as copies from the days before.

- How long a Meta version works: https://developers.facebook.com/docs/graph-api/guides/versioning/
- Google Ads versions: https://developers.google.com/google-ads/api/docs/sunset-dates (the page with the dates did not open completely)
- TikTok, music for businesses: https://ads.tiktok.com/resources/help/article/commercial-music-library
- YouTube Audio Library: https://support.google.com/youtube/answer/3376882
- Instagram, music and Meta Sound Collection: https://help.instagram.com/402084904469945 (we could read only the title, so read it yourself)
- Safety of a Meta business portfolio: https://support.chatarchitect.com/books/meta-business-portfolio-setup/chapter/best-practices-for-security (another company's copy of the advice)
