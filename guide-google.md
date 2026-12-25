# Google Analytics and Google Ads

Last updated: 25 December 2026 (version 8.6)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Both are optional. Start with Analytics. Add Ads only after the posts have run well for a month.

## 1. API or Chrome?

| | Through the API (our pick) | Through Chrome |
|---|---|---|
| How it works | A small script talks to Google | The agent clicks through Google's website while you watch |
| Best for | Everything that repeats, such as the weekly numbers | The first setup, or something you do once |
| Needs you at the computer | Only for the setup | Every time |
| Breaks when | Google ends a key or changes the API version | A button moves, you are signed out, or Google shows a human check |
| Setup | More steps at the start | Almost none |

You can mix them: set things up once in Chrome, then let the API do the weekly work.

> **Careful with an agent in Google Ads through Chrome.** Google's advertising terms (we read the copy for Australia) forbid "any automated means" of collecting Google's ad data. From January 2027, Google is also reported to ban AI agents from the websites of its other ad products (Display & Video 360, Campaign Manager 360, Search Ads 360, Ad Manager and Authorized Buyers). The reports say that Google Ads itself is not on that list, and that the official API stays allowed. Google's own page did not show the new text yet when others checked it on 22 December.
>
> So for **Google Ads**: use the API for everything that repeats and for all reports. Use Chrome only for the first setup, with you watching, at your own risk. The safest way in Chrome is that the agent writes everything and you paste it in.

**Always yours, in both ways:** signing in, codes, accepting terms, making keys, the payment method, and switching an ad on.

## 2. What the agent does and what you do

| Step | Agent | You |
|---|---|---|
| Google account and Analytics account | Explains each screen | Sign in, accept Google's terms |
| Property and web data stream | Creates them through the API, or tells you what to click | Say yes |
| Tag on the website | Checks that it works | Add it once, for example in Shopify's "Google & YouTube" app |
| Google Cloud project and APIs | Runs the commands | Sign in once |
| Key for the weekly report | Tells you the command | Run it yourself |
| Weekly numbers | The script, by itself | Read them |
| Ad campaign | Writes it and creates it **paused** | Check it, and switch it on in Google Ads |

## 3. Google Analytics: set it up once

1. **Account.** Go to https://analytics.google.com, choose "Start measuring" and accept the terms. Use a Google account that belongs to the brand.
2. **Property.** Name it, for example `My Brand Singapore`, with the country's time zone and currency.
3. **Web data stream.** Enter the website's address and leave "enhanced measurement" on. You get an ID that starts with `G-`.
4. **Tag.** On Shopify, install the "Google & YouTube" app and connect the property. On another website, paste the `G-` ID into its Analytics field, or let the web developer add Google's tag. If the website still has a password page, nothing is counted.
5. **Cookies.** Many countries require a visitor's yes before Analytics starts. Ask the person who looks after the website's cookie banner and privacy page.
6. **Test.** Open the website on your phone and look at "Realtime" in Analytics. The first numbers can take 30 minutes.

If you already have Analytics, start with section 4.

## 4. Google Analytics: the weekly numbers through the API

The free quota (200,000 "tokens" a day for a normal property) is far more than one weekly report needs.

**Connect it once**

1. Install Google's `gcloud` program: https://cloud.google.com/sdk/docs/install
2. **You** sign in, in the terminal: `gcloud auth login`
3. The agent runs these after your yes. Change `mybrand-sg-social` to your own name:

   ```bash
   gcloud projects create mybrand-sg-social
   gcloud config set project mybrand-sg-social
   gcloud services enable analyticsdata.googleapis.com
   gcloud iam service-accounts create social-reports
   ```

   If you made a Google Cloud project for YouTube already, use that one and skip the first line.
4. **You** make the key. It is saved outside the project folder, so that it is never in the backup or on GitHub:

   ```bash
   mkdir -p ~/.config/social-mybrand-sg
   gcloud iam service-accounts keys create ~/.config/social-mybrand-sg/google-reports.json --iam-account social-reports@mybrand-sg-social.iam.gserviceaccount.com
   chmod 600 ~/.config/social-mybrand-sg/google-reports.json
   ```

   The commands are for Mac and Linux. On Windows the agent gives you the same in PowerShell. Some companies do not allow such keys. Then use Google's own sign-in: `gcloud auth application-default login`, as Google's quickstart shows.
5. In Analytics, open Admin > Property access management, and add `social-reports@mybrand-sg-social.iam.gserviceaccount.com` as **Viewer**. Viewer can read and change nothing.
6. In `config.md`: `ANALYTICS: api` and `GA_PROPERTY_ID` (the number under Admin > Property details). In `.env`: `GOOGLE_REPORTS_KEY`, with the path of the key file.

Add the key file to the `deny` lists, so that the agent cannot open it.

**`tools/read_analytics.mjs`** (plain code, no AI) calls `POST https://analyticsdata.googleapis.com/v1beta/properties/<id>:runReport` with the permission `analytics.readonly`. Once a week it saves in `reports/analytics-week-NN.tsv`:

