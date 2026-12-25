# Scenarios: what you type, what Claude does, what comes out

Last updated: 25 December 2026 (version 8.6)

Part of the [social media automation guide](social-media-automation-guide.md).

Made by George B Sumantri ([@gbsoe](https://github.com/gbsoe))

These are examples. Claude's own words will differ. The commands in `this style` must be typed exactly. Everything else is normal conversation. In OpenCode the commands start with a slash: `/show-week`, `/approve 4821`, `/stop-posting` and `/start-posting` ([guide-opencode.md](guide-opencode.md), section 5).

| Getting started | Every week | When something goes wrong | Growing |
|---|---|---|---|
| [1. First day](#1-first-day-of-setup) | [20. Plan a month](#20-plan-a-whole-month) | [4. Sold out after approval](#4-a-product-sells-out-after-approval) | [15. Second country](#15-a-second-country) |
| | [2. A normal week](#2-a-normal-week), [3. Change one post](#3-change-one-post) | [7. Wrong post is live](#7-a-wrong-post-is-already-live) | [16. Special advertising rules](#16-a-brand-with-special-advertising-rules) |
| | [5. Sudden promotion](#5-a-sudden-promotion) | [8. A website blocks Chrome](#8-a-website-blocks-chrome) | |
| | [6. Public holiday](#6-a-public-holiday) | [9. Key has ended](#9-a-key-has-ended) | |
| | [12. A YouTube video](#12-a-youtube-video-from-an-idea) | [10. Computer was off](#10-the-computer-was-off-for-two-days) | |
| | [13. What worked](#13-what-worked-this-week), [21. Monthly report](#21-the-monthly-report) | [11. Angry comment](#11-an-angry-comment) | |
| | [14. TikTok sitting](#14-the-tiktok-sitting) | [17. Stop everything](#17-stop-everything) | |
| | [18. Reddit post](#18-a-reddit-post) | [19. Daily check](#19-the-daily-check) | |

## 1. First day of setup

**You:** Read social-media-automation-guide.md and start with step 1.
**Claude:** What is the brand called, as customers see it?
**You:** My Brand, in Singapore. The website is www.example.com.
**Claude:** The website gives a product list, so I can read it. Next question: who approves the posts, and who is the backup?
*(A few more questions, one at a time.)*
**Claude:** `config.md` is written. Two answers are missing: the logo file and the discount code. We can go on without the code.
**Claude:** I would like to install HyperFrames for the videos, in this folder only. Is that all right?
**You:** Yes.

**What comes out:** the folder, the rules, the brand's look on one page, and three sample posts to look at. Nothing is connected yet and nothing can be posted.
**Time:** plan half a day for you, over two or three days. Connecting Meta is the longest part.

## 2. A normal week

**Thursday 09:20, alert:** Next week is prepared. Two clips to make first. Type: make the clips
**You:** make the clips
**Claude:** I made 2 clips in Flow and used 30 credits. Both are in the videos. Type `show next week`.
**You:** `show next week`
**Chat:** 7 days, 21 posts. The page with all pictures and videos is open. To approve, type: approve 4821
**You:** `approve 4821`
**Chat:** 21 posts approved. The first goes out on Monday at 12:00.
**You:** Give me the TikTok videos.
**Claude:** Three videos are in the folder that I just opened. Here are the texts and times.

**What comes out:** a full week, in about 20 to 30 minutes. From Monday the posts go out by themselves.

## 3. Change one post

**You:** Post 3 sounds too stiff. Make it shorter and use the second photo.
**Claude:** Done. Post 3 has two sentences now and the second photo. Type `show next week` to see it.
**You:** `show next week`
**Chat:** 1 post is new or changed: number 3. The other 20 are already approved. To approve, type: approve 7306
**You:** `approve 7306`

**Good to know:** a post that changes after its approval never goes out until you approve it again. This also works on the same day, up to a few minutes before the time.

## 4. A product sells out after approval

**Wednesday 12:00, alert:** The Instagram and Facebook posts were not sent. The product is sold out on the website.
**You:** Use something similar that is in stock.
**Claude:** I replaced it with a product of the same kind, for today at 17:00. Type `show next week` to check it.
**You:** `show next week`, then `approve 1188`

**What comes out:** no post for a product that nobody can buy. If you do nothing, the day simply has no post.

## 5. A sudden promotion

**You:** From tomorrow to Sunday we give 15% off everything with the code SUN15. Make one post for tomorrow and one for Sunday.
**Claude:** Is the offer on the website already? I can only write what the website or `config.md` says.
**You:** It goes live tonight at 20:00.
**Claude:** I added it to the offers in `config.md`, with its end on Sunday. Both posts are ready. They replace tomorrow's and Sunday's posts, so that there is still one a day. Type `show next week`.

**Good to know:** the post names the percentage and the end date, not a product's price. The publisher checks the end date before it posts.

## 6. A public holiday

**Claude, in the weekly report:** Next Thursday is a religious holiday. I drafted a greeting with no product in it. Rule 8 needs your yes. The date depends on the moon and is still marked tentative.
**You:** The greeting is fine, but no selling post that day.
**Claude:** Then only the greeting goes out on Thursday. I will check the date again on Wednesday, before the post.

**Good to know:** if the date moves, the post has a new date, so you approve it again.

## 7. A wrong post is already live

**You:** `stop posting`
**Chat:** Stopped. Nothing goes out until you type `start posting`.
**You:** Today's Instagram post says free delivery. That is wrong.
**Claude:** It came from an old line in `brand.md`. The same words are in Friday's Facebook post, and I took them out. I cannot delete live posts. Please open this link and delete the post, or edit its text: *(link)*
**You:** Deleted.
**Claude:** I marked it as removed. Friday's post needs a new approval.
**You:** `show next week`, `approve 6402`, then `start posting` and `start 5150`

**Good to know:** stop first, talk after. If a customer was promised something, a person decides how to make it right.

## 8. A website blocks Chrome

**Claude:** I stopped in Flow: it shows "We detected unusual activity" and a human check. Please open the "Claude work" Chrome window, do the check by hand, and type: continue
**You:** continue
**Claude:** It works again. I will make the second clip now.

*If it stops again:*
**Claude:** Flow stopped me a second time, so I will not try again today. I can make the clip through the Gemini API for about USD 0.35, or use only the real photos. Which one?
**You:** Only the photos.

*If the site says that the account is restricted:*
**Claude:** Google shows a notice that this account is limited. I have stopped using Flow in Chrome. Please read the notice and use Google's own appeal form if you think it is a mistake. I changed `AI_VIDEO_VIA` to `api`.

## 9. A key has ended

**Alert:** Instagram and Facebook are stopped. Meta says that the key is no longer valid (error 190).
**You:** What do I do?
**Claude:** You need to make a new key on Meta's website. It takes about ten minutes. Step 1: open Business settings and click System users. Tell me when you are there.
*(One screen at a time.)*
**You:** I pasted it into the file.
**Claude:** The key works, and the account names match. Two posts were missed. They are marked `held`. Do you want them tomorrow, or not at all?

**Good to know:** never paste a key into the chat. Claude opens the `.env` file for you.

## 10. The computer was off for two days

**Alert, when it is back on:** 4 posts are held: Tuesday and Wednesday, Instagram and Facebook. Nothing was sent late.
**You:** Are any of them live?
**Claude:** No. I asked Meta for the newest posts of both accounts, and none of the four is there. Tuesday's can move to Saturday. Wednesday's was about a one-day offer, so I would drop it.
**You:** Yes, do that.
**Claude:** Done. Type `show next week` to approve Saturday.

**Good to know:** the TikTok videos went out, because TikTok's own schedule does not need your computer. While the computer is off it cannot send an alert, so also look when Monday's short message does not come.

## 11. An angry comment

**You:** Someone wrote under today's post: "Arrived two days late, never again."
**Claude:** Here is a draft in the brand's voice: "We are sorry that your order came late. That is not what we promise. Please send us your order number in a private message, and we will look into it today." I left out any refund, because only you can offer one.
**You:** Good. *(You post it yourself.)*
**Claude:** One thing to check: Friday's post is about fast delivery. Do you want to change it?

**Good to know:** Claude never answers customers by itself. For threats, health problems, legal words or a journalist, it writes no draft and says who should look at it.

## 12. A YouTube video from an idea

**You:** Make a YouTube video: how to choose a gift for someone you don't know well.
**Claude:** I suggest a 2 minute how-to video with four steps, and a 30 second Short from the same material. I need photos of four products; all four are on the website. The AI scenes at the start take 72 Flow credits, so two days of free credits, or about USD 1.70 through the API. Shall I write the script?
**You:** Yes, use the free credits.
**Claude:** The script is ready: 260 words, one screen for each step. *(Script.)* Is anything wrong or missing?
**You:** Step 3 is too long. The rest is good.
**Claude, two days later:** Both videos are done. Type `show next week`: you will see the videos, titles, descriptions, thumbnails and dates.
**You:** `show next week`, then `approve 3954`

**What comes out:** the long video on Saturday at 18:00 and the Short on Sunday, both public on YouTube, with the AI mark on. The Short also goes to Reels, and into the next TikTok sitting.

## 13. What worked this week?

**You:** What worked best this month?
**Claude:** Tips reached more people than single products: about 1,900 against 1,200 on average, on Instagram. That is from 5 tips and 11 product posts, so it is a hint and not proof. For next week I suggest one more tip and one product less. Everything else stays the same.
**You:** OK, try it.

**Good to know:** Claude changes one thing at a time and looks again after four weeks.

## 14. The TikTok sitting

**You:** Give me the TikTok videos.
**Claude:** I opened the folder with 3 videos. For each one: click Upload and choose the file, paste the text, turn on "Your brand" and, for number 2, the AI label, turn on Schedule, set the time, and click Schedule. First video: `1-tuesday.mp4`, Tuesday 12:00. *(Text to copy.)*
**You:** TikTok is scheduled.
**Claude:** Thank you. All three are marked as scheduled.

**Time:** about 10 minutes a week.

## 15. A second country

**You:** We want to start in Thailand too.
**Claude:** The first country has run for five weeks without a wrong or double post, so we can start. Thailand gets its own folder, `social-mybrand-th`, with its own accounts, keys, holidays and approver. Who speaks Thai and checks every post?
**You:** Our manager there.
**Claude:** Good. I copied the tools and templates. I did not copy any keys, products or approvals. Please open Claude Code in the new folder and type: Read social-media-automation-guide.md and do "Add another country or brand".

**What comes out:** two folders that cannot mix up their posts. The new one goes through its own two-week test.

## 16. A brand with special advertising rules

**You:** This brand sells gold bars.
**Claude:** Gold, finance, alcohol and health products have special rules, by law and on each platform. Before I write anything, a person who knows them must fill in two lists in `config.md`: what every post must say, and what no post may say. Examples to ask about: promises of profit, words like "safe investment", licence numbers, age limits.
**You:** Our compliance officer sent the list. It is in the file.
**Claude:** I built it into the check. A post with "guaranteed" or without the licence line cannot be approved. Please let your compliance officer approve the first two weeks with you.

**Good to know:** the check finds words, not meaning. A person still reads every post.

## 17. Stop everything

**You:** `stop posting`
**Chat:** Stopped. Nothing goes out until you type `start posting`.

- This works at once, also when the Claude plan's limit is used up.
- If the chat does not open: make an empty file called `STOP.txt` in the folder. It does the same.
- TikTok videos that are already scheduled must be deleted in TikTok Studio. YouTube videos that are uploaded but not public yet stay private.

**To go on:** type `start posting`, read what would go out next, and type `start` with the number. Posts whose time has passed are not sent late.

## 18. A Reddit post

**You:** Write a Reddit post for r/example about choosing a gift for a colleague.
**Claude:** That community allows brands if they say who they are, and forbids links. So I wrote a short list of four tips, with "I work at My Brand" in the last line, and no link. Type `show next week` to see it.
**You:** `show next week`, then `approve 2275`
**You, on Wednesday:** Give me the Reddit post.
**Claude:** Reddit is open in your Chrome with the title filled in. The text is copied: click into the text field, paste it, read it once more, and click Post.
**You:** Reddit is posted: *(link)*
**Claude:** Thank you, it is marked as live. If someone answers, paste it here and I will draft a reply.

*If Reddit removes the post:*
**You:** It disappeared after five minutes.
**Claude:** Then a filter or a moderator removed it. Please do not post it again. Here is a short, polite message to the moderators that you can send. *(Draft.)*

**Good to know:** you click Post because Reddit's rules are strict about robots, and because Claude in Chrome is reported to refuse Reddit.

## 19. The daily check

**You:** How is social media today?
**Claude:** Two of three posts are live.

- **Instagram:** live at 12:00 *(link)*
- **Facebook:** live at 12:00 *(link)*
- **TikTok:** I cannot check this one. Please look in the app.
- **Jobs:** the publisher ran 4 minutes ago, the daily check just now. The weekly drafts ran on Thursday.
- **Needs you:** the YouTube key ends in 9 days.

**You:** *(opens the Instagram post on the phone)* Good.

*If the report was made through Chrome:*
**You:** Give me last week's visits from Google Analytics.
**Claude:** I have four of six platforms. The page stopped loading after the fourth line, so Threads and Reddit are missing. They are not zero. Shall I try once more?

**Good to know:** do this once a day, by hand, in Claude Code or OpenCode. If the chat itself does not answer, the computer or the agent has a problem, and that is exactly what this check is for.

## 20. Plan a whole month

**20 February, alert:** No agreed plan for March yet. Type: Plan next month
**You:** Plan next month. We need to sell the blue cups. We want more videos, and something for our birthday on the 18th. No glass products.
**Claude:** Here is March: 31 days, four themes. Two dates matter: the school holiday from the 13th, and your spring sale from the 24th. The blue cups come back in every week, and there are two videos a week instead of one. Tips did well in February, so there is one each week. *(A table with one line for each day.)*
**You:** Week 2 should be about tea. And no video on Fridays.
**Claude:** Changed. The video of Friday the 12th is now on Thursday. The birthday post needs a photo of the shop. Can you give me one?
**You:** Yes, tomorrow. The plan is fine.
**Claude:** Written down as agreed today. The first posts from it come on Thursday, for the week of 1 March.

**What comes out:** one table for the month, in about 10 to 20 minutes. You only said what you need and want. Nothing is published from it. Each week you still see the finished posts and approve them with the number.

**Good to know:** you can change the plan at any time, for example "Swap the 9th and the 10th". Posts that are already drafted or approved stay as they are, unless you ask Claude to change them too.

## 21. The monthly report

**8 April, alert:** The report for March is ready. Type: Show the monthly report
**You:** Show the monthly report.
**Claude:** March went better than February: 12% more people reached on Instagram, with 58 of 60 planned posts live. *(Tables for each platform.)*

- **You wanted to sell the blue cups:** 41 visits and 6 orders came from those posts.
- **You wanted more followers:** this report doesn't count them. Please look in the apps and tell me the numbers.
- **Missing:** the TikTok numbers. Please read them out from the app. They are not zero.

**Claude:** Three suggestions for next month: one more tip each week, no carousel on Sundays, and a test with posts at 19:00 on Fridays. The last two rest on only a few posts, so they are hints.
**You:** Take the first and the third.
**Claude:** Noted. They go into the plan for May, which we make around the 20th.

**What comes out:** one page for the month, and a next plan that uses what you learned.
