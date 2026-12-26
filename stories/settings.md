---
no: 9
title: How I made a switch do what it says
where: Floor 11, The app
floor: phone
back: front-settings
next: offline
about: There are 23 things you can change in Asweare, and off means off. What it takes to make a simple switch do what it says.
alt: The phone on the roof of the building.
---
A switch looks like the easiest thing you can build. It’s on or it’s off.

You can make one in ten minutes that hides something in the app. The problem is that the server doesn’t know about it, so it keeps doing the thing you turned off. You just can’t see it.

I wanted people to have actual control, so I had to do it the long way. There are 23 things you can change right now.

## One switch, followed all the way {phone}

Take the one that suggests you to new people. You turn it off, and now you shouldn’t show up anywhere as a suggestion.

So the check isn’t in the app at all. It’s in the database, in the place where suggestions get picked. And it looks at both people. If you’ve turned it off, or the other person has, neither of you sees the other.

That’s how most of the private ones work. My server looks at your choice at the moment it’s about to send something or show something. It means one switch can get checked in a lot of different places, and if I miss one of them it doesn’t do what it says.

## Off also means forget it {v}

V learns what time you usually open the app, so its first message comes at a good time. There’s a switch for that.

If I only stopped using those times when you turn it off, I’d still have them. So turning it off deletes them.

And you can turn V’s AI off completely. The planner keeps working without it, and a reminder you set still rings.

## When people flip it fast {phone}

If you flipped a switch quickly, on, off, on, the server would say wait a moment. A quarter of a second, that’s all.

The app didn’t know what to do with that. It couldn’t tell if your choice had been saved, so it showed a message saying so, the message never went away, and it never asked the server again.

Now the flips wait their turn and only your last one gets sent. If the app isn’t sure something was saved, it keeps checking until it knows, even if you’ve already left Settings.

Every save also says which version of your settings it’s changing. If you’ve got two phones and both change something, the older one gets told to look again.

23 is a lot, so I had to put a search in there.