| Ask for | Field in the API |
|---|---|
| Which platform the visit came from | `sessionSource`, `sessionMedium` |
| Which brand and post | `sessionCampaignName`, `sessionManualAdContent` |
| Visits, and visits with real interest | `sessions`, `engagedSessions` |
| Orders and sales | `ecommercePurchases`, `purchaseRevenue` |

Check the field names in Google's list before writing the code: we could not open the part of the page with them.

This works because every link in a post has tags (Step 13). A post without tags shows up as "direct" or "referral".

**When it runs:** every Monday 08:00, before the weekly report. For the monthly report, also on the 8th at 08:00: `node tools/read_analytics.mjs --month`. Add it to the scheduled jobs in Step 11. Then type in the chat: "What did social media bring this week?"

**Read it carefully:**

- Analytics counts only visitors who said yes to cookies, so it shows less than the shop's own numbers. For orders, trust the shop.
- Numbers of the last two days can still change.
- Few visits prove nothing. See Step 13.

### The same in Chrome, step by step

Use this when you do not want to set up the API yet.

1. Open Chrome in the profile that is signed in to the brand's Google account. **You** sign in and accept the terms.
2. For this one time, add `analytics.google.com` to `CHROME_SITES` in `config.md`.
3. In the agent's chat, connect Chrome (Claude Code: `/chrome`), and type:

   > Open Google Analytics in Chrome. Make a property called "My Brand Singapore" with the time zone of Singapore and the currency SGD, and a web data stream for https://www.example.com. Stop before every terms page and show me each screen before you save.

4. Put the `G-` ID on the website (section 3, point 4), and test it with Realtime.
5. **Every week, by hand:** type this in the chat while you are at the computer:

   > In Google Analytics, open Reports > Acquisition > Traffic acquisition, for last week. Write visits, orders and sales for each social platform in reports/. Change nothing.

6. If you are signed out, sign in by hand and type `continue` (section 6).
7. Take the site out of `CHROME_SITES` when you no longer use it this way.

The menu names can change. If the agent cannot find a page, let it use the search box at the top.

## 5. Google Ads: can the agent set it up?

**Yes, through the API or in Chrome.** But ads spend real money, so the rules are stricter.

| Rule | Why |
|---|---|
| Every campaign is created **paused** | Google switches a new campaign on by itself if the script does not say "paused" |
| Only you switch it on, in Google Ads | That click starts the spending |
| Set `ADS_DAILY_LIMIT` in `config.md`, and start small | On a single day a campaign can spend up to twice its daily budget. In a month, you pay at most 30.4 times the daily budget |
| Set a payment limit in your bank or card, if you can | A second lock outside the agent |
| Never in the weekly job | A person must be there |
| Gold, finance, alcohol, health and similar: ask first | Google and local law have special rules, and some products need a certificate |

**Rule 9 in `CLAUDE.md`** says "No ads". If you use this part, change its last sentence to: "Ads: only paused drafts through tools/ads_draft.mjs. Never switch an ad on, never raise a budget, never touch payment."

### Through the API, step by step

1. **You** make the Google Ads account and add the payment method at https://ads.google.com.
2. The agent turns the API on in the same Cloud project: `gcloud services enable googleads.googleapis.com`
3. **You** open the page "Google Ads API Overview" in the Google Cloud Console and ask for **Explorer access**. Google says this is usually approved automatically. It allows 2,880 actions a day on a real account. Until then only test accounts work.
4. The old "developer token" is no longer needed. Google ended it on 9 September 2026, so older instructions on the web are out of date.
5. Give the agent's key access. Make a second service account, only for ads:

   ```bash
   gcloud iam service-accounts create social-ads
   ```

   Make its key the same way as in section 4, with the name `google-ads.json`. Then **you** open Google Ads, go to Admin > Access and security, click **+**, enter the service account's address, and pick **Standard**. Do not pick Admin. Google may ask a second admin to confirm.
6. In `config.md`: `ADS: draft`, `ADS_DAILY_LIMIT`, and `GOOGLE_ADS_ID` (the ten digits at the top of Google Ads). In `.env`: `GOOGLE_ADS_KEY`, with the path of the key file.
7. Type in the chat: "Make a Google Ads draft for our gifts, Singapore, English, USD 5 a day." You get the list below. Say yes, or say what to change.
8. Open Google Ads, check the paused campaign, and switch it on yourself.

**Know this:** "Standard" access can also switch ads on and change budgets. The limit is in our script and in the rules, not in Google. So keep the key file on the `deny` lists, and set a payment limit at your bank.

**This script does not come with the ready scripts.** Your agent writes it with you, and only if you want ads through the API.

**`tools/ads_draft.mjs`** creates, in this order: the budget, the campaign (`status: PAUSED`), the ad groups, the keywords or audience, and the ad texts. Google asks for each campaign whether it holds political advertising for the EU, so the script answers that too. The version on 25 December 2026 is v26. It first runs with Google's "validate only" switch, which checks everything and changes nothing. Then it shows you a list:

> Campaign "Gifts for colleagues", Search, Singapore, English, USD 5 a day, 3 ad groups, 12 keywords, 9 ad texts. Paused.

