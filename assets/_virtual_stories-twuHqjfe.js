var e={"v-tools":`<section data-scene="v">
<p>You can text V “gym, dsa n lab record dun” and it ticks off three tasks. That message never even goes to an AI. My own code reads it.</p>
<p>Getting there took three things: giving the AI real tools, calling it a lot less, and not believing what it says.</p>
</section>
<section data-scene="receipt">
<h3>Real tools</h3>
<p>The first V could only talk. That’s fine for a chatbot, but this is a planner, so when I say “move gym to 6” I want gym to be at 6.</p>
<p>So now V works through tools. There’s one that changes tasks, one that remembers something and one that forgets it. V fills in what it wants, my API checks every field, and then the normal planner code makes the change. It’s the same code that runs when you do it by hand, so V can’t do anything you couldn’t.</p>
<p>One call can carry up to 20 changes. “Gym at 6, move dentist to Friday and add milk” is three things, and I didn’t want three trips to the AI for it. If one of them fails, the others still go through. If it wants to change more than five, it asks you first. And you can undo it.</p>
</section>
<section data-scene="rules">
<h3>Calling the AI less</h3>
<p>“Done with gym” isn’t a hard sentence, and I was sending it to a big model anyway. That costs tokens, and you sit there waiting.</p>
<p>So I wrote a part that goes first. It knows the ways people spell tomorrow (tmrw, 2moro, tomorow), it reads your open tasks, and it works out what you mean. If it’s sure, it uses the same tools as V does. If it isn’t sure, it doesn’t guess. It passes your message to the AI exactly as you wrote it.</p>
<div class="demo" data-rules><div class="row"><div class="switch" role="group" aria-label="The AI"><button type="button" aria-pressed="true">AI on</button><button type="button" aria-pressed="false">AI off</button></div></div><div class="chips"></div><p class="verdict" role="status"></p></div>
<p>About a quarter of my test messages get handled there, without a single token. For reminders it’s more than half. And if the AI is down, this part keeps working.</p>
<p>When a message does need the AI, I try not to waste the trip. V gets your day and at most 20 of the things it remembers about you, picked by how well they match what you said. It gets four rounds at most, and then it has to answer.</p>
<div class="demo" data-memory><ul class="facts"></ul><div class="chips"></div></div>
<p>One thing I learned about Gemini: if you force it to use a tool, it refuses when that tool’s rules have number or length limits in them. So I took the limits out of what Gemini sees. My API was checking all of that anyway.</p>
</section>
<section data-scene="evals">
<h3>Not believing it</h3>
<p>A model is really good at saying “done”. In my early tests V would tell me it had set a reminder, and there’d be no reminder.</p>
<p>It had the tools, but I’d left it up to the model whether to use them (<code>tool_choice</code> was on <code>auto</code>). So a lot of the time it just wrote back something friendly.</p>
<p>Now if you’re clearly asking for a change, V has to call a tool. And my server writes down every change that really happens. Before you see V’s reply, my code compares the two. If V says it did something and there’s no record of it, that sentence gets thrown out and V has to try again.</p>
<p>It changed how I test it too. I don’t read the replies. Each test starts a new account, sends a message through the real API, and then opens the planner to see what got saved. I’ve got 368 of those messages now, and a lot of them are spelled the way people really text.</p>
</section>
<section data-scene="v">
<h3>What it still can’t do</h3>
<p>It only does English. Sometimes it asks you something a person would’ve just known. And it needs my server, so with no signal there’s no V.</p>
</section>`,planner:`<section data-scene="v">
<p>You can ask a big AI model to plan your day and it’ll give you something that looks great. Then you check it and it put two things at 4, or it gave you eleven hours of work before dinner.</p>
<p>So in Asweare the AI doesn’t plan. It works out that you said “I’m 45 minutes late”, and from there it’s my own code.</p>
</section>
<section data-scene="v">
<h3>What it does</h3>
<p>It’s plain arithmetic over one day. It knows what already has a time, how long things usually take you, when you wake up and when you want quiet. Then it finds a place for everything that doesn’t have a time yet.</p>
<ul><li>It leaves 10 minutes between two things, and 15 around an appointment.</li><li>After an hour and a half of work it puts in a break.</li><li>It keeps lunch free at 1.</li><li>It never moves something that has a fixed time to make room for something that doesn’t.</li></ul>
<p>Because it’s arithmetic, it can’t double-book you, and I can always see why it did what it did.</p>
</section>
<section data-scene="v">
<h3>When the day goes wrong</h3>
<p>You can say you’re late, and everything after now moves. You can ask what to do right now if you’ve got 20 minutes. You can move what you didn’t finish yesterday, or make today lighter.</p>
<p>If a lot of things would change, it shows you the list first and waits for your yes.</p>
</section>
<section data-scene="receipt">
<h3>Undo</h3>
<p>Everything can be undone. But if you moved something again after V did, putting the old day back would break your newer one. So it checks first, and if something changed in the meantime it tells you.</p>
<p>And since none of this needs an AI, you can still plan your day when the AI is down.</p>
</section>`,quiet:`<section data-scene="v">
<p>Most planners sit there till you open them. I wanted V to check in like a friend would.</p>
<p>But if an app texts you too much, you mute it, and then it can’t help you with anything. So most of the work went into when V says nothing.</p>
</section>
<section data-scene="first">
<h3>One thing at a time</h3>
<p>There are a few moments in a day when V could speak: the morning note, 11, 1, 3:30, 6, a look at what’s left at 8, and a short goodnight at 9:15.</p>
<p>At each one my code makes a list of everything V could say and picks the most useful line. It only sends that one, and the rest get dropped. If a moment is missed by more than 20 minutes it’s skipped, because nobody wants a late “good morning”.</p>
<div class="demo" data-first><div class="switch times" role="group" aria-label="Time of day"></div><div class="note-card" aria-live="polite"></div><div class="row"><div class="switch" data-mood role="group" aria-label="What you’ve been doing"><button type="button" aria-pressed="true">Normal day</button><button type="button" aria-pressed="false">App’s already open</button><button type="button" aria-pressed="false">Away 3 days</button></div></div></div>
</section>
<section data-scene="v">
<h3>The rules for shutting up</h3>
<ul><li>Never two messages within 45 minutes.</li><li>If you’ve just had the app open, nothing. You’ve already seen your day.</li><li>“Do this one now” comes twice a day at most.</li><li>If you’ve been away a full day, V invites you back once. A few days later it tries once more, softer. After that it leaves you alone.</li><li>It doesn’t count your streaks or the days you missed.</li></ul>
<p>I don’t let the AI decide any of this. The timing is plain code, so I can see exactly why V texted you or why it didn’t.</p>
</section>
<section data-scene="first">
<h3>It learns your morning</h3>
<p>The first note starts at 8. If you usually look later than that, it moves towards you a little at a time, up to 8:30. You can turn that off, and then it deletes the times it learned.</p>
</section>
<section data-scene="memory">
<h3>What it remembers</h3>
<p>Tell V you’re vegetarian or that the gym takes you an hour, and it keeps that. Some facts expire by themselves, and anything sensitive needs your yes first. You can see all of it and make it forget.</p>
<p>When you ask something, my code scores every memory against your message and sends the model 20 at most. The answers are better too, because the model isn’t reading your whole life to tell you about lunch.</p>
<div class="demo" data-memory><ul class="facts"></ul><div class="chips"></div></div>
</section>
<section data-scene="push">
<h3>Reminders are separate</h3>
<p>If you asked for 5:30 it has to come at 5:30. So reminders have their own system that only does that, and it works with the app closed and with no AI.</p>
</section>
<section data-scene="v">
<h3>What it gets wrong</h3>
<p>The hours are my guess at a normal day. If you work nights, you get a “good morning” that isn’t one. V can learn a small shift in your morning, but not a whole different life.</p>
<p>Sometimes it also has something useful and doesn’t say it. I’m okay with that. You can always open the app and ask.</p>
</section>`,feed:`<section data-scene="feed">
<p>The feed in Asweare only has people you know in it, so newest first sounds like enough.</p>
<p>But if one friend posts six times on a badminton day, you don’t see anybody else.</p>
</section>
<section data-scene="feed">
<h3>The rule</h3>
<p>I didn’t want to fix that with likes. If the feed runs on likes, the person with the most followers wins, and that’s exactly what I don’t want on here.</p>
<p>So it’s still newest first, with a limit. For every spot on the page my code picks the best post it can, in this order:</p>
<ul><li>Somebody who has fewer than three posts on this page, and hasn’t just had two in a row.</li><li>Somebody who has fewer than three, even if it makes three in a row.</li><li>Somebody who already has three, as long as it doesn’t make three in a row.</li><li>Whoever’s left.</li></ul>
<p>Inside each of those, the newest one wins. So if you only have one friend posting, you still see all of their posts. The limit only does something when somebody else is waiting.</p>
<p>That’s the whole algorithm. I’m not going to overinflate it.</p>
</section>
<section data-scene="live">
<h3>What happens to the ones that wait</h3>
<p>If I skip a post on page one, it has to come back later or you’d never see it. I could remember every skipped post. But a person’s posts are already in order, so I only need to remember where I stopped for each person who got held back.</p>
</section>
<section data-scene="db">
<h3>Making it fast</h3>
<p>It worked fine until I tested it with 100 people reading at the same time. Both processors on the database were full.</p>
<p>The database was going through way too many posts to fill one page. But a page only has 20 posts. So I never need more than 20 people, and I never need more than the 20 newest from any one of them.</p>
<p>So now it takes the 25 people who posted most recently and at most 20 posts from each. That’s 500 posts at the very most, and it’s still 500 if everybody posts for five years. The fix is just a small bit of counting.</p>
</section>
<section data-scene="feed">
<h3>Some other things I had to think about</h3>
<p>If somebody blocks you while you’re scrolling, your next page was made for what you were allowed to see a minute ago. So the server refuses it and your feed starts again.</p>
<p>You can see who reacted to a post, by name, but there’s no number. And everyone sees different names, because you only get to see the ones you’re allowed to. So the database checks each face for each person looking, and that’s a lot more work than showing a number.</p>
<p>It also ends. You get to the bottom and it says you’re caught up.</p>
</section>
<section data-scene="discover">
<h3>What I want to do next</h3>
<p>Discover, where you meet new people, is just rules right now, and rules only know what I thought of. I want to put machine learning in there next.</p>
</section>`,"add-to-plan":`<section data-scene="live">
<p>Every time I talk to someone about Asweare, they ask me what a planner has to do with a social app. This is the answer.</p>
<p>Your friend posts that they’re going to a pottery class. You tap once and it’s in your day. That’s the whole feature, and it’s the only place in the app where the two sides touch.</p>
</section>
<section data-scene="db">
<h3>Nothing leaves the planner</h3>
<p>I had one rule from the start. What’s in your planner is private. Nobody sees it, and the social side of the app can’t read it.</p>
<p>But if you add your friend’s plan to your day, it’d be nice if they knew. So I made one exception, and I wrote it down in the same file as the app’s safety rules.</p>
</section>
<section data-scene="live">
<h3>What your friend gets</h3>
<p>They get one line saying you added it. They don’t get what you called it, what day it’s on or how long you’ve given it. You might’ve renamed it to “that thing Riya won’t stop talking about”, and that stays with you.</p>
<p>I didn’t want to just be careful about it, so the message has no space for those things. It’s one row in the database with ten columns, and none of them is a title or a date for your task. If somebody adds one later, a test fails.</p>
<p>If your friend makes the post private, or one of you blocks the other, the line goes too.</p>
</section>
<section data-scene="feed">
<h3>When you’ve done it</h3>
<p>If you finish it, you can say “Did it too” on their post. You see it before it goes, you don’t have to do it, and Undo takes it back.</p>
<p>My own admin console won’t count these. Who adds what from whose post isn’t mine to look at.</p>
</section>`,"took-out":`<section data-scene="live">
<p>I aggressively cut out a lot of stuff from this app. Most of it was finished and working when I cut it.</p>
</section>
<section data-scene="phone">
<h3>Levels</h3>
<p>Asweare used to have levels. You finished a task and got 50 points. At 400 you went up a level, then at 3,000, 9,000 and 18,000. There were titles you could earn, and one of them was “The Finisher”.</p>
<p>It was just against the app’s psychology. A level validates your effort, or your ability to show up, and Asweare is not about that. It’s about just being human, however you are.</p>
<p>So I didn’t hide it behind a setting, I dropped the tables. Your finished tasks stayed, only the points are gone.</p>
<div class="demo undo" data-undo><div class="mock"><p class="me"><b>Today</b><span class="lv">Level 3, The Finisher</span><span class="xp"><i></i>3,450 of 9,000 XP</span></p><p class="task">Lab record<em class="xp">+50 XP</em></p><ol><li data-rank="3" style="--c:#a6cfe6"><u>K</u><b>Kabir</b><i>37 followers</i></li><li data-rank="1" style="--c:#f4b3b6"><u>R</u><b>Riya</b><i>1,284 followers</i></li><li data-rank="2" style="--c:#f3c04a"><u>I</u><b>Ira</b><i>612 followers</i></li></ol></div><div class="row"><button type="button" data-put="levels" aria-pressed="false">Put the levels back</button><button type="button" data-put="counts" aria-pressed="false">Show follower counts</button></div><p class="verdict" role="status">This is how it shipped.</p><p class="fine">The people and their numbers are made up. The points and the title are the ones I deleted.</p></div>
</section>
<section data-scene="live">
<h3>Communities and trends</h3>
<p>I’d built groups you could join, with their own pages, and a list of what’s going on. They didn’t fit the first version.</p>
<p>I actually don’t really know how to do these properly yet, in a way that’s meaningful to the rest of the app. So they’re out until I do.</p>
<p>What’s left is Circles, which are just lists of your own people, so you can choose who sees what. And Discover, which shows you people and posts you’ve got something in common with and tells you what. It can’t use your planner, your messages, or anything you told V.</p>
<div class="demo" data-discover><div class="row"><span>I’m into</span><div class="chips"></div></div><ol class="posts found"></ol></div>
</section>
<section data-scene="v">
<h3>A four-hour day</h3>
<p>The planner used to assume that everybody has four hours a day for their tasks. Nobody’s day works like that. Now it goes by the hours you give it, and if you don’t give it any, it doesn’t pretend to know.</p>
</section>
<section data-scene="feed">
<h3>The counts</h3>
<p>You can see who reacted to a post, by name. There’s no number. Nobody can see how many followers you have either. We’re not counting your followers on here.</p>
</section>
<section data-scene="wide">
<h3>What it cost me</h3>
<p>Points and streaks do work. They get people to come back, and I don’t have them. If somebody stops opening Asweare, nothing in the app is going to guilt them into it.</p>
</section>`,screens:`<section data-scene="phone">
<p>The first few screens of an app are easy. You put the code wherever, and it works. Then you have 40 of them, you change one thing in Discover, and something in the feed breaks.</p>
</section>
<section data-scene="phone">
<h3>Every feature is built the same way</h3>
<p>Each one has three parts: what you see, the rules, and where the data comes from. The feed is built like that, Settings is built like that, and so are messages.</p>
<p>It sounds like extra work, and it is at the start. But when something’s wrong I already know which file to open.</p>
<p>I also don’t trust myself to stick to it when I’m in a hurry. So there’s a test that fails if a screen goes straight for the data and skips the rules. A few old shortcuts are still in there on a list, and the test only lets that list get shorter.</p>
</section>
<section data-scene="feed">
<h3>One place that knows</h3>
<p>This one bit me. Saved posts, Discover, the feed and the post page each had their own idea of what you’d saved. So you’d save something on one screen, open the next one, and it didn’t know.</p>
<p>Now there’s one place in the app that knows it, and every screen asks that. I use Riverpod for this. You save a post in Discover and it’s already saved in the feed.</p>
</section>
<section data-scene="phone">
<h3>Opening fast</h3>
<p>A page opens with what the app already has, and then it fills in the new stuff. You don’t sit there looking at a spinner. If you’re reading something and new data comes in, it doesn’t move away from under you.</p>
</section>
<section data-scene="glass">
<h3>One look</h3>
<p>I designed all of it too. Colours, text sizes, spacing and buttons live in one package that every screen uses, so if I change a button, it changes everywhere. There’s only one orange, and it’s for the dot, the plus button and any switch that’s on.</p>
<p>It works in light and dark, with large text, with a screen reader, and with motion turned off. I went through that page by page, and that took a while.</p>
</section>`,glass:`<section data-scene="phone">
<p>Apple’s liquid glass was the inspiration. I wanted the same reflections and the same colours stretching at the edges in my Flutter app, so I found a library that does it, liquid_glass_easy, and started building it in. It began with one tab bar. Then I wanted it everywhere, and getting it to work on Android was such a task to do.</p>
<p>And after all that work, it just looked cheap.</p>
</section>
<section data-scene="glass">
<h3>I’d put it on everything</h3>
<p>If one thing on the screen is glass, you look at it. If everything’s glass, you don’t know where to look.</p>
<p>It was also expensive. A phone running at 60 frames a second gets about 16 milliseconds to draw each one, and I was spending that on bending light through buttons that weren’t even moving.</p>
<p>It’s very easy to make this look cheap and quite difficult to make it look premium.</p>
</section>
<section data-scene="phone">
<h3>Now it’s flat until you touch it</h3>
<p>A switch that’s on is just a flat mark. It only turns into glass when you put your finger on it. It stretches when you drag it and goes flat again when you let go.</p>
<div class="demo springs" data-springs><div><p>Before: glass all the time</p><div class="switch fake" role="group" aria-label="The first version"><button type="button" aria-pressed="true">Planner</button><button type="button" aria-pressed="false">People</button><button type="button" aria-pressed="false">Letters</button></div></div><div><p>Now: flat until you touch it</p><div class="switch real-one" role="group" aria-label="The version that shipped"><button type="button" aria-pressed="true">Planner</button><button type="button" aria-pressed="false">People</button><button type="button" aria-pressed="false">Letters</button></div></div><p class="nudge">Drag both of them.</p></div>
</section>
<section data-scene="island">
<h3>How the stretch works</h3>
<p>This is the part I like most. Everything you drag has two edges, and each edge is on its own spring. The front one takes 0.27 seconds for a swing and the back one takes 0.43.</p>
<p>So the front runs ahead, the back is late, and in between it’s long. I didn’t animate the stretch at all. It just comes out of the two springs moving at different speeds.</p>
<p>It’s the same on this page. I moved the springs over from the app with the same numbers.</p>
</section>
<section data-scene="glass">
<h3>What isn’t mine</h3>
<p>The shader that bends the light comes from liquid_glass_easy, which is open source, so I didn’t write that part. The springs, the controls and what happens on slower phones are mine.</p>
<p>I also had to draw every control more than once. There’s the real glass, a painted version for phones that can’t keep up, and a plain one if you’ve turned motion off. They all have to be the same size and feel the same under your finger.</p>
<p>I’ve run it on a few different Androids, and the oldest is a Redmi that’s about six years old. It’s smooth on all of them.</p>
</section>`,settings:`<section data-scene="phone">
<p>A switch looks like the easiest thing you can build. It’s on or it’s off.</p>
<p>You can make one in ten minutes that hides something in the app. The problem is that the server doesn’t know about it, so it keeps doing the thing you turned off. You just can’t see it.</p>
<p>I wanted people to have actual control, so I had to do it the long way. There are 23 things you can change right now.</p>
</section>
<section data-scene="phone">
<h3>One switch, followed all the way</h3>
<p>Take the one that suggests you to new people. You turn it off, and now you shouldn’t show up anywhere as a suggestion.</p>
<p>So the check isn’t in the app at all. It’s in the database, in the place where suggestions get picked. And it looks at both people. If you’ve turned it off, or the other person has, neither of you sees the other.</p>
<p>That’s how most of the private ones work. My server looks at your choice at the moment it’s about to send something or show something. It means one switch can get checked in a lot of different places, and if I miss one of them it doesn’t do what it says.</p>
</section>
<section data-scene="v">
<h3>Off also means forget it</h3>
<p>V learns what time you usually open the app, so its first message comes at a good time. There’s a switch for that.</p>
<p>If I only stopped using those times when you turn it off, I’d still have them. So turning it off deletes them.</p>
<p>And you can turn V’s AI off completely. The planner keeps working without it, and a reminder you set still rings.</p>
</section>
<section data-scene="phone">
<h3>When people flip it fast</h3>
<p>If you flipped a switch quickly, on, off, on, the server would say wait a moment. A quarter of a second, that’s all.</p>
<p>The app didn’t know what to do with that. It couldn’t tell if your choice had been saved, so it showed a message saying so, the message never went away, and it never asked the server again.</p>
<p>Now the flips wait their turn and only your last one gets sent. If the app isn’t sure something was saved, it keeps checking until it knows, even if you’ve already left Settings.</p>
<p>Every save also says which version of your settings it’s changing. If you’ve got two phones and both change something, the older one gets told to look again.</p>
<p>23 is a lot, so I had to put a search in there.</p>
</section>`,offline:`<section data-scene="phone">
<p>A lot of this started with a mistake of mine.</p>
<p>Early on I put a rule on my server: one request a second for each person. It was a guardrail for quick testing. There was no need for anything bigger at that point, and I’d underestimated how many requests the app could actually handle.</p>
<p>Then the app grew. When you open it, it wants your feed, your day, your messages and the photos on all of them, and my own server kept saying no.</p>
</section>
<section data-scene="phone">
<h3>The waiting line</h3>
<p>The app sent each request as soon as the last one came back, so most of them landed in the same second and got refused. Then they all tried again together, got refused together, and gave up. If you switched tabs quickly, Discover just didn’t load.</p>
<p>So I made one line in the app that everything has to go through. What you tapped goes first, then what’s on your screen, and background stuff waits.</p>
<p>Then I fixed the actual rule. Now you can do about ten quick reads in a row, and it fills back up at about five a second. Floods still get stopped. That’s called a token bucket.</p>
<p>I kept the line, because it turned out to be good. When your signal is bad, what you tapped really should go before everything else.</p>
</section>
<section data-scene="phone">
<h3>No signal at all</h3>
<p>The app keeps a saved copy of what you last saw: your day, your people, your messages, the photos. It opens from that straight away and updates when it can.</p>
<p>If you do something with no signal, it isn’t done yet, and the app doesn’t pretend it is. It tells you you’re offline, shows that it’s waiting, and sends it when you’re back. That goes for posts, messages, reactions and changes to your day.</p>
<p>Each one has its own ID. So even if your phone has to send it a few times, my server only does it once.</p>
<p>The saved copy is encrypted on your phone, it’s for one account, and it’s gone after 30 days. If you sign out it gets wiped. If you block somebody, they’re removed from it too, because otherwise you’d open the app in the metro and still see them.</p>
</section>
<section data-scene="door">
<h3>Staying signed in</h3>
<p>To stay signed in, your phone has a pass that works once. You use it and you get a new one. If the signal drops while the new one is on its way, your phone has used the old one and never got the new one.</p>
<p>The lazy fix is to try the old one again. But that’s also what it looks like when somebody stole it, so the server has to refuse. So the app never does that. It asks you to sign in again and keeps all your drafts.</p>
<p>It’s annoying when it happens, but I couldn’t find a safe way around it.</p>
</section>`,"one-message":`<section data-scene="api">
<p>You text Riya “Chai at 6?” and it shows up on her phone. Here’s what happened in between.</p>
</section>
<section data-scene="m-phone">
<h3>It gets an ID before it leaves</h3>
<p>The first thing your phone does is save the message to itself, with an ID it just made up. Only then does it try to send.</p>
<p>So if you’re in the metro with no signal, nothing’s lost. The message is on your phone, waiting.</p>
</section>
<section data-scene="m-door">
<h3>Are you still signed in?</h3>
<p>At the server, the first question is who you are. Your phone shows a token, a kind of pass. I check that it’s real and hasn’t expired.</p>
<p>Then I check if that sign-in is still alive. A pass stays valid until it runs out, even if you’ve signed out since, so I look it up every time.</p>
</section>
<section data-scene="m-api">
<h3>Have I seen this one?</h3>
<p>Say the server saved your message, but your signal dropped before you heard back. Your phone can’t tell if it went through, so it sends it again.</p>
<p>If I compared the words, I’d delete things you meant to say twice. If I compared the time, I’d miss slow retries. So I look at the ID. If I’ve seen it, you get the first answer back and nothing new is saved. Tap Send twice yourself and that’s two IDs, so two messages.</p>
</section>
<section data-scene="m-seal">
<h3>Locked with its own key</h3>
<p>Before it’s stored, the text gets encrypted with AES-256-GCM. Every message has its own key, tied to the exact row it lives in. If somebody walks off with a copy of the database, they’ve got gibberish.</p>
<p>My server can still open it, so this isn’t end-to-end encryption.</p>
</section>
<section data-scene="m-db">
<h3>The database checks too</h3>
<p>Being signed in doesn’t mean you’re in Riya’s conversation. My API checks that. And if I ever forget to, the database has its own rules and still says no.</p>
</section>
<section data-scene="m-bell">
<h3>The bell</h3>
<p>Now the message is saved and Riya needs to know. The database rings a bell (<code>LISTEN/NOTIFY</code> in PostgreSQL), and every open app that cares hears it.</p>
<p>The bell only says something changed. It never carries the message. If one phone is on a slow connection and more than 64 KiB is waiting for it, I drop that one so it doesn’t slow down everybody else. It reconnects and catches up by itself.</p>
</section>
<section data-scene="m-push">
<h3>The empty push</h3>
<p>If Riya’s app is closed, a notification has to wake her phone. Those go through Google and sit on a lock screen, so mine only says there’s something new.</p>
<p>Her phone wakes up, asks my server for the rest, and I check again if she’s allowed to see it. If she blocked you a second ago, she gets nothing.</p>
<div class="demo" data-push><ol class="hops"><li>It’s 5:30</li><li>Empty push</li><li>Phone asks</li><li>You see it</li></ol><div class="notice" hidden><b>Leave for chai</b><p>It’s time.</p><div class="row"><button type="button" data-do="done">Done</button><button type="button" data-do="snooze">In 10 minutes</button><button type="button" data-do="later">In an hour</button></div></div><button type="button" class="pill" data-buzz>Make it 5:30</button></div>
</section>
<section data-scene="m-done">
<h3>Is it fast enough?</h3>
<p>That’s a lot of small trips. There’s an extra lookup at the door, an extra trip to fetch the words, and a record to store for every send. I could skip all of that by trusting things a bit more.</p>
<p>I tested it with 150 people at once for an hour, on my own machine. 147,909 requests, and 99.96% of them worked. 95% of messages arrived within 2.1 seconds. That’s fine for where the app is now.</p>
<p>And after all that, it says “Chai at 6?”.</p>
</section>`,database:`<section data-scene="db">
<p>Normally your app decides what people are allowed to see. You write a check in every place that reads something. It works until you forget one, and then somebody’s reading a message that isn’t theirs.</p>
<p>I didn’t want to depend on never forgetting. So the rules are in the database itself. PostgreSQL calls it row-level security.</p>
</section>
<section data-scene="db">
<h3>How it works</h3>
<p>Every time my API asks for something, the database already knows who’s asking. Before it hands over a row, it checks if that person is allowed to see it. If my API forgets to ask nicely, the answer is just empty.</p>
<p>There are 823 of these rules, and they’re on all 136 of the app’s tables.</p>
</section>
<section data-scene="db">
<h3>The catch</h3>
<p>It’s slow. The database now has to think about every single row, and a feed is a lot of rows.</p>
<p>I found 14 checks that were being worked out from scratch every time, even though they were always the same. I made them remember how they’d done it. With 100 people on the app at once, 95% of requests now finish in 2.6 seconds on the small database, down from 3.2. On the next size up it’s 0.22.</p>
<p>So I know what I need to do when more people come, and it’s about $15 a month.</p>
</section>
<section data-scene="feed">
<h3>The hardest part is faces</h3>
<p>Under a post you see who reacted. It sounds simple, but which faces you see depends on who you are. Maybe one of them blocked you. Maybe another one only shows up for close friends. So two people can look at the same post and see different names, and every face gets checked for every person.</p>
<p>That’s why there’s no number there. A number would’ve been so much easier.</p>
</section>
<section data-scene="cloud">
<h3>It isn’t the same on AWS</h3>
<p>On my laptop the database lets me do anything. On AWS your main login has less power, and a few things that worked at home failed only there. Undo was one of them. So now I test with that weaker login at home too.</p>
</section>`,security:`<section data-scene="door">
<p>I’m a Certified Ethical Hacker, so I try to break my own app. This is what’s in the way.</p>
</section>
<section data-scene="door">
<h3>Getting in</h3>
<p>You sign in with an email code or with Google, so there’s no password to steal. Your phone gets a pass that’s good for a while.</p>
<p>The normal problem with those is that they keep working after you sign out, until they run out. So if somebody has a copy of yours, they could still be in. I check on every private request if that sign-in is still alive, so signing out really does sign you out.</p>
</section>
<section data-scene="held">
<h3>Flooding it</h3>
<p>The server looks at who you are before it reads what you sent. If you’re a stranger with a big file, you get refused while the file is still on your side. It’s been tested with 200 uploads at once from nobody, and it carried on.</p>
<p>If you’re signed in there are limits too, on how many photos can come in at once and how fast you can ask for things. And you can’t hold a connection open by never finishing your request.</p>
</section>
<section data-scene="photo">
<h3>Sending a bad photo</h3>
<p>A photo can be small to send and huge to open. So the app’s server never opens them. A separate worker does, with its own memory and 30 seconds to finish. If a file gets it stuck, that worker gets thrown away and the app doesn’t notice.</p>
<p>It doesn’t keep your original either. It makes a new picture from the pixels, so the location your phone saved in the photo is gone.</p>
</section>
<section data-scene="m-seal">
<h3>Stealing the database</h3>
<p>Your messages are encrypted before they’re saved. Each one has its own key, tied to the exact place it’s stored, and the main key is kept somewhere else in AWS. So a stolen copy is just gibberish.</p>
<p>My server can still open them, because it has to. So it’s not end-to-end encryption.</p>
</section>
<section data-scene="db">
<h3>Leaking one by accident</h3>
<p>This one would be my own mistake and not a hacker’s. So the database has its own rules about who can see what, and there’s a scan that stops me from saving a password or a key into the code.</p>
<p>Notifications don’t have your words in them either. They go through Google, so they only say there’s something new, and your phone gets the rest from my server.</p>
</section>`,missed:`<section data-scene="ship">
<p>Everything was ready. I was about to put the pilot up on my website, and I was doing the last round of testing on the live server.</p>
<p>So I took the account I’d been testing with and hit delete, to actually purge it. And it did not happen. The account was just sitting there. That was kind of crazy, because I had more than 3,000 tests and all of them were passing.</p>
<dl class="demo nums tests"><div><dt>API and database</dt><dd>1,577</dd></div><div><dt>app</dt><dd>1,432</dd></div><div><dt>design system</dt><dd>128</dd></div><div><dt>in all</dt><dd>3,137</dd></div></dl>
</section>
<section data-scene="tests">
<h3>Why my tests didn’t catch it</h3>
<p>Deleting an account isn’t one step. Your account gets marked first, and then a job goes through the database and clears what’s yours.</p>
<p>The job was written, and it worked. There was just nothing on the server set to start it.</p>
<p>My tests couldn’t have told me that, because they start the job themselves. They were doing the one thing that was missing.</p>
</section>
<section data-scene="ship">
<h3>The fix</h3>
<p>The job now runs every hour. It also reports in every time it runs, and I get an alert if a report is missing. That’s the opposite of a normal alert. If something crashes I get an error, but if something never starts I get nothing, and nothing looks the same as everything being fine.</p>
<p>I looked for the same thing in other places too. The schedules had an on and off setting, and a later update to AWS could’ve quietly put them back to off. That’s fixed as well.</p>
</section>
<section data-scene="ship">
<h3>How I test now</h3>
<p>I still have all the automated tests. But before a release I also use the app like a person would, on real phones, on the live server, all the way to the end.</p>
<p>I’ve run it on a few different Androids, new ones and old ones. The oldest is a Redmi that’s about six years old, and it runs really well on it.</p>
<p>And before I touch the real database, I run every change on a copy, stop it halfway on purpose, and run it again.</p>
</section>`,"aws-bill":`<section data-scene="cloud">
<p>I’d never deployed anything like this before. I wanted to learn AWS properly, so I built it the way you’re supposed to for a big app. Then I saw what it would cost.</p>
</section>
<section data-scene="big">
<h3>The big version</h3>
<p>It had two copies of the API on Fargate, a load balancer to split people between them, and two small servers so everything inside could reach the internet without being on it.</p>
<p>It didn’t go up in one go. For those two small servers I’d picked a type called <code>t4g.micro</code>, and that part of Mumbai was out of them for hours. AWS can just run out of a type of computer. So now the code has a second and a third choice.</p>
<p>Then the database changes stopped halfway. On my laptop I’m the superuser, so I can do anything. On RDS the main login isn’t a superuser, and it can’t touch things owned by a role it made itself. So it borrows that role, does the one change, and gives it back.</p>
</section>
<section data-scene="small">
<h3>The bill</h3>
<p>The estimate for all of that was about $158 a month. The pilot was planned for about 50 people.</p>
<div class="demo receipt two"><table><caption class="sr">Estimated cost a month, before and after</caption><thead><tr><td></td><th scope="col">Big</th><th scope="col">Now</th></tr></thead><tbody><tr><th scope="row">Servers, logs, addresses</th><td>$92</td><td>$22</td></tr><tr><th scope="row">Database</th><td>$33</td><td>$18</td></tr><tr class="gone"><th scope="row">Load balancer</th><td>$17</td><td>$0</td></tr><tr class="gone"><th scope="row">Network gateways</th><td>$16</td><td>$0</td></tr></tbody><tfoot><tr><th scope="row">Est. per month</th><td>$158</td><td>$40</td></tr></tfoot></table></div>
<p>So I went through it and asked what happens to 50 people if this isn’t here. For the load balancer and the two small servers, nothing happens to them.</p>
<p>I moved everything onto one ARM server. A program called Caddy sits in front of it and handles the certificate, and if the API restarts it holds your request for up to 30 seconds. The database is the one thing I didn’t put on there to save more, because AWS looks after it for me and I can’t get lost data back.</p>
<p>It now costs me about $1.3 to $1.5 a day for everything, so about $40 a month.</p>
</section>
<section data-scene="small">
<h3>What I gave up</h3>
<p>If that one server dies, the app is down until a new one is up. I’m okay with that for now. I wouldn’t be for thousands of people.</p>
<p>The big version is still there in the code, so I can go back to it. And I can practise the whole setup in Docker on my laptop, firewall and everything, before I touch AWS.</p>
</section>
<section data-scene="cloud">
<h3>Backups, and people who left</h3>
<p>A locked copy of the database leaves AWS every night. The tricky part is what happens after you restore one. If somebody deleted their account last week and I bring back a copy from before that, they’re in there again.</p>
<p>So I also keep a list of deletions, and after a restore my code runs all of them again. I tried it for real. I deleted an account, restored it from a backup, and deleted it again.</p>
<p>I don’t regret building it big, because that’s how I learned what each piece is for. I’d just check the price first next time.</p>
</section>`,"meno-twice":`<section data-scene="m2">
<p>I built Asweare with coding agents helping me: mostly Claude Code, with ChatGPT and Antigravity next to it. The full development life cycle took about 4 months.</p>
<p>So I had to learn how to work with them. I wrote my own skills for the things I kept repeating, like checking a database change or going through everything before a release. I wrote hooks that stop an agent from touching files it shouldn’t. That part worked.</p>
<p>Memory didn’t.</p>
</section>
<section data-scene="meno-team">
<h3>What it was like without it</h3>
<p>You decide something in one chat, and the next chat has no idea. So there was an MD file for everything, and I maintained all of them myself.</p>
<p>It got out of hand. At one point there were 542 records and about 260,000 words, and every agent was supposed to go through the parts that mattered before it did anything. That’s a lot of tokens before a single line of code gets written.</p>
<p>And I kept changing my mind, because that’s how you build something. The old decision was still in there, in the same confident voice as the new one, and the agent couldn’t tell which one I still meant. I had to remember it all myself. In the end I deleted 531 of those records.</p>
</section>
<section data-scene="meno-notes">
<h3>The first MENO</h3>
<p>I already had something for this. MENO began as an open source project, when I was playing around with MCP, memory graphs and knowledge graphs. It was a pretty common problem and I wanted to see if I could solve it.</p>
<p>It had everything. Your notes went into Postgres and got turned into vectors, so you could search by meaning. A graph linked them together. Redis kept the recent ones. There were nine tools and a server to run it all.</p>
<p>I think the idea was quite good. It was also a lot to install for something that’s meant to save you time.</p>
</section>
<section data-scene="meno-stale">
<h3>The one I use now</h3>
<p>I kept building on it and using it, and it ended up as something much smaller.</p>
<p>A memory is a text file in your repo. It says what you decided and why, and it quotes the lines of code it’s about. When an agent asks, MENO opens the code and looks for those lines. If they’re still there, it gets the answer. If they’ve changed, it still gets the note, but it’s marked “check first”.</p>
<div class="demo" data-stale><div class="row"><span>Codes last</span><div class="switch" role="group" aria-label="How long a login code lasts in the code"><button type="button" aria-pressed="true">10 minutes</button><button type="button" aria-pressed="false">5 minutes</button></div></div><div class="heard" aria-live="polite"><p>You ask: <b>how long does a login code last?</b></p><p class="answer"></p></div></div>
<p>There’s no database and no account. It’s in Git with everything else, so you can review it in a pull request, and an old branch has the decisions that were true on that branch.</p>
</section>
<section data-scene="meno-notes">
<h3>Not wasting tokens</h3>
<p>This was a big part of it for me. A memory tool that puts everything into every chat is just my pile of notes again.</p>
<p>So MENO only gives the agent the notes that match what it’s doing. It gives each one once, not on every message. A note can quote 12 lines of code at most, because one of them once quoted a whole file. And when nothing matches, it says nothing.</p>
<p>Saying nothing is harder than it sounds. I tried vector search again, and one model could find 98% of the notes, but it couldn’t tell when there was nothing to find. It’d fill the chat with something unrelated. So I search by words, and each memory carries a few extra words that people might ask with. If you ask with the same words, it finds everything. If you say it differently, it finds a bit more than half.</p>
</section>
<section data-scene="meno-team">
<h3>Breaking it</h3>
<p>The first time I watched a real session with it, the agent did the work and didn’t write anything down. So now MENO asks once if a decision wasn’t saved.</p>
<p>Then I had it reviewed by something whose only job was to break it, and that found 15 problems. After that I still caught it keeping “use Postgres” and “use SQLite” next to each other as if both were true. All of those are fixed.</p>
<p>It sees that the code changed. It doesn’t know if you were wrong, so that part is still on you.</p>
<p>It’s free and open source. I use it with Claude Code, and it’s built to work with other agents too, so if you try it with one of those, tell me what breaks.</p>
</section>`};export{e as default};