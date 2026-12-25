# YouTube: the detail behind Step 9

Last updated: 25 December 2026 (version 8.6)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

## 1. The short answer

- **YouTube can be automatic, through Google's official API.** The person approves in the chat, and the script uploads and publishes.
- Since 2 November 2026 Google no longer locks videos from an unchecked app to private. No audit is needed for up to 100 uploads a day.
- One old YouTube Help page still describes the lock, and we have not tested it ourselves. So the first real upload is a test (section 6). If a video stays private, the person opens YouTube Studio, clicks the video and sets it to Public. That is the only extra step.
- **Chrome is not used for YouTube.** YouTube's terms forbid automated access without its written permission, and the API does the job.

## 2. What to post

| | Short | Long video |
|---|---|---|
| Shape | Vertical or square | Wide, 16:9 |
| Length | Up to 3 minutes. We use 20 to 40 seconds | Up to 15 minutes, longer after phone verification. We use 1 to 3 minutes |
| Suggested start | 2 a week, the same file as the Reel and TikTok | 1 every week or two |
| Links in the description | Cannot be clicked, so say and show the website's name | Can be clicked if the channel has YouTube's "advanced features" |
| Music | A Short over 1 minute with a copyright claim is blocked everywhere | A claim can still limit the video |
| Templates | A, B, C or D | E or F |

Templates and costs are in [guide-video-and-sound.md](guide-video-and-sound.md), section 7.

**Do not mass-produce.** YouTube calls videos "inauthentic" when they look made from a template with little value, such as slideshows with text. That can cost the channel its income from ads. Give each video its own question and its own answer, and make fewer.

## 3. Connect the channel (once, by the channel's owner)

Claude explains each screen in the chat. The owner clicks, signs in and accepts Google's terms.

1. In YouTube, verify the channel's phone number. Custom thumbnails and videos over 15 minutes need it. Turn on advanced features if you want links that can be clicked.
2. At https://console.cloud.google.com make a project, for example `mybrand-xx-youtube`, with the Google account that owns the channel.
3. Turn on "YouTube Data API v3". For the weekly numbers, turn on "YouTube Analytics API" too.
4. Set up the sign-in screen and choose who can use the app:

| Choice | When | What happens |
|---|---|---|
| **Personal** (pick) | One person's own Google account runs the channel | No check by Google, no warning page, and the sign-in does not end after 7 days. This choice cannot be changed later |
| External, "In production" | Personal is not offered, or it refuses the channel (for example a Brand Account) | A warning page says that Google has not verified the app. The owner reads it and goes on |
| External, "Testing" | Never for daily work | The sign-in ends after 7 days, and uploads stop |

5. Create an OAuth client of the type "Desktop app". Paste its ID and secret into `.env` as `YT_CLIENT_ID` and `YT_CLIENT_SECRET`.
6. In the chat, say "YouTube is ready". Claude starts `tools/youtube_login.mjs`. A Google page opens, and the owner signs in, picks the channel and says yes. The script saves `YT_REFRESH_TOKEN` in `.env` and never shows it.
7. Claude reads the channel's id, which starts with `UC`, and compares it with `YOUTUBE_CHANNEL` in `config.md`.

Permissions to ask for: `youtube` (upload and publish) and, for the numbers, `yt-analytics.readonly`. If reading the numbers is refused, add `youtube.readonly`. Nothing else.

The sign-in ends if the owner removes the app's access, or if it is not used for six months. Then do step 6 again.

## 4. What the calendar needs

In `calendar.tsv`: platform `youtube`, format `short` or `long`. The caption file is the description. These go in the `.meta.json` file:

```json
{
  "title": "Under 100 characters, no angle brackets",
  "tags": ["three", "to", "eight"],
  "thumbnail_file": "thumb.jpg",
  "made_for_kids": false,
  "is_ai_generated": true
}
```

