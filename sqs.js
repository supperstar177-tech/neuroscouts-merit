/* SIDE QUEST SCOUTS: the punch card game, stripped for parts from Expedition ADHD.
   Everything here saves on the player's own device. The only thing that leaves the device
   is an anonymous +1 to the Troop counter (no names, no text). */
window.SQS = {
  /* One Troop Pass code unlocks every monthly mission pack that has been released (no `opens` date, or opens <= today).
     It never changes, so there is nothing to post each month. Sold as a $3/month subscription on neuroscouts.org. */
  passHash: "d37e69694b0559890972768a739a1441b443636756f3e6d8981b9d4e98b3a608",
  passUrl: "https://neuroscouts.org/products/side-quest-scouts-troop-pass",
  /* Zoom registration link for Side Quest Night. Leave "" to show the email fallback instead. */
  nightSignup: "",
  holesPerCard: 10,

  stacks: [
    { id:"body",  name:"Body Basics",    icon:"tooth",    color:"#2347D1", presets:["Brushed teeth","Took meds","Showered or sink-bathed","Changed clothes","Stretched for 30 seconds","Went to bed on purpose"] },
    { id:"food",  name:"Food & Water",   icon:"drop",     color:"#1F9C80", presets:["Drank water","Ate before noon","Packed a snack","Ate a real meal","Put a snack by the bed"] },
    { id:"home",  name:"Home Base",      icon:"house",    color:"#D99A0B", presets:["Trash found the bin","Cleared the sink","Moved one pile","Started a load","Opened a window"] },
    { id:"admin", name:"Paper Dragons",  icon:"clipboard",color:"#7A4FD6", presets:["Opened one piece of mail","Answered one email","Checked the calendar","Paid a bill","Filed one document"] },
    { id:"people",name:"Orbit Keeping",  icon:"heart",    color:"#D9468B", presets:["Texted someone back","Sent a meme","Made a plan","Said thank you","Left when I was done"] },
    { id:"make",  name:"Make Something", icon:"pen",      color:"#E2622F", presets:["Wrote one sentence","Drew a thing","Practiced 5 minutes","Shared a draft","Finished something imperfect"] }
  ],

  // stack level by cards finished in that stack
  levels: [ {at:0,name:"Rookie"}, {at:1,name:"Regular"}, {at:3,name:"Veteran"}, {at:7,name:"Specialist"}, {at:15,name:"Legend"} ],
  // titles by total cards finished across all stacks
  titles: [ {at:0,name:"Fresh Scout"}, {at:1,name:"Side Quester"}, {at:3,name:"Trail Goblin"}, {at:6,name:"Quest Hoarder"}, {at:10,name:"Main Character (Off Duty)"}, {at:20,name:"Side Quest Scout Master"}, {at:40,name:"Cryptid of Competence"} ],

  mercy: [
    "Reset only. Nothing is owed today.",
    "Lower the bar until it is lying on the floor, then step over it.",
    "Move your body for thirty seconds, any direction, then decide again.",
    "Drink something. Eat something. Then we talk.",
    "Do the 10 percent version and call it a punch.",
    "Lie down on purpose. That is a quest too.",
    "Text one person 'parallel play?' and do the thing next to them.",
    "Change one thing about the room: light, sound, or temperature.",
    "The task will still be there. You are allowed to be first.",
    "Pick the easiest card in the stack. Easy is a strategy, not a cheat."
  ],

  sideQuests: [
    "Put one thing back where it lives.","Send the photo that reminded you of someone.","Drink a glass of water like it is a potion.",
    "Open the scariest tab and just read it.","Take a lap around the block or the room.","Set a timer for 5 minutes and tidy one surface.",
    "Write down the three loudest open loops.","Make tomorrow's first step stupidly easy.","Text someone 'thinking of you' with zero follow-up.",
    "Change your sheets or at least your pillowcase.","Eat a fruit or vegetable with your hands.","Unsubscribe from one email list.",
    "Charge every device you own.","Take your meds or set up tomorrow's.","Step outside and name five sounds.",
    "Delete 20 photos you will never miss.","Put on real clothes, even if nobody sees.","Refill the water bottle and put it in your sightline.",
    "Do one minute of the thing you have been avoiding.","Wash just the one dish you need.","Play one song loud and move to it.",
    "Write one sentence of the thing you want to write.","Find your keys before you need them.","Make a 'done' list of today so far.",
    "Ask for one small piece of help.","Put a snack in your bag.","Take the trash out of the car or the bag.",
    "Write one kind sentence about yourself in third person.","Clear one body-length of floor.","Look at your calendar for tomorrow.",
    "Body double with a video of someone cleaning.","Mute one account that makes you feel bad.","Shower, or wash your face if a shower is too much.",
    "Reply to one message with any honest amount of words.","Put on a comfort texture.","Make a list of five foods you can always eat."
  ],

  wildcards: [
    "Do something you have been putting off for over a month, for ten minutes only.",
    "Teach someone one weird fact from your special interest.",
    "Complete a task in a costume (a hat counts).",
    "Do a chore in a new location or a new order.",
    "Make a playlist for the most boring task you own, then use it.",
    "Send three people a compliment they did not ask for.",
    "Leave something better than you found it, in public.",
    "Try the Comeback Card: restart one dropped habit, no ceremony.",
    "Do one task with your non-dominant hand.",
    "Make the bed like it is a hotel and you are the guest.",
    "Ask one person what they are hyperfixated on right now.",
    "Throw away five things without a second meeting.",
    "Write a two-line poem about your current task.",
    "Do one admin task while lying down.",
    "Body double with a friend on video for fifteen minutes."
  ],

  rewards: [
    { cost:5,  text:"A fancy drink, iced or otherwise" },
    { cost:5,  text:"Ten guilt-free minutes of the phone game" },
    { cost:10, text:"One episode of the comfort show" },
    { cost:10, text:"A new sticker for the sash" },
    { cost:15, text:"Takeout from the place that gets it right" },
    { cost:20, text:"A full afternoon of special interest, no productivity allowed" },
    { cost:30, text:"Buy the small thing you keep looking at" },
    { cost:40, text:"A whole day off from the shoulds" }
  ],

  /* Monthly missions. Each one has a badge pack in the Badge Book, opened by the Troop Pass or by that pack's own one-time code.
     Add `opens:"YYYY-MM-DD"` to schedule a future month so the pass only unlocks it on that day. */
  missions: [
    { id:"2027-01", book:"mission-2027-01", pack:"https://neuroscouts.org/products/mission-01-comeback-season-badge-pack", month:"January 2027", title:"Comeback Season",
      skill:"Restarting without a fresh-start ritual. January loves a dramatic reinvention; this mission teaches the quieter skill of picking a dropped thing back up on a random Wednesday and letting that count.",
      experiments:[
        { name:"Restart Cost Audit", how:"Pick one habit you dropped. Write down every step it takes to restart it. Circle the step that feels heaviest and make it smaller." },
        { name:"The Two-Minute Test", how:"Do the two-minute version of three avoided things this week. Note which one wanted to keep going on its own." },
        { name:"Comeback Cue", how:"Choose one object to be your restart signal (a mug, a song, a sticky note). Every time you see it, do one punch of anything." }
      ],
      challenge:"The Troop's January goal is 2,000 punches between all of us. Every punch you log on Side Quest Scouts adds one to the count." }
    ,
    { id:"2027-02", book:"mission-2027-02", opens:"2027-02-01", pack:"https://neuroscouts.org/products/mission-02-soft-heart-hard-boundary-badge-pack", month:"February 2027", title:"Soft Heart, Hard Boundary",
      skill:"Caring for people without abandoning yourself. February loves a grand gesture; this mission practices the small ones: asking, declining, repairing, and leaving when you need to.",
      experiments:[
        { name:"Delay Reply", how:"Wait one hour before saying yes to any request this week. Notice how many yeses survive the hour." },
        { name:"Template Bank", how:"Write three no texts you can reuse. Send one when the moment comes, unedited." },
        { name:"Energy Receipt", how:"After each social interaction, rate how you feel from 1 to 5. At the end of the week, look for the pattern." }
      ],
      challenge:"The Troop's February goal is 2,000 punches between all of us. Every punch you log on Side Quest Scouts adds one to the count." }
  ]
};
