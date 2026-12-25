# Settings

Copy this file to `config.md`. The scripts read the lines that start with a name in capital letters and a colon.
Write MISSING when an answer is not known yet. A list has nothing behind the colon, and one line with "- " for each item.

## The brand and the country

BRAND: My Brand
BRAND_CODE: mybrand
COUNTRY: Singapore
COUNTRY_CODE: sg
SHOP_URL: https://www.example.com
SHOP_TYPE: shopify
TIMEZONE: Asia/Singapore
LANGUAGES: English
LANGUAGE_CHECKERS: MISSING
POST_TIME: 12:00
FIRST_WEEK: 2027-03-01

Only for SHOP_TYPE: other. A file in this folder or an https address, as JSON or with tabs, with the columns id, name, page, available, photo.

PRODUCT_LIST: MISSING

## Accounts

Copy these from the live accounts. If a key belongs to another account, nothing is posted.
Two Pages can have the same name, so FACEBOOK_PAGE_ID is needed too: open the Page, then About, then Page transparency.
YOUTUBE_CHANNEL is the channel's id. It starts with UC: YouTube, Settings, Advanced settings.

FACEBOOK_PAGE: My Brand Singapore
FACEBOOK_PAGE_ID: 100000000001001
INSTAGRAM_ACCOUNT: mybrand_sg
TIKTOK_ACCOUNT: mybrand_sg
THREADS: no
THREADS_ACCOUNT: MISSING
YOUTUBE: no
YOUTUBE_CHANNEL: MISSING
REDDIT: no
REDDIT_ACCOUNT: MISSING
REDDIT_COMMUNITIES:
META_API_VERSION: v25.0

A community looks like this, with its rules behind the name:  `- r/example: no links, read on 25 Dec 2026`

## People

APPROVER: MISSING
BACKUP_APPROVER: MISSING

When the person has typed that they accept the disclaimer: the date and their name.

DISCLAIMER_ACCEPTED: MISSING

## Offers and rules

An offer looks like this:  `- SUN15 | 2027-03-05 | 2027-03-07 | 15% off everything`
A post may name an amount or a percentage only if it stands in the words of such an offer.

OFFERS:

FORBIDDEN_WORDS: guaranteed, risk free, miracle

A text that must be in every post, such as a licence line. Leave it empty if there is none.

REQUIRED_TEXT:
ADVERTISING_RULES: MISSING

## Video and sound

AI_VIDEO_VIA: none
VOICE_VIA: none
MUSIC_VIA: free
SFX_VIA: clip
AI_MONTHLY_LIMIT_USD: 10
ELEVENLABS_VOICE_ID: MISSING
GEMINI_VOICE: Kore

## The agent and the computer

WEEKLY_MODEL with Claude Code: haiku, or sonnet if the drafts are too weak. With OpenCode: the name that `opencode models` shows, such as deepseek/deepseek-flash, or a model on this computer, such as ollama/muse-glimmer-1.5.

AGENT: claude-code
WEEKLY_MODEL: haiku
COMPUTER: Linux
CHROME_SITES:
- https://www.example.com
COMMENTS: manual
RESULTS: manual
ANALYTICS: no
GA_PROPERTY_ID: MISSING
PICTURE_HOST: MISSING

ALERTS is webhook or email. BACKUP_FOLDER is a full path outside this folder.

ALERTS: webhook
BACKUP_FOLDER: MISSING

## Holidays and sales dates

DATES:
