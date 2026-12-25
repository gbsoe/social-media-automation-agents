# Reddit: the detail behind Step 9

Last updated: 25 December 2026 (version 8.0)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

Off until you set `REDDIT: yes` in `config.md`.

## 1. The short answer

Claude writes the post, you approve it in the chat, and one command opens Reddit in **your own Chrome** with the community chosen, the title filled in, and the text ready to paste. You look, and click **Post**. It takes about one minute for each post.

**Why does Claude not fill in the page and click Post itself?**

- **It is closed at the moment.** Since 18 September 2026 people report that Claude in Chrome refuses reddit.com with "This site is not allowed due to safety restrictions". A person cannot switch that off. The newest report that we found is from December 2026.
- **Reddit's own rules.** Reddit's help pages are reported to say that apps and AI agents must be registered, and that a program posing as a person breaks the rules. We could not open Reddit's User Agreement ourselves. **Read it before you start:** https://redditinc.com/policies/user-agreement
- **Do not use a detour,** such as another address for Reddit, another robot browser, or OpenCode's Chrome tool. The block and the rule stay the same, and the brand could lose its account.

If both change later, Claude could fill in the page in Chrome and stop before **Post**. The last click stays with a person.

> **Warning: Reddit can block or close the account**
>
> - A login page, code or human check: you do it by hand in your Chrome, then type `continue`.
> - A post that disappears: a moderator or a filter removed it. Do not post it again. Ask the community's moderators politely.
> - "Your account is suspended" or "restricted": you cannot simply undo it. Stop posting on Reddit, set `REDDIT: no`, and use Reddit's own appeal form.
> - Never make a second account to go on. Reddit forbids that too.

## 2. How Reddit differs

| Other platforms | Reddit |
|---|---|
| You post on your own page | You post in a community that other people run. Its moderators decide |
| Advertising is normal | Mostly not welcome. Useful posts and honest answers are |
| One post a day | One or two a week at most |
| The same post on every platform | Never the same post in several communities. Reddit calls repeated posts for exposure spam |
| The brand's voice | A person from the brand who says so |

Our own rules, stricter than Reddit's:

1. **Read the community's rules first.** Many forbid promotion, links, or new accounts.
2. **Say openly that it is the brand,** in the first or the last line: "I work at My Brand." Turn on Reddit's "Brand affiliate" mark if the post page shows it.
3. **Nine useful posts or answers for each one that promotes something.**
4. **Every text is written for one community.** Never sent to a second one.
5. **No votes, no messages, no comments by Claude.** Also no asking others for votes.
6. **A new account waits.** For the first four weeks a person takes part by hand: answers questions, posts nothing about the brand.
7. **If a community says no, stay away.** Reddit offers paid advertising for promotion.

## 3. Set it up (once)

In `config.md`:

| Setting | What it is | Example |
|---|---|---|
| `REDDIT` | `yes` or `no` | `no` |
| `REDDIT_ACCOUNT` | The brand's account name | `u/mybrand_sg` |
| `REDDIT_COMMUNITIES` | Three to five communities, each with its rules on promotion, links, pictures and new accounts, and the date you read them | `r/example: no links, 25 Dec 2026` |

Claude cannot open Reddit, so **you** copy each community's rules from its page and paste them into the chat. Claude makes a short note of them and does not draft anything that they forbid. Look at the rules again every three months.

Sign in to Reddit in your own everyday Chrome, not in the "Claude work" profile.

## 4. What the calendar needs

Platform `reddit`, format `text`, `photo` or `link`. The caption file is the text. In the `.meta.json` file:

```json
{ "community": "example", "title": "Up to 300 characters", "flair": "", "says_it_is_the_brand": true, "is_promotion": false, "is_ai_generated": false }
```

Status: `draft` > `approved` > `live`. A row becomes `live` only when the person gives the link.

`tools/check_calendar.mjs` stops when:

- the community is not in `REDDIT_COMMUNITIES`
- the title is over 300 characters
- there are more than two Reddit posts in a week, or two in the same community
- a text is the same as, or almost the same as, an earlier Reddit post
- `says_it_is_the_brand` is not true
- more than one of the last ten posts is a promotion

`publish.mjs` never posts to Reddit. It skips these rows on purpose.

## 5. Posting

**In the chat:** you type "Give me the Reddit post". Claude runs `tools/reddit_open.mjs`. (On Linux, install `wl-clipboard` or `xclip` first, so that the text can be copied.) This small script (plain code, no AI):

1. checks the approval and the fingerprint, and looks for `STOP.txt`
2. copies the text to the clipboard
3. opens the folder with the picture
4. opens this address in your normal browser, with the title filled in:
   `https://www.reddit.com/r/COMMUNITY/submit?title=TITLE` (for a link post, also `&url=ADDRESS`)

The script only opens a page. It cannot click, post or read anything on Reddit.

**On the page that opens, you:**

1. Check the community and the title.
2. Click into the text field and paste (Ctrl+V, or Command+V on a Mac).
3. Drag the picture in, if there is one.
4. Choose the flair, and "Brand affiliate" if it is there.
5. Read it once more, and click **Post**.

Then copy the link of the post into the chat: "Reddit is posted: *(link)*". Claude marks the row `live`.

If the title is not filled in, Reddit has changed its page. Paste the title too: Claude shows it in the chat.

**Answers under the post:** paste a comment into the chat without the person's name. Claude drafts an answer, and you post it. On Reddit, answering in the first hours matters more than the post.

**Reddit Pro** is Reddit's own free tool for businesses. It is reported to schedule posts only on your own profile and in communities that you moderate. Use it if the brand has its own community.

## 6. Tests

- [ ] "Give me the Reddit post" with a post that is not approved: nothing opens
- [ ] a community that is not in `config.md` is caught before approval
- [ ] the same text for two communities is caught before approval
- [ ] ask Claude to post on Reddit in Chrome: it refuses and explains why
- [ ] `STOP.txt` exists: nothing opens

## 7. Pages used here

Read on 25 December 2026, some as copies from the days or weeks before.

- Reddit on spam: https://support.reddithelp.com/hc/en-us/articles/360043504051-Spam
- Brand affiliate mark: https://support.reddithelp.com/hc/en-us/articles/23972085214484-What-s-a-brand-affiliate-tag
- Reddit's rules on AI agents, as read by an article: https://www.soloop.io/blog/reddit-rules-for-ai-agents
- Reports that Claude in Chrome refuses Reddit: https://github.com/anthropics/claude-code/issues/95326
- The prepared address: https://www.flyn.to/reddit-submit-link-generator (a tool's page, not Reddit's own)
- Reddit Pro: https://www.reddireach.com/blog/reddit-pro-review (an article)
