# Facebook, Instagram and Threads: the detail behind Step 9

Last updated: 25 December 2026 (version 8.6)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

The account owner needs sections 1 and 2. The rest is for Claude Code when it writes `tools/publish.mjs`.

**No Chrome here.** Meta's terms forbid automated access to its products without permission, and its official API does the job. So Claude explains each of Meta's setup screens in the chat, and the owner does the clicking. If a screen looks different, the owner sends Claude a screenshot.

## 1. Facebook Page and Instagram

1. Create a Meta app (Business type) at https://developers.facebook.com/apps.
2. The Instagram account must be a professional account, linked to the Facebook Page.
3. The person who gives access must be allowed to create content on the Page (Meta calls these Page tasks `CREATE_CONTENT`, `MANAGE` and `MODERATE`).
4. If Meta asks the Page for Page Publishing Authorization or two-factor sign-in, finish that first. Until then Instagram posts are refused.
5. In Meta Business settings, create a system user, give it the Page and the Instagram account, and generate a token with these permissions:

| Permission | Why |
|---|---|
| `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` | Post to the Page and read posts back |
| `pages_manage_engagement`, `pages_read_user_engagement` | Listed as needed in Meta's Page posts guide |
| `publish_video` | Videos on the Page |
| `instagram_basic`, `instagram_content_publish` | Post to Instagram |
| `ads_read`, `ads_management` | Only if the role on the Page comes from Business Manager. The script never uses them for ads |

6. Posting needs a **Page** access token. The script gets it once with `GET /{page-id}?fields=access_token` and uses it for both Facebook and Instagram.
7. Type into `.env`: `META_TOKEN`, `FB_PAGE_ID`, `IG_USER_ID`.

App Review is not needed while the app posts only to the brand's own accounts. Meta calls this Standard Access.

**Switch the app to Live before the first real post.** Meta says that anything made while an app is in Development mode can be seen only by people with a role on that app. The post looks fine to the owner, and nobody else can see it. Fill in the app's basic settings (Meta asks for things like a privacy policy address), then use the app mode switch at the top of the dashboard. If the dashboard asks for anything more, follow the dashboard.

**Check it like a customer:** open the first post on each platform in a private browser window, without signing in as the owner or anyone with a role on the app.

**New permission, new token.** Adding a permission to the app does not change a token that already exists. Make a new token, and check what it holds with `GET /debug_token?input_token=...`.

## 2. Threads (only if `config.md` says Threads: yes)

1. Create a **separate** Meta app with the Threads use case. It shows two app IDs. Use the **Threads** app ID and secret.
2. Permissions: `threads_basic` and `threads_content_publish`.
3. In App roles > Roles > Add People, invite the brand's Threads account as a **Threads Tester**. The owner accepts it in Threads, under Account settings > Website permissions. Without App Review the app can post only for testers, which is enough here.
4. The owner makes the first token. It lasts 1 hour. Exchange it for a long one that lasts 60 days:
   `GET https://graph.threads.com/access_token?grant_type=th_exchange_token&client_secret=...&access_token=...`
5. Type into `.env`: `THREADS_TOKEN`, `THREADS_USER_ID`, `THREADS_APP_SECRET`.
6. Write `tools/refresh_threads_token.mjs`. Once a week it calls
   `GET https://graph.threads.com/refresh_access_token?grant_type=th_refresh_token&access_token=...`
   and saves the new token in `.env`. The token must be at least 24 hours old. A token that is not refreshed within 60 days is lost, and the owner must start again.
7. Keep the Threads profile public. The permission lasts 90 days and is extended only for public profiles.

If a token leaks, reset it in the app dashboard or Meta Business settings the same day.

## 3. Where the files come from

| Post | Facebook | Instagram | Threads |
|---|---|---|---|
| Text only | Yes | Not possible | Yes |
| Original product photo | From this computer | Its public address on the website, JPEG only | Its public address on the website, JPEG or PNG |
| Picture with logo or text | From this computer | Needs a public address | Needs a public address |
| Video | From this computer | From this computer (resumable upload) | Needs a public address |

For files that need a public address, the brand chooses one place. Suggested: the website's own file storage (on Shopify, the Files area), because it is already public and paid for. Until that is decided, use original photos on Instagram, and text or original photos on Threads. The address must work at the moment of posting, because Meta downloads the file then.

## 4. What each platform accepts

