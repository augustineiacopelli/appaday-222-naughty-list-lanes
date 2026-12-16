# Naughty List Lanes (AppADay 222)

A holiday bowling game where ten mouthy garden gnomes stand in as pins and heckle Santa or Mrs. Claus on every throw. Swipe to bowl and curve your hook, earn cookies for strikes and spares, and upgrade to the Rocket Ball, a steerable RC Ball and stranger stocking stuffers.

Live: https://augustineiacopelli.github.io/appaday-222-naughty-list-lanes/
Portfolio: https://augustineiacopelli.github.io/appaday/

## How to play

Pick your bowler, Santa or Mrs. Claus, and your script: Family (clean) or Grown-ups (cheeky innuendo). Drag sideways on the lane to move along the line, then swipe up to throw. A faster swipe throws harder, and a swipe that bows to one side puts hook on the ball, so it breaks late on the dry back end of the lane. The pocket (between the head pin and the 3 pin for right-handers, the 2 pin for lefties) carries best. On a keyboard, Left and Right move, hold Space for power, and A or D add spin while you hold it.

Modes: Quick Game, Pass the Phone (2 to 4 named bowlers, each picks Santa or Mrs. Claus and bowls a frame before handing the phone on), and the Daily Lane, a date-seeded challenge (a pickup with three tries, four strikes in a game, or a target score with one special ball) that pays 40 cookies once a day.

## The gnomes

Mouthy (head pin), Nervous, Sassy, Old Timer, Posh, Tough Guy, Romantic, Sleepy, and the twins Pip and Pep. They have 456 voiced lines between them: 278 for everyone, 90 only Santa hears, 88 only Mrs. Claus hears, and 10 shared lines reworded for her. 218 lines have separate Grown-ups and Family versions. Every line is delivered with real pauses at commas and periods and extra punch on the exclamations. A line is never repeated within a game; when a gnome runs out, another gnome speaks up or it stays quiet. Every line is captioned in a speech bubble over the speaker, so the game works with the sound off. A Gnome Cam split screen (top on phones, right side on wide screens) shows them up close: they taunt, dance when you miss, cover their eyes as the ball arrives, flail as they fall and lie there with X eyes. Only one gnome talks at a time.

## Workshop

Cookies come from every pin you knock down, spares (10), strikes (20, a turkey adds 30), a 150+ game (25), a clean game with no open frames (50) and the Daily Lane (40).

Special balls have charges per game and three levels: Rocket Ball (ignites, flies straight and blows up on the first gnome it touches), RC Ball (steer after release by dragging or tilting the phone, four seconds of battery), Fruitcake (twice the mass, slower, plows through), Lump of Coal (splits into three on contact) and Snowball (grows as it rolls). Perks work all the time once owned: Bigger Balls (Big Ball in Family mode), Extra Length (Sweet Spot), Mistletoe (Best Friends: a falling gnome may take its sweetheart down with it) and Stocking Stuffer (Cookie Jar: +10 to 30 percent cookies).

## Under the hood

One `index.html` plus an `audio/` folder of MP3 voice clips. three.js 0.186.1 draws the alley (toon-shaded gnomes, snow, string lights) and cannon-es 0.20.0 runs the physics at 120 steps a second (360 near the pins): each pin is a compound body with a weighted base, the ball is released rolling, and hook comes from a lateral force that grows as the oil runs out after 9 m. Pins count as down past 35 degrees of tilt or off the deck. Sound effects and the optional music loop are synthesized with Web Audio. Progress, cookies and settings are saved in localStorage on this device; nothing is sent anywhere.

The pure game logic (scoring, splits, cookies, upgrades, line picking, daily challenge, save migration) is a classic script tested by `node test.js`.

## Voices

Performed with the open Chatterbox text-to-speech model from Resemble AI (MIT), which clones a base voice for each gnome from a Kokoro-82M reference clip (Apache 2.0, via kokoro-onnx, MIT) and adds expressive delivery, then pitch-shifted with ffmpeg rubberband for gnome-sized voices and encoded as 32 kbps mono MP3. Every clip was checked against its caption with a speech recognizer; a handful of lines that Chatterbox could not say cleanly keep their Kokoro take. The game loads only the clips for the chosen bowler and script.

## Accessibility and settings

Captions (speech bubbles can be turned off while voices are on), reduced motion (also follows the system setting: no snow, slow motion or camera swoops), aim guide, left-handed mode, voice and effect volume, graphics quality (Auto drops to Low if frames run slow), 44 px touch targets and keyboard play.

Naughty List Lanes is an original game. The gnomes, script and art were made for AppADay.

Version 2026-12-15.1
