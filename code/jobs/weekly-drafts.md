Prepare the drafts for next Monday to Sunday. No person is here, so do not ask anything. Follow every rule in CLAUDE.md.

Work in this order:

1. Read config.md, brand.md, calendar.tsv, the plan of the month and the newest report in reports/, if there is one.
   The plan is reports/PLAN-<year>-<month>.md, such as reports/PLAN-2027-03.md. When the week goes into a new month, read both plans.
   If the plan has a line that starts with AGREED, follow it: what the person asked for, and the platforms, format, subject, product and occasion of each day. If a planned product is not available, take a similar one that is, and say so in reports/NEXT-WEEK.md.
   If there is no plan, or no AGREED line, go on with the sample in step 7 of the guide, and say so in reports/NEXT-WEEK.md.
   Never change a plan here, and never write AGREED.
2. Run: node tools/fetch_products.mjs
   Choose products from content/products.json that are available. To save more photos of a product, run it again with the product ids.
3. Follow social-media-automation-guide.md, steps 6 to 8. Write the caption files, the .meta.json files and the pictures or videos in content/<date>/, and add one row for each post to calendar.tsv with the status draft. Look at examples/ for the right form.
4. Run: node tools/check_calendar.mjs
   Correct every mistake it names, and run it again until it says that the calendar is fine. If you cannot correct one, take the row out and write why in reports/NEXT-WEEK.md.
5. Write reports/NEXT-WEEK.md: one line for each post, what the approver must look at, and every step that was refused or did not work.
6. Look for the newest reports/MONTH-<year>-<month>.md. If it says that the suggestions are not written yet, write reports/SUGGESTIONS-<year>-<month>.md as CLAUDE.md says under "Reports", and run: node tools/report.mjs --quiet --month <year>-<month>

AI scenes: if AI_VIDEO_VIA in config.md is flow, write each scene idea in content/<date>/clip.md, and add a line to reports/NEXT-WEEK.md that starts with CLIPS TO MAKE. Do not use Chrome. If it is api or seedance, make the scene with tools/ai_clip.mjs. If it is none, use real photos only.

Product videos: write the HyperFrames page in content/<date>/ and render it with npx hyperframes render. If that command is refused, leave the page there, leave the video's row out of calendar.tsv, and add a line to reports/NEXT-WEEK.md that starts with VIDEOS TO RENDER.

Never write approved. Never publish. If something is missing, write it in reports/NEXT-WEEK.md and go on with the rest.