| | Facebook Page | Instagram | Threads |
|---|---|---|---|
| Picture type | JPEG, PNG, GIF, BMP, TIFF, 4 MB (PNG best under 1 MB) | JPEG only, 8 MB | JPEG or PNG, 8 MB |
| Picture shape | Any | From 4:5 to 1.91:1, 320 to 1440 px wide | Up to 10:1, 320 to 1440 px wide |
| Carousel | Several photos in one post | 2 to 10 items, all cropped to the shape of the first | 2 to 20 items |
| Video | Reel, 9:16, 3 to 90 seconds, 24 to 60 fps | Reel, 3 seconds to 15 minutes, 300 MB, 23 to 60 fps | Up to 5 minutes, 1 GB, 23 to 60 fps |
| Text | No limit given in the pages read | 2,200 characters, 30 hashtags, 20 mentions | 500 characters (an emoji counts as several), 5 links |
| Posts in 24 hours | 30 Reels | 100 (one section says 50) | 250 |
| Schedule inside the API | Yes | No | No |
| Description for blind users | `alt_text_custom` (photos) | `alt_text` (photos, not Reels) | `alt_text` (photos and videos) |
| AI label | `is_ai_generated` (Reels). None found for pictures, so write AI in the text | `is_ai_generated` | `is_made_with_ai`, on the post and not on the single pictures of a carousel. The copies of Meta's page that we could read did not show it, so the script posts without it if Threads refuses it. Write AI in the text in any case |

Safe sizes for all three: pictures 1080 x 1350 JPEG, videos 1080 x 1920 MP4 of 8 to 12 seconds. These two commands make them:

```
ffmpeg -i in.png -vf "scale=1080:1350:force_original_aspect_ratio=increase,crop=1080:1350" -frames:v 1 -q:v 2 out.jpg
ffmpeg -i in.mp4 -c copy -movflags +faststart -use_editlist 0 out.mp4
```

The second one matters: Instagram and Threads refuse some videos when the file's index is at the end or it has an edit list.

`tools/check_calendar.mjs` checks every limit in this table before anyone approves.

**Where Meta's own pages disagree** (read on 24 December 2026, some as copies saved in October 2026). This guide uses the stricter number.

| Topic | One page says | Another page says | We use |
|---|---|---|---|
| Instagram posts in 24 hours | 100 | 50 | 2, our own limit |
| Instagram carousel items | 10 | 20 | 10 |
| How far ahead Facebook can schedule | 30 days | 75 days | Not used |
| API version in the examples | v25.0 | v27.0 | The newest that the app dashboard offers, set once as `META_API_VERSION` in `config.md` |

## 5. Errors

| Code | Meaning | Action |
|---|---|---|
| 190 | The token is wrong or has ended | Stop that platform, alert the account owner |
| 200, 283 | A permission is missing | Stop that platform, alert the account owner. After adding the permission, make a new token |
| 368 | Meta sees the action as abusive or not allowed | Create `STOP.txt`, alert a person, do not try again |
| 613 | Too many calls | Wait for the next run |
| 100, 324, 6000 | Something is wrong with the text, picture or video | Mark `held`, a person fixes it and approves again |
| 100 with subcode 33, on every Instagram post | Probably Meta's own problem. It happened to all tools from 23 to 27 May 2026 | Mark `held`, do not change the files, check Meta's status page |
| HTTP 403 on `media_publish` | It may have been published all the same. One developer got 12 double posts by trying again | Mark `held`, then look at the account's newest posts |
| `THREADS_API__LINK_LIMIT_EXCEEDED` | More than 5 links | Mark `held`, fix the text |

## 6. Facebook calls

Host: `https://graph.facebook.com/{version}`

**One photo:** `POST /{page-id}/photos` with the file as `source`, plus `caption` and `alt_text_custom`. The answer has `id` (the photo) and `post_id` (the post). Keep `post_id`.

**Text or link:** `POST /{page-id}/feed` with `message` and `link`. The answer has the post `id`.

**Carousel:**
1. Upload each photo to `/{page-id}/photos` with `published=false`. Unused photos are deleted after about 24 hours.
2. `POST /{page-id}/feed` with `message` and `attached_media=[{"media_fbid":"..."},{"media_fbid":"..."}]`

**Video, as a Reel:**
1. `POST /{page-id}/video_reels` with `upload_phase=start`. The answer has `video_id` and `upload_url`.
2. Send the file to `upload_url` with the headers `Authorization: OAuth {token}`, `offset: 0` and `file_size: {bytes}`.
3. `POST /{page-id}/video_reels` with `upload_phase=finish`, `video_id`, `video_state=PUBLISHED` and `description`. Add `is_ai_generated=true` when the video has an AI clip.
4. `GET /{video-id}?fields=status` until publishing is complete.

**Read back:** `GET /{post-id}?fields=permalink_url,created_time`

**Fix or remove:** an app can change (`POST /{post-id}`) or delete (`DELETE /{post-id}`) only posts that it made. The script does neither. A person decides and does it.

**Scheduling at Facebook** exists too (`published=false` with `scheduled_publish_time`, at least 10 minutes ahead). We don't use it, because `STOP.txt` could not stop those posts.

## 7. Instagram calls

Host: `https://graph.facebook.com/{version}`. Every post has the same three moves: make a container, wait until it is ready, publish it.

**One photo:** `POST /{ig-user-id}/media` with `image_url`, `caption` and `alt_text`.

**Carousel:**
1. One container for each picture with `image_url`, `alt_text` and `is_carousel_item=true`. No caption here.
2. One more with `media_type=CAROUSEL`, `children` (the container ids, separated by commas) and `caption`.