| Item | Limit | Our choice |
|---|---|---|
| Title | 100 characters, no `<` or `>` | Under 60, with the customer's question |
| Description | 5,000 characters, no `<` or `>` | Two sentences first, then the link, then credits for music |
| Tags | 500 characters together | 3 to 8 |
| Thumbnail | JPEG or PNG, 50 MB | 1280 x 720 for long videos, with a real photo and 3 to 5 words |
| Made for kids | Must be true if the video is aimed at children | The approver decides. A general audience is "false" |
| AI mark | `containsSyntheticMedia` | True for every video with an AI scene |

`tools/check_calendar.mjs` checks all of these before anyone approves. The approval covers the title, description, tags, thumbnail and "made for kids" too, and the review page says "YouTube, public".

## 5. How `tools/publish.mjs` posts to YouTube

The same rules as for the other platforms, plus these:

1. **Up to 3 hours before the time:** check the approval, write "started" in the log, and upload with `videos.insert` as `private`, with a resumable upload. Send the title, description, tags, `selfDeclaredMadeForKids` and `containsSyntheticMedia`. Write the video's id in the log at once and mark the row `uploaded`.
2. **Wait** until `processingDetails.processingStatus` is `succeeded`. Then send the thumbnail with `thumbnails.set`. For a Short this works only after processing.
3. **At the time:** look for `STOP.txt`, check the approval and the product again, then make the video public with `videos.update`, `part=status`. Send all status fields again, because the fields you leave out can go back to their standard value.
4. **Read back** with `videos.list`: it must say `public`. Save the address in `live_url` and mark the row `live`.
5. If it still says private, mark the row `held` and send an alert: "Open YouTube Studio and set this video to Public."
6. If an upload was cut off, look at the channel's newest uploads before anything else. Never upload the same video twice.

**Why not YouTube's own schedule (`publishAt`)?** It works, but `stop posting` could not stop it. With our way, a stopped video simply stays private.

If you leave out the privacy setting, Google makes the video public at once. So always send `private` first.

| Error | Meaning | Action |
|---|---|---|
| `invalid_grant` | The sign-in has ended | Stop YouTube, alert the owner, do section 3 step 6 |
| `quotaExceeded` | The day's limit is used up | Try again tomorrow, alert a person |
| `uploadLimitExceeded` | The channel has uploaded too much today | Stop for 24 hours |
| `youtubeSignupRequired` | The Google account has no channel | The owner checks which account was used |
| A copyright claim | Usually the music | A person looks in YouTube Studio. Do not upload it again |

## 6. First test

1. Upload one Short as `unlisted`. Open its link in a private window: it must play.
2. Make it public from the script. Look again in the private window.
3. If it shows, turn on `YOUTUBE: yes` for the calendar.
4. If it stays private, keep the automatic upload and let the person set it to Public in YouTube Studio, about 20 seconds for each video. Then look at Google's page again (section 7): the rules changed twice in 2026.

## 7. Pages used here

Read on 25 December 2026, some as copies saved a few days earlier.

- The change of 2 November 2026: https://developers.google.com/youtube/v3/revision_history
- Upload call: https://developers.google.com/youtube/v3/docs/videos/insert
- Fields and limits: https://developers.google.com/youtube/v3/docs/videos
- Limits for each day: https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits
- Thumbnails: https://developers.google.com/youtube/v3/docs/thumbnails/set
- Rules for developers: https://developers.google.com/youtube/terms/developer-policies
- Who may use the app: https://support.google.com/cloud/answer/15549945
- YouTube's terms: https://www.youtube.com/static?template=terms
- Shorts: https://support.google.com/youtube/answer/15424877
- Links: https://support.google.com/youtube/answer/13748639
- AI disclosure: https://support.google.com/youtube/answer/14328491
- Made for kids: https://support.google.com/youtube/answer/9684541
- Inauthentic content: https://support.google.com/youtubecreatorstudio/answer/1311392
