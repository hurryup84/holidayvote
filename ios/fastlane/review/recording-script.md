# App Review screen recording – shot list

Goal: one take, **3–4 minutes**, physical iPhone, latest iOS. It has to match the promise in
`../metadata/review_information/notes.txt` § 1: launch → onboarding → create vacation → add house with
link + preview → rate + favourite + veto + comment → sharing (join with code) → report content +
member → block → invite → delete my data. No voice-over needed (Screen Recording microphone **off**).
Move slowly: pause **~2 s on every new screen** so the reviewer can read it.

## Before you press record

- [ ] iPhone language **English** (Settings → General → Language & Region): the reviewer reads English.
- [ ] Fresh state: delete the app and install the build under review (TestFlight), or in the app
      Settings → Data → "Delete my data". Don't launch it yet.
- [ ] Review vacation still works: code (`invite_code.txt`) not expired, "Review trip" still has
      Demo's holiday homes **with comments** (a reviewer may have deleted some).
- [ ] One holiday-home link ready (e.g. an Airbnb or Booking.com listing) – the preview loads live
      from the provider's page.
- [ ] Wi-Fi on, **Do Not Disturb / Focus on**, no other notifications on screen, battery not red.
- [ ] Home screen with the app icon visible on the first page.

If a take goes wrong after scene 5: do "Delete my data" (scene 10) before the next take, otherwise
the block from scene 8 is still on that account. Reports from each take land in the daily report
e-mail – dismiss them on the moderation page.

## Scenes

| # | Do | Must be visible | ~s |
|---|---|---|---|
| 1 | Start Screen Recording from Control Center, close Control Center. Tap the app icon (**HolidayVote** on an English iPhone). | Home screen → app launch | 5 |
| 2 | Welcome → **Plan a vacation** → **Continue** through the three intro pages → **Create vacation later**. On "What's your name" type **Demo** → **Create vacation**. Name: "Review trip", destination: "Baltic Sea", dates next summer → **Create vacation**. | Onboarding, new vacation created | 30 |
| 3 | Tab **Houses**: pause 2 s. **+ Add house** → paste a holiday-home link → preview appears (title, description, site) → enter title + total price → **Save**. | House added with preview text | 30 |
| 4 | Open the saved house → **5 stars** → **Favourite** → write a comment → **Send**. Back. | Rating, favourite, comment | 25 |
| 5 | Open another house → **Veto** → ranking updates (vetoed house moves down). Tab **Map**: houses with pins shown. Back. | Veto, ranking, map | 30 |
| 6 | Open Vacation → **+ People in upper right corner** ("Invite"). Read the intro (pause). Tick **I accept the Terms of use** (tap the link once, show the page, go back). Tap **Invite** → note the code → **Share invitation** → share sheet → close it. Back to Settings. | Terms acceptance, inviting with a code | 35 |
| 7 | Tab **Houses**: Demo's holiday homes with comments. Open one → **…** (top right) → **Report content** → **Objectionable or abusive** → confirmation toast (pause until readable). Back. | Reporting content, toast readable | 30 |
| 8 | Tab **People**: tap **Demo** → **Report person** → **Objectionable or abusive** → toast. Tap **Demo** again → **Block** → read dialog → **Block**. You leave the vacation and are back at your own vacations. | Reporting and blocking a member | 30 |
| 9 | Still on **People** → **Invite** (shows code + "Valid until …") → **Share invitation** → share sheet → close it. | Invite screen | 15 |
| 10 | Tab **Settings** → **Delete my data** → read the dialog → **Delete for good** → app returns to "Welcome to HolidayVote". Pause 3 s. Stop the recording. | Account deletion (5.1.1(v)) | 20 |
| 11 | Tap **Ticket** on vacation overview. Enter join code : 9QTFAD → read the dialog → **Delete for good** → app returns to "Welcome to HolidayVote". Pause 3 s. Stop the recording. | Account deletion (5.1.1(v)) | 20 |




Total ≈ 4 min. If it runs long, cut scene 5 and the second report in scene 7. Don't cut anything else:
those scenes are what the notes promise.

## After recording

1. Trim only the start and end in Photos (keep the app launch). No other cuts.
2. AirDrop it to the Mac → save as `ios/fastlane/review/screen-recording.mov` (gitignored).
3. Watch it once: is every toast readable, is no personal notification or name visible?
4. `fastlane ios update_metadata` attaches it together with the notes.
