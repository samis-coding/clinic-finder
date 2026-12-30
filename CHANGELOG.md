# Changes

## 5.6.1

- Fixed: a saved website that was first found by name could not be opened again.
- Old http websites that failed in earlier runs get another try.

## 5.6

- A clinic with several services in its page title ("Primary, Dental & Women's Care") is no longer removed.
- Pediatric groups are removed even when Google Maps calls the doctor a family physician.
- Saved results are judged again by the current rules when the app starts. A website is opened again only when its page is needed for that.
- When no phone number matches, the Medi-Cal list is checked by street and name together.

Results stay in the *Clinic Finder 5.5 data* folder, so nothing has to be loaded again.

## 5.5.2

After a run over four cities (120 Google pages, 410 websites):

- Old websites that are still on http, which Chrome refuses to open, are now read directly.
- Doctor networks (IPAs), specialists listed as internists, fax inboxes and property companies are left out.
- One clinic shows its 3 best emails instead of filling the list.
- The by-name step ends after 25 clinics in a row bring nothing, and the log says what each lookup found.

## 5.5.1

After the first live run:

- A medical practice that never says "primary care" goes to Check first instead of Removed.
- Clinics in your leads file are never removed by the filter.
- Schools, job boards and sites with nothing to show they are a clinic no longer reach Check first.

## 5.5.0

- A page that freezes is retried, and no longer cancels the rest of its search. Pages that still fail are named.
- Facebook and Instagram are opened after the Google searches, one at a time.
- Searches include the ZIP code, and clinics are measured by distance (15 miles to start with).
- New lists: Ready, Check first, Already yours, Removed, and websites that did not open, each with a reason.
- Emails from Google's AI answer need confirming on the clinic's own site.
- A leads file can be loaded to recognise clinics you already have.
- City, address and distance are saved for each clinic.
- Perinatal practices, pain centers and more health plans are filtered out.
- A sound plays when Google asks for a human check.
- A "never show.txt" file lists clinics or emails you never want to see.
- The search box suggests primary care, family medicine and internal medicine only.

## 5.4.0

- Recovered from the Windows build as the starting point.
