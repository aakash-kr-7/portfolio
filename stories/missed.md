---
no: 14
title: I deleted my own account and nothing happened
where: Floor 2, GitHub
floor: ship
back: github
next: aws-bill
about: Right before I shipped, I deleted my test account on the live server. Every test I had passed, and the account was still there.
alt: The GitHub floor, with changes on a belt waiting to get past the gate.
---
Everything was ready. I was about to put the pilot up on my website, and I was doing the last round of testing on the live server.

So I took the account I’d been testing with and hit delete, to actually purge it. And it did not happen. The account was just sitting there. That was kind of crazy, because I had more than 3,000 tests and all of them were passing.

[[tests]]

## Why my tests didn’t catch it {tests}

Deleting an account isn’t one step. Your account gets marked first, and then a job goes through the database and clears what’s yours.

The job was written, and it worked. There was just nothing on the server set to start it.

My tests couldn’t have told me that, because they start the job themselves. They were doing the one thing that was missing.

## The fix {ship}

The job now runs every hour. It also reports in every time it runs, and I get an alert if a report is missing. That’s the opposite of a normal alert. If something crashes I get an error, but if something never starts I get nothing, and nothing looks the same as everything being fine.

I looked for the same thing in other places too. The schedules had an on and off setting, and a later update to AWS could’ve quietly put them back to off. That’s fixed as well.

## How I test now {ship}

I still have all the automated tests. But before a release I also use the app like a person would, on real phones, on the live server, all the way to the end.

I’ve run it on a few different Androids, new ones and old ones. The oldest is a Redmi that’s about six years old, and it runs really well on it.

And before I touch the real database, I run every change on a copy, stop it halfway on purpose, and run it again.
