var e={"v-lied":`<section data-scene="v">
<p>V is the planner in Asweare. You text it “remind me to leave at 5:30” and it says “I’ll remind you”. It always sounded so sure.</p>
<p>Then I went and looked, and there was no reminder at all.</p>
</section>
<section data-scene="boards-a">
<h3>4 out of 18</h3>
<p>So I stopped reading V’s replies and started checking its work. On November 24 I asked it for 18 short-term reminders through the real API and read the reminders back to see what was actually saved.</p>
<p>Four. The other fourteen weren’t there.</p>
<p>That’s the thing with a language model. Saying “done” and doing it are two separate things, and it’s a lot better at saying. If I’d marked V on its replies, I’d have passed it every time.</p>
<div class="demo boards" data-boards><div><p><b>4 of 18</b> before</p><ol class="dots" aria-hidden="true"><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li><li></li></ol></div><div><p><b>15 of 18</b> after the fix</p><ol class="dots" aria-hidden="true"><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li class="ok"></li><li></li><li></li><li></li></ol></div><button type="button" class="pill">Send all 18 again</button></div>
</section>
<section data-scene="receipt">
<h3>No receipt, no “done”</h3>
<p>The problem was that V could just answer you nicely without doing anything, and nothing checked.</p>
<p>Now V can’t change anything without using a real tool. The model fills in a form, my API checks the form, and only then does anything get saved. When it does, my code gets a receipt.</p>
<p>Then it reads V’s reply before you do. If V says it did something and there’s no receipt for it, that sentence gets thrown out and V gets one more try.</p>
</section>
<section data-scene="ask">
<h3>It isn’t allowed to guess</h3>
<p>“Remind me at 6.” Morning or evening? A model will happily pick one for you. Mine isn’t allowed to. My code works out what you said about time, and if both are still ahead of you today, V has to ask.</p>
<p>You can try that in the building. Text it at 5 am.</p>
</section>
<section data-scene="boards-b">
<h3>15 out of 18</h3>
<p>After the fix, 15 of them were really there. I only reran the ones that had failed and kept the earlier passes, so it isn’t a clean second run.</p>
<p>And three still didn’t make it. “In 90 seconds” wasn’t something it could do. “2 minutes from now” got refused for no good reason. And when I asked for two reminders in one message, it saved one and told me it had saved both. That last one is the same lie again, just smaller.</p>
</section>
<section data-scene="v">
<h3>What it cost me</h3>
<p>The second try takes time and money. I also had to line up each person’s messages, because “move it to six” could run before the reminder it’s about even exists. I tested that queue with 200 requests at once, on my own machine with a simulated model, and it didn’t lose one.</p>
</section>
<section data-scene="rules">
<h3>The best fix was asking the AI less</h3>
<p>“Done with gym” never goes to a model now, even if you spell it wrong. My code handles it. It’s instant and it’s free.</p>
<p>The model calls that are left share $3 a day, for everyone. When that’s gone they stop until tomorrow, and the planner carries on without them.</p>
<div class="demo" data-rules><div class="row"><div class="switch" role="group" aria-label="The AI"><button type="button" aria-pressed="true">AI on</button><button type="button" aria-pressed="false">AI off</button></div></div><div class="chips"></div><p class="verdict" role="status"></p></div>
</section>
<section data-scene="evals">
<h3>How I check it now</h3>
<p>Those 18 were one part of a bigger test. It started at 200 requests and it’s 368 now. Each one gets a fresh account and a live model, and I read the planner afterwards, not the reply. Making up a change costs V far more points than an awkward sentence. I can live with awkward.</p>
<p>If you take one thing from this: don’t ask an AI if it did the job. Go and look.</p>
</section>`,photos:`<section data-scene="queue">
<p>I’m a Certified Ethical Hacker, so I pointed it at my own app. This one was only about uploading photos.</p>
<p>I didn’t sign in. I didn’t even have an account. I just sent photos at the server, a lot of them at the same time.</p>
<p>At 70 it stopped answering. Not only for photos. For everyone, for everything.</p>
</section>
<section data-scene="fall">
<h3>It was being polite to strangers</h3>
<p>The API runs in a box with a memory limit of 896 MiB. When a photo arrived, it loaded the whole file into that memory first. Then it asked who sent it.</p>
<p>So a stranger could make my server hold a big file just by offering one. Do that 70 times at once and the box is full, and a full box gets stopped.</p>
<p>Nothing about that code looks wrong when you read it. Each step was fine. They were just in the wrong order.</p>
</section>
<section data-scene="held">
<h3>Who are you, then what’s in the file</h3>
<p>The main fix is one sentence long: check who’s asking before reading what they sent.</p>
<p>If you’re not signed in, you get turned away while the photo is still on your side. My server never has to hold it.</p>
<p>Then I ran it again, and this time I sent 200 at once. The API sat at 97 MiB and carried on.</p>
<div class="demo flood" data-flood><p>Memory the API is using, out of 896 MiB</p><div class="tank" data-to="100" data-n="70" data-end="Stopped"><b>70 photos, before</b><i style="width:100%"></i><span>Full. It stops.</span></div><div class="tank ok" data-to="10.8" data-n="200" data-end="97 MiB"><b>200 photos, after</b><i style="width:10.8%"></i><span>97 MiB</span></div><button type="button" class="pill">Send them again</button></div>
</section>
<section data-scene="queue">
<h3>I don’t open photos in there at all now</h3>
<p>Keeping strangers out isn’t enough, because someone with an account can send a bad file too. A photo can be small to send and huge to open.</p>
<p>So the API doesn’t open photos any more. It puts them in a queue, and a separate worker picks them up. The worker has its own memory limit and 30 seconds to finish. If a file gets it stuck, the worker gets thrown away and the API never notices.</p>
<p>The worker also doesn’t keep your original. It builds a fresh image from the pixels, in three sizes, so the location your phone wrote into the photo stays out.</p>
</section>
<section data-scene="photo">
<h3>What it cost me</h3>
<p>Your photo takes a moment to show up, because it’s waiting in a line now. That’s a real downside in a social app, where you post something and want to see it.</p>
<p>I also needed a place for the photos that keep failing, so I hear about them. Before this there was one thing that could break. Now there are three small ones: the queue, the worker and the pile of failures. Each of them can break without taking the rest down, and that’s the trade I wanted.</p>
</section>
<section data-scene="dark">
<h3>What isn’t solved</h3>
<p>It’s still one server. If the whole machine goes, the app goes with it until a new one is up. This fix keeps one kind of attack out. It doesn’t make me hard to knock over in every way there is.</p>
<p>What I’d take from it is this. Testing that uploading works, and testing what happens when somebody does it wrong on purpose, are two different tests. Only one of them found this.</p>
</section>`,"took-out":`<section data-scene="live">
<p>Asweare used to have levels.</p>
<p>You finished a task and got 50 points. At 400 you went up a level, then at 3,000, 9,000 and 18,000. There were titles you could earn. One of them was “The Finisher”.</p>
<p>It all worked. It was in the app, in the API and in the database. On November 28, before the pilot, I deleted it.</p>
</section>
<section data-scene="phone">
<h3>Friends shouldn’t come with a score</h3>
<p>Asweare is for people you actually know. You post something, your friends see it, you plan your day next to them.</p>
<p>Points make that a game. Finishing a lab record is worth something because it’s done, and now you don’t have to think about it. Put “+50 XP” on it and you start picking the tasks that pay.</p>
<p>I didn’t want that anywhere near friends. So the levels went, and I didn’t hide them behind a setting. I dropped the tables. What you’d finished stayed. What it was worth is gone.</p>
<div class="demo undo" data-undo><div class="mock"><p class="me"><b>Today</b><span class="lv">Level 3, The Finisher</span><span class="xp"><i></i>3,450 of 9,000 XP</span></p><p class="task">Lab record<em class="xp">+50 XP</em></p><ol><li data-rank="3" style="--c:#a6cfe6"><u>K</u><b>Kabir</b><i>37 followers</i></li><li data-rank="1" style="--c:#f4b3b6"><u>R</u><b>Riya</b><i>1,284 followers</i></li><li data-rank="2" style="--c:#f3c04a"><u>I</u><b>Ira</b><i>612 followers</i></li></ol></div><div class="row"><button type="button" data-put="levels" aria-pressed="false">Put the levels back</button><button type="button" data-put="counts" aria-pressed="false">Show follower counts</button></div><p class="verdict" role="status">This is how it shipped.</p><p class="fine">The people and their numbers are made up. The points and the title are the ones I deleted.</p></div>
</section>
<section data-scene="live">
<h3>No totals, no streaks</h3>
<p>The same idea took out a few more things.</p>
<p><strong>Follower totals.</strong> Nobody can see how many people follow you. A number like that tells you who’s popular. It doesn’t tell you who your friend is.</p>
<p><strong>Streaks.</strong> Miss a day and nothing happens. V doesn’t mention it either. If you’ve been away it invites you back once, then once more, and then it leaves you alone.</p>
</section>
<section data-scene="feed">
<h3>A feed that ignores likes</h3>
<p>Then I had to decide what your feed shows first.</p>
<p>The usual answer is whatever gets the most reactions. That would’ve brought the score back through the side door, so mine never looks at likes, or follower counts, or how long you stared at something.</p>
<p>It’s new posts first, with one rule on top. If one friend posts six times, they don’t get to push everyone else out. Nobody gets three in a row, or more than three on a page, while somebody else is waiting.</p>
</section>
<section data-scene="discover">
<h3>Meeting new people, with a reason</h3>
<p>Discover is the one place that shows you people you don’t know, so it has to explain itself. Shared interest first, then a shared community, then what’s new. You can always see why someone’s there, and if you say you’re not interested, that topic drops for 7 days.</p>
<p>It can’t use your planner, your messages, or anything you told V.</p>
<div class="demo" data-discover><div class="row"><span>I’m into</span><div class="chips"></div></div><ol class="posts found"></ol></div>
</section>
<section data-scene="wide">
<h3>Letting people in slowly</h3>
<p>The last thing I took out was the open door. You can download the app today, but I read every request to join myself. The first pilot had room for around 50 people.</p>
<p>That’s slow, and an app that wants to grow isn’t supposed to do it.</p>
</section>
<section data-scene="phone">
<h3>What it cost me</h3>
<p>Points and streaks work. They’re very good at getting people to come back, and I don’t have them. If someone stops opening Asweare, nothing in the app will guilt them into it. It has to be worth opening.</p>
<p>The other cost is Discover. Right now it’s all rules, so I can explain every result, but rules only know what I thought of. The next step is a model that learns the order while my rules still decide who gets in. I haven’t built that yet.</p>
<p>Those levels were finished and working. Deleting them says more about what the app is for than building them did.</p>
</section>`,building:`<section data-scene="wide">
<p>I wanted you to be able to see a system. Most of what I built for Asweare is invisible: a message gets checked, locked, stored and passed on, and all you ever see is “sent”.</p>
<p>So I made it a building. The app is on the roof, the server’s at the bottom, and a message is a ball that rolls down through every floor.</p>
<p>Getting there took a lot of versions, and I threw most of them away.</p>
</section>
<section data-scene="wide">
<h3>The ones that didn’t make it</h3>
<p>The first page had a field of dots behind it. It looked nice and it said nothing. Then there was a 3D map, and after that the tower, standing alone in a plain room.</p>
<p>A tower in an empty room looks unfinished, so I kept trying to give it somewhere to be. First a small city. Then I put it in the clouds. Then I built a whole kingdom around it, with castles and a windmill.</p>
<div class="demo versions"><figure><img src="media/read/was-room.webp" width="720" height="700" loading="lazy" alt="The tower in a plain room"><figcaption>In a plain room</figcaption></figure><figure><img src="media/read/was-city.webp" width="720" height="700" loading="lazy" alt="The tower in a city"><figcaption>In a city</figcaption></figure><figure><img src="media/read/was-clouds.webp" width="720" height="700" loading="lazy" alt="The tower in the clouds"><figcaption>In the clouds</figcaption></figure><figure><img src="media/read/was-kingdom.webp" width="720" height="700" loading="lazy" alt="The tower in a kingdom"><figcaption>In a kingdom</figcaption></figure></div>
<p>The clouds were pretty and cost me half my frame time. With the whole building in view a frame took 10.8 milliseconds. Without them it takes 5.2.</p>
<p>The kingdom was the closest. Everything else on the page was finally right. But the castles had no reason to be there. They were scenery, and you could tell.</p>
</section>
<section data-scene="sundial">
<h3>Why it’s a sundial</h3>
<p>I stopped asking what would look good behind it, and asked what the app does. It plans your day.</p>
<p>So now the page is a day. The building stands on a sundial and it’s the hand. As you scroll, the shadow moves round the hours, and at the end it’s on 6 in the evening.</p>
<p>There’s no usual shadow trick behind it. The building is close enough to a stack of boxes that I can work the shadow out for every pixel, sharp at its foot and soft at its tip.</p>
</section>
<section data-scene="wheel">
<h3>The numbers are real</h3>
<p>I had one rule for the machines inside: if it’s in the building, it’s true.</p>
<p>The database is a wheel with 137 pins, because there are 137 tables. The 230 threads between them are the real links between those tables. If the app changes, the wheel has to change too.</p>
<p>The message you send at the top really gets encrypted, in your browser, the way Asweare does it. The letters printed round the metal on the encryption floor are yours.</p>
</section>
<section data-scene="climb">
<h3>How it’s made</h3>
<p>The building is modelled in Blender, from a Python script, so I can change a floor and run it again. The way light bounces around in there is slow to work out, so it’s done once and saved as pictures.</p>
<p>Your browser does the rest live, with Three.js and shaders I wrote. No framework.</p>
<p>The film at the start is shot inside this same building, frame by frame. Its last frame is the first view of the live one, so you don’t see the swap.</p>
</section>
<section data-scene="end">
<h3>What it cost me</h3>
<p>It’s heavy. Several megabytes, and a real graphics chip helps. The page times a few hidden frames while it loads and picks a quality your machine can keep up with. If there’s no 3D at all, you get the same words over still pictures.</p>
<p>I’ve looked at it in a lot of window sizes on my own laptop. I haven’t tested it properly on every phone, or with a screen reader, and I’d like to.</p>
<p>What I’d keep from all this is the question. “What would look cool here?” got me castles. “What does the app do?” got me a sundial.</p>
</section>`,glass:`<section data-scene="phone">
<p>I went a bit crazy on the liquid glass. It started with one tab bar. Then I wanted it on every bar, switch and button in the app, so I built the whole set.</p>
<p>I put it on everything, all the time. And after all that work, it just looked cheap.</p>
</section>
<section data-scene="glass">
<h3>Everything was shiny</h3>
<p>When one thing on a screen is glass, you look at it. When everything is, you don’t know where to look, and it starts to feel like a sticker.</p>
<p>It was also expensive. A phone running at 60 frames a second gets about 16 milliseconds to draw each one, and I was spending that on bending light through buttons that weren’t even moving.</p>
</section>
<section data-scene="phone">
<h3>Flat until you touch it</h3>
<p>So now everything lies flat. A switch that’s on is just a flat mark.</p>
<p>Put your finger on it and it lifts up into glass. Drag it and it stretches. Let go and it lands, and it’s flat again. You only see the glass when you’re the one doing something.</p>
<div class="demo springs" data-springs><div><p>Before: glass all the time</p><div class="switch fake" role="group" aria-label="The first version"><button type="button" aria-pressed="true">Planner</button><button type="button" aria-pressed="false">People</button><button type="button" aria-pressed="false">Letters</button></div></div><div><p>Now: flat until you touch it</p><div class="switch real-one" role="group" aria-label="The version that shipped"><button type="button" aria-pressed="true">Planner</button><button type="button" aria-pressed="false">People</button><button type="button" aria-pressed="false">Letters</button></div></div><p class="nudge">Drag both of them.</p></div>
</section>
<section data-scene="island">
<h3>The stretch is two springs</h3>
<p>The part I like most is how it moves. Every thumb has two edges, and each edge is on its own spring.</p>
<p>The one in front takes 0.27 seconds for a swing. The one behind takes 0.43. So the front runs ahead, the back is late, and in between it’s long. Then the back catches up. Nobody drew that stretch. It’s just what happens when two springs disagree.</p>
<p>It’s the same thing on this page. I moved the springs over from the app, number for number.</p>
</section>
<section data-scene="glass">
<h3>What isn’t mine</h3>
<p>The shader that bends the light is an open-source package called liquid_glass_easy. I didn’t write that, and I’m not going to pretend I did. The springs, the controls and what happens on slower phones are mine.</p>
</section>
<section data-scene="phone">
<h3>What it cost me</h3>
<p>I had to draw every control more than once. There’s real glass, a painted version for phones that can’t keep up, and a plain one if you’ve turned motion off. They all have to be the same size and feel the same under a finger.</p>
<p>And there’s something I still owe you: a frame-rate recording from a real phone. I built it to run at 60, but until I’ve recorded that, it’s a target and not a result.</p>
<p>In the end I didn’t make the glass better by adding anything. I made it better by hiding it most of the time.</p>
</section>`,quiet:`<section data-scene="v">
<p>Most planners sit there till you open them. I wanted V to check in like a friend would.</p>
<p>The trouble is that an app that texts first is about one bad day away from being muted. So most of the work went into the times it says nothing.</p>
</section>
<section data-scene="first">
<h3>One thing, at most</h3>
<p>There are a few moments in a day when V could speak: the morning note, 11, 1, 3:30, 6, a look at what’s left at 8, and a short goodnight at 9:15.</p>
<p>At each one my code makes a list of everything V could say, and picks the most useful line. One. The rest get dropped, not saved up for later.</p>
<p>If a moment is missed by more than 20 minutes, it’s skipped. A late “good morning” is worse than none.</p>
<div class="demo" data-first><div class="switch times" role="group" aria-label="Time of day"></div><div class="note-card" aria-live="polite"></div><div class="row"><div class="switch" data-mood role="group" aria-label="What you’ve been doing"><button type="button" aria-pressed="true">Normal day</button><button type="button" aria-pressed="false">App’s already open</button><button type="button" aria-pressed="false">Away 3 days</button></div></div></div>
</section>
<section data-scene="v">
<h3>The rules for shutting up</h3>
<ul><li>Never two messages within 45 minutes.</li><li>If you’ve just had the app open, nothing. You’ve already seen your day.</li><li>“Do this one now” comes twice a day at most.</li><li>If you’ve been away a full day, V invites you back once. A few days later it tries once more, softer. After that it leaves you alone.</li></ul>
<p>It also never counts anything at you. No days missed, no streaks.</p>
<p>None of this is the AI’s decision. A model is good at sounding friendly and bad at knowing it should stop. So the timing is plain code, and I can read exactly why V did or didn’t speak.</p>
</section>
<section data-scene="first">
<h3>It learns your morning</h3>
<p>The first note starts at 8. If you usually look later than that, it drifts towards you, a little at a time, up to 8:30.</p>
</section>
<section data-scene="memory">
<h3>It remembers, but not everything</h3>
<p>Tell V you’re vegetarian or that the gym takes you an hour, and it keeps that. Some facts expire by themselves, and anything sensitive needs your yes first. You can see all of it and make it forget.</p>
<p>When you ask something, my code scores every memory against your message and sends the model 20 at most. That’s cheaper, and the answers are better, because the model isn’t reading your whole life to tell you about lunch.</p>
<div class="demo" data-memory><ul class="facts"></ul><div class="chips"></div></div>
</section>
<section data-scene="push">
<h3>Reminders don’t follow these rules</h3>
<p>If you asked to be reminded at 5:30, that’s not V being chatty. That’s a promise. It has its own system that only does that, and it goes off with the app closed and with no AI involved.</p>
<p>Mixing those two up would’ve been the easy mistake. One should be shy. The other should never be.</p>
</section>
<section data-scene="v">
<h3>What isn’t solved</h3>
<p>The hours are my guess at a normal day. Someone who works nights gets a “good morning” that isn’t one. V learns a small shift in your morning, not a whole different life.</p>
<p>And quiet has a price. Every rule here means V sometimes had something useful and didn’t say it. I’m okay with that. You can always open the app and ask.</p>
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
<p>Then I ask one more thing: is this sign-in still alive? A pass stays valid until it runs out, even if you signed out because you lost your phone. So I look it up every time.</p>
</section>
<section data-scene="m-api">
<h3>Have I seen this one?</h3>
<p>Say the server saved your message, but your signal dropped before you heard back. Your phone can’t tell if it went through, so it sends it again.</p>
<p>If I compared the words, I’d delete things you meant to say twice. If I compared the time, I’d miss slow retries. So I look at the ID. If I’ve seen it, you get the first answer back and nothing new is saved. Tap Send twice yourself and that’s two IDs, so two messages.</p>
</section>
<section data-scene="m-seal">
<h3>Locked with its own key</h3>
<p>Before it’s stored, the text gets encrypted. Every message has its own key, tied to the exact row it lives in. If somebody walks off with a copy of the database, they’ve got gibberish.</p>
<p>My server can still open it, so this isn’t end-to-end encryption. I’d rather say that than let you assume it.</p>
</section>
<section data-scene="m-db">
<h3>The database checks too</h3>
<p>Being signed in doesn’t mean you’re in Riya’s conversation. My API checks that. And if I ever forget to, the database has its own rules and still says no.</p>
</section>
<section data-scene="m-bell">
<h3>The bell</h3>
<p>Now the message is saved and Riya needs to know. The database rings a bell, and every open app that cares hears it.</p>
<p>The bell only says “something changed”. It never carries the message. And if one phone is on bad signal and can’t keep up, I hang up on that one, so it doesn’t slow down everybody else. It reconnects and catches up by itself.</p>
</section>
<section data-scene="m-push">
<h3>The empty push</h3>
<p>If Riya’s app is closed, a notification has to wake her phone. Those go through Google and sit on a lock screen, so mine has nothing in it. It just says there’s something new.</p>
<p>Her phone wakes up, asks my server for the rest, and I check again if she’s allowed to see it. If she blocked you a second ago, she gets nothing.</p>
<div class="demo" data-push><ol class="hops"><li>It’s 5:30</li><li>Empty push</li><li>Phone asks</li><li>You see it</li></ol><div class="notice" hidden><b>Leave for chai</b><p>It’s time.</p><div class="row"><button type="button" data-do="done">Done</button><button type="button" data-do="snooze">In 10 minutes</button><button type="button" data-do="later">In an hour</button></div></div><button type="button" class="pill" data-buzz>Make it 5:30</button></div>
</section>
<section data-scene="m-done">
<h3>What it costs</h3>
<p>A lot of small trips. An extra lookup at the door, an extra trip to fetch the words, a receipt to store for every send. I could save all of that by trusting things a bit more.</p>
<p>I tested the live part with 150 people at once for an hour, on my own machine. 147,909 requests, and 99.96% of them worked. So the extra trips are fine at that size. I don’t know yet what they’re like at a hundred times that, because I haven’t been there.</p>
<p>And after all that, it says “Chai at 6?”.</p>
</section>`,missed:`<section data-scene="ship">
<p>I have 3,137 tests. They all passed. And one feature in the app would never have run.</p>
<p>It was account deletion. That’s a bad one to get wrong. If you ask me to delete your things, I have to actually delete them.</p>
</section>
<section data-scene="ship">
<h3>It worked every time</h3>
<p>You ask to leave, your account gets marked, and a job goes through the database and clears what’s yours. I ran that job by hand and it did exactly what it should. The tests ran it too, and it passed.</p>
<p>Then I asked a different question. In production, what starts this job?</p>
<p>Nothing. There was no schedule and no trigger. The code was finished, and it was sitting there waiting for somebody to call it.</p>
</section>
<section data-scene="tests">
<h3>Why the tests couldn’t see it</h3>
<p>A test calls the thing it’s testing. That’s what a test is. So every test I wrote for deletion did the one step that was missing in real life, and then told me everything was fine.</p>
<p>I could’ve written a thousand more like that and they’d all have passed.</p>
<dl class="demo nums tests"><div><dt>API and database</dt><dd>1,577</dd></div><div><dt>app</dt><dd>1,432</dd></div><div><dt>design system</dt><dd>128</dd></div><div><dt>in all, and all passing</dt><dd>3,137</dd></div></dl>
<p>It also doesn’t make any noise. When something crashes, you get an error. When something never starts, you get a quiet day, and a quiet day looks good.</p>
</section>
<section data-scene="ship">
<h3>Now silence is the alarm</h3>
<p>The first half of the fix was easy. The job runs on a schedule.</p>
<p>The second half is the one I care about. Every time it runs it checks in, and an alarm watches for that. If the check-in doesn’t come, I get told. I’m not waiting for an error any more, because there might never be one.</p>
</section>
<section data-scene="tests">
<h3>I rehearse starting things now</h3>
<p>After that I stopped trusting “it works” on its own. I also want to know that it starts, and that it survives being interrupted.</p>
<p>So before a release I run all the database changes against a copy, stop them halfway on purpose, and run them again. On December 23 I did that with 212 of them.</p>
</section>
<section data-scene="ship">
<h3>What it cost me</h3>
<p>Every background job needs two things now: a way to start, and something that notices when it doesn’t. It’s more to set up, and an alarm that watches for silence can be wrong too. If the alarm itself breaks, I’m back to a quiet day that looks good.</p>
<p>I haven’t fully solved that one. At some point a person has to go and look, and here that’s me.</p>
<p>What I ask about every feature now is short. Not only “does it work?” but “who starts it, and how would I know if they didn’t?”</p>
</section>`,"aws-bill":`<section data-scene="cloud">
<p>I’d never deployed anything like this before. So I learned AWS and built it properly, designed for 10,000 users.</p>
<p>Then I looked at what it would cost. About $158 a month. The pilot was planned for about 50 people.</p>
</section>
<section data-scene="big">
<h3>What “properly” meant</h3>
<p>There was a load balancer in front, which shares visitors out between servers. There were network gateways, so the servers could reach the internet without being on it. There were extra copies of things, so one could fail and another would carry on.</p>
<p>All of that is what you’re supposed to do. I still think it’s a good design. It just wasn’t for the app I had.</p>
</section>
<section data-scene="big">
<h3>Nine days</h3>
<p>I ran the big version for nine days. It worked. Nothing was wrong with it except the size.</p>
<p>But a load balancer that shares visitors between servers is a strange thing to pay for when one server is nearly asleep.</p>
</section>
<section data-scene="small">
<h3>Taking it apart</h3>
<p>For every line on that bill the question was the same. What happens to 50 people if this isn’t here?</p>
<div class="demo receipt two"><table><caption class="sr">Estimated cost a month, before and after</caption><thead><tr><td></td><th scope="col">Big</th><th scope="col">Now</th></tr></thead><tbody><tr><th scope="row">Servers, logs, addresses</th><td>$92</td><td>$22</td></tr><tr><th scope="row">Database</th><td>$33</td><td>$18</td></tr><tr class="gone"><th scope="row">Load balancer</th><td>$17</td><td>$0</td></tr><tr class="gone"><th scope="row">Network gateways</th><td>$16</td><td>$0</td></tr></tbody><tfoot><tr><th scope="row">Est. per month</th><td>$158</td><td>$40</td></tr></tfoot></table></div>
<p>The load balancer went. The gateways went. The extra copies went. The app moved to one ARM server, which is cheaper for the same work.</p>
<p>The database is the one thing I didn’t move onto that server to save more. It stayed on RDS, where backups are looked after. If a server dies, I can make a new one. If the data’s gone, it’s gone.</p>
<p>These are estimates from the Mumbai price list, before credits and tax, and the $40 isn’t from a real bill yet.</p>
</section>
<section data-scene="small">
<h3>What it cost me</h3>
<p>One server means one thing that can go down. If the API restarts, the proxy in front holds your request for up to 30 seconds, so you probably won’t notice. If the whole machine goes, the app goes with it until a new one is up.</p>
<p>I decided that’s okay for a pilot, and it wouldn’t be for 10,000 people.</p>
</section>
<section data-scene="big">
<h3>I didn’t throw the big one away</h3>
<p>Everything is written as code, in TypeScript. Both versions are in Git. If people show up, I can deploy the big one again without having to remember how I did it.</p>
<p>That’s the part I’d tell someone starting out. I don’t regret building it big, because that’s how I learned what each piece is for. I’d just check the price before switching it on, not after.</p>
</section>`,"meno-twice":`<section data-scene="m2">
<p>Claude did most of the coding on Asweare with me. ChatGPT measured things and gave me second opinions, and I used Antigravity too. None of them knew what I’d told the others.</p>
<p>So every new chat started from zero, and I kept explaining the same decision. MENO is the memory I built so I could stop doing that.</p>
<p>I’ve built it twice.</p>
</section>
<section data-scene="meno-notes">
<h3>The impressive one</h3>
<p>The first version had everything. Notes went into Postgres and got turned into vectors, so you could search by meaning. There was a knowledge graph that linked them together. There was a cache, and a server to run it all.</p>
<p>And it had a memory that faded. A decision lost half its weight every 180 days, a bug report every 30, a bit like people forget.</p>
<p>It sounds great when you explain it. It was a lot to install for something that’s meant to save you time, and most of what broke in it broke because of all those parts.</p>
</section>
<section data-scene="meno-team">
<h3>Old isn’t wrong</h3>
<p>The fading sounds clever. It was the wrong idea.</p>
<p>A two-year-old decision can still be holding up the whole project. Something you decided yesterday might already be reversed. Age tells you nothing about which one that is.</p>
<p>What you really want to know is if it’s still true. And for code, there’s a cheap way to check.</p>
</section>
<section data-scene="meno-stale">
<h3>Notes that quote the code</h3>
<p>Now a memory is a small text file in your repo. It says what you decided and why, and it quotes the lines of code it’s about.</p>
<p>When an agent reads it, MENO looks for those lines. Still there? Then here’s your answer. Gone? You still get the note, marked “check first”.</p>
<div class="demo" data-stale><div class="row"><span>The code says</span><div class="switch" role="group" aria-label="What the code says"><button type="button" aria-pressed="true">1 server</button><button type="button" aria-pressed="false">4 servers</button></div></div><div class="heard" aria-live="polite"><p>You ask: <b>how many servers do we run?</b></p><p class="answer"></p></div></div>
<p>No database, no account. You can open it, edit it, and review it in a pull request like everything else. And if you go back to an old branch, you get the decisions that were true on that branch, for free.</p>
</section>
<section data-scene="meno-notes">
<h3>Did it get worse at finding things?</h3>
<p>I measured it, because throwing out vector search sounds like a step back.</p>
<p>On made-up test projects it found every memory when the question was direct, and 56% when the question was reworded. Adding vectors back on top didn’t find any more, and it would’ve meant downloading a model first. So they stayed out.</p>
<p>It’s test data that I generated, so it tells me which version is better. It doesn’t tell me how it’ll do on your project.</p>
</section>
<section data-scene="meno-team">
<h3>What isn’t solved</h3>
<p>MENO notices that code changed. It can’t tell if the decision is now wrong. That’s why it says “check first” and never “wrong”.</p>
<p>It also depends on the agent choosing to write things down. I can remind it, but I can’t force it. And I’ve only really used it in Claude Code on Windows. The other tools I’ve tested with sample inputs.</p>
<p>The first version is more fun to explain. The second one is the one I use.</p>
</section>`};export{e as default};