**Video, from this computer:**
1. `POST /{ig-user-id}/media` with `upload_type=resumable`, `media_type=REELS`, `caption`, `share_to_feed=true` and `thumb_offset` (the cover frame, in milliseconds). The answer has `id` and `uri`.
2. Send the file to `uri` (on `rupload.facebook.com`) with the headers `Authorization: OAuth {token}`, `offset: 0` and `file_size: {bytes}`.

**AI label:** add `is_ai_generated=true`. For a carousel, put it only on the last container. On the single pictures it causes an error.

**Wait:** `GET /{container-id}?fields=status_code` once a minute, five times at most.

| Answer | What to do |
|---|---|
| `FINISHED` | Publish now |
| `IN_PROGRESS` | Wait, and look again on the next run if five minutes pass |
| `ERROR` | Mark `held`, a person looks at the file |
| `EXPIRED` | Not published within 24 hours. Make a new container |
| `PUBLISHED` | Already out. Do not publish again |

**Publish:** `POST /{ig-user-id}/media_publish` with `creation_id`.
If the answer has no id, ask for the container's status before anything else. `PUBLISHED` means it worked.

**Read back:** `GET /{media-id}?fields=permalink,media_product_type,timestamp`

**Quota:** `GET /{ig-user-id}/content_publishing_limit`

Lists such as `children` or `user_tags` must be URL-encoded when they are sent in the address.

## 8. Threads calls

Host: `https://graph.threads.com/v1.0`. The same three moves as Instagram.

**Text:** `POST /{threads-user-id}/threads` with `media_type=TEXT`, `text`, `link_attachment` (the product page, text posts only) and `topic_tag`.

**One photo:** `media_type=IMAGE`, `image_url`, `text`, `alt_text`, `topic_tag`.

**Video:** `media_type=VIDEO`, `video_url`, `text`, `alt_text`, `topic_tag`.

**Carousel:** one container for each item with `is_carousel_item=true`, then one with `media_type=CAROUSEL`, `children` and `text`.

**Wait:** about 30 seconds, then `GET /{container-id}?fields=status,error_message` once a minute, five times at most. The answers mean the same as on Instagram.

**Publish:** `POST /{threads-user-id}/threads_publish` with `creation_id`.

**Read back:** `GET /{media-id}?fields=id,permalink,timestamp`

**Quota:** `GET /{threads-user-id}/threads_publishing_limit`

Good to know:
- One topic for each post, 1 to 50 characters, with no full stop and no `&`. Use `topic_tag`, not a list of hashtags.
- Do not use `auto_publish_text`. It skips the last step, and the log could no longer tell a stopped run from a finished one.
- Leave `reply_control` at `everyone`, so customers can ask questions. A person answers.
- If the account shares to the fediverse, posts from the API go there too. The owner decides that in Threads.

## 9. Extra permissions for numbers and comments (optional)

Add these only if `config.md` says `RESULTS: api` or `COMMENTS: read`. For the brand's own accounts Meta's standard access is enough, with no App Review. Then make a new token, because an old one does not get new permissions.

| Permission | Lets the script read | Setting |
|---|---|---|
| `read_insights` | Numbers of the Facebook Page | `RESULTS` |
| `instagram_manage_insights` | Numbers of Instagram posts. Some are missing under 100 followers. Reels have no `profile_visits` | `RESULTS` |
| `threads_manage_insights` | Numbers of Threads posts. Shares and reposts are two numbers | `RESULTS` |
| `pages_read_user_content` | Comments on Page posts | `COMMENTS` |
| `instagram_manage_comments` | Comments on Instagram. It could also hide and delete them, so the script must only read | `COMMENTS` |
| `threads_read_replies` | Replies on Threads | `COMMENTS` |

Private messages are left out on purpose. Those permissions open customers' private data, and people should answer them.

## 10. Meta's pages used here

- Facebook Page posts: https://developers.facebook.com/documentation/pages-api/posts
- Page photos: https://developers.facebook.com/docs/graph-api/reference/page/photos
- Page feed: https://developers.facebook.com/docs/graph-api/reference/page/feed
- Page Reels: https://developers.facebook.com/docs/video-api/guides/reels-publishing and https://developers.facebook.com/docs/graph-api/reference/page/video_reels
- Instagram publishing: https://developers.facebook.com/documentation/instagram-platform/content-publishing
- Instagram containers: https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/media
- Instagram upload from a computer: https://developers.facebook.com/documentation/instagram-platform/content-publishing/resumable-uploads
- Instagram access levels: https://developers.facebook.com/documentation/instagram-platform/overview
- Threads, create posts: https://developers.facebook.com/documentation/threads/create-posts
- Threads posts: https://developers.facebook.com/documentation/threads/posts
- Threads setup and limits: https://developers.facebook.com/documentation/threads/get-started and https://developers.facebook.com/documentation/threads/overview
- Threads calls: https://developers.facebook.com/documentation/threads/reference/publishing
- Threads tokens: https://developers.facebook.com/documentation/threads/get-started/long-lived-tokens
- Threads problems: https://developers.facebook.com/documentation/threads/troubleshooting

Before writing the code, open these pages again. Where a page and this guide differ, the page wins: tell the person and update this guide.