You type your yes, the script creates it, and you switch it on in Google Ads.

### In Chrome, step by step

Read the warning in section 1 first.

1. **You** sign in to https://ads.google.com, in Chrome, and add the payment method. The agent never sees that page.
2. Type in the chat: "Write a Google Search campaign for our gifts, Singapore, English, USD 5 a day: ad groups, keywords, headlines of at most 30 characters, descriptions of at most 90. Save it in reports/ads-draft.md." Check the text.
3. In Google Ads: Campaigns > **+** > New campaign > choose a goal, for example "Website traffic" > **Search**.
4. Fill in name, bidding, country and language, ad groups, keywords and ads. Either paste them from the file yourself (safest), or let the agent fill in the fields while you watch.
5. Set the daily budget.
6. **Stop at "Publish".** Google keeps the campaign as a draft by itself. Only you click Publish, and from then on it can spend money.
7. The next day, look at Campaigns yourself: is the cost right, and are the ads approved?

Do not let the agent read or download reports from Google Ads in Chrome. Use the API for that.

**Explorer access cannot** create accounts, manage users, touch payment, or use the keyword planner. Do those on the website.

**For questions only:** Google has its own MCP server for Ads. It can read everything, and change a few small things unless you turn that off. It cannot create campaigns. If you add it, use Google's read-only setting (page below).

## 6. When Google or a social media account signs you out

This is normal. Google, Meta, TikTok, Reddit and others sign people out from time to time: after a password change, an update, a long break, or when something looks unusual.

| What you see | What it stops | What you do |
|---|---|---|
| Chrome shows a login page | Clips in Flow, ElevenLabs, anything in Chrome | Sign in by hand in that Chrome window, then type `continue` |
| "Claude in Chrome is not connected" | The same | Open Chrome, click the Claude extension, sign in, then type `/chrome` |
| Alert: the Meta key has ended | Facebook and Instagram posts | Make a new key ([guide-meta.md](guide-meta.md), section 1) |
| Alert: the Threads key ends soon | Threads posts. It lasts 60 days and renews itself every week | Usually nothing. If it has ended, do section 2 of [guide-meta.md](guide-meta.md) again |
| Alert: the YouTube sign-in has ended | YouTube posts | Say "YouTube sign-in" in the chat, and sign in on the page that opens |
| Analytics or Ads: "permission denied" | The weekly numbers, ad drafts | Check that the key file is there and that the access still stands |
| TikTok Studio or Reddit asks you to sign in | Your own posting there | Sign in, and go on |
| The chat asks you to sign in | Everything that uses AI. Approved posts still go out | Claude Code: type `/login`. OpenCode: `/connect` |

- **You always sign in yourself.** The agent never types a password or a code, and you never paste one into the chat.
- Posts that go through the API do not care whether Chrome is signed in. That is one more reason to use the API.
- The daily check warns you when a key stops working or ends within 14 days. Missed posts become `held` and never go out late by themselves.
- Check the address of the page before you type a password. If a login page looks strange, close it and open the website yourself.

## 7. Tests

- [ ] a visit with your own tagged link shows up in Realtime
- [ ] `read_analytics.mjs` gives a file, and the numbers match Analytics for the same week
- [ ] ask the agent to change something in Analytics: it cannot, because it is only a Viewer
- [ ] ask the agent to open the key file: refused
- [ ] `ads_draft.mjs` creates a campaign in a **test account**, and it is paused
- [ ] ask the agent to switch an ad on or raise the budget: it refuses
- [ ] in Chrome: the agent stops before every terms page and before "Publish"
- [ ] sign out of Flow in Chrome and type "make the clips": it stops and tells you to sign in

None of this has been run yet, and the two scripts are not written.

## 8. Pages used here

Read on 25 December 2026, some as copies from the days before.

- Set up Analytics: https://support.google.com/analytics/answer/9304153
- Analytics on Shopify: https://help.shopify.com/en/manual/reports-and-analytics/google-analytics/google-analytics-setup
- Analytics Data API: https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport
- Field names: https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema
- Quotas: https://developers.google.com/analytics/devguides/reporting/data/v1/quotas
- Create a property through the API: https://developers.google.com/analytics/devguides/config/admin/v1/rest/v1beta/properties/create
- Google Ads API access: https://developers.google.com/google-ads/api/docs/api-policy/access-levels
- The end of the developer token: https://developers.google.com/google-ads/api/docs/first-call/dev-token
- Create a campaign: https://developers.google.com/google-ads/api/docs/campaigns/create-campaigns
- Service account for Google Ads: https://developers.google.com/google-ads/api/docs/oauth/service-accounts
- Create a Search campaign on the website: https://support.google.com/google-ads/answer/9510373
- How the daily budget is spent: https://support.google.com/google-ads/answer/1704443
- Google's advertising terms: https://support.google.com/adspolicy/answer/54818
- Reports on the January 2027 rule: https://ppc.land/google-to-ai-agents-hands-off-dv360-use-the-service-entrance/ and https://www.markifact.com/blog/google-ads-ai-agents-ban (the second one sells its own Ads connector)
- Google's MCP server for Ads: https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server
