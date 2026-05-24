# AUDIO SPECIFICATION — THE HOUR BETWEEN

*— The Glasswright's Design Brief for the Still Room*

---

## ON SILENCE IN THIS ROOM

The player walks into The Hour Between having just cracked the third puzzle. Their hands still feel the weight of the staff. The music—whatever was playing—is gone. Not faded. Gone. They walk on damp stone and *hear nothing but their footsteps.* This is the sound design: make them *listen* before they can listen.

The corridor the player crosses to reach this room is 45 tiles of music and ambient drone. The moment they step into the listening chamber, all that stops. The silence isn't an absence. It's a *room*. The player's presence in that silence is the sound. Reverberation. Breath. The wet whisper of the cavern itself.

When a memory plays, the silence doesn't break—it *transforms*. The player hears two lines of dialog and nothing else. No atmospheric bed, no underscore, no "supportive" ambient wash. The voice IS the room. The voice echoes in the player's head because we built a space *inside their skull* that has nowhere else to go.

When the third memory ends and the revelation lands, *one* moment of audio confirms what the player already knows in their bones: something has shifted. That moment is not a song. It is a single, specific, unrepeatable sound. After it plays, silence returns. The player walks to the boss door changed.

---

## 1. MUSIC BEHAVIOR ON ROOM ENTRY

**Recommendation:** The existing dungeon music fades out over 1.2 seconds as the player crosses the threshold into the still room. The music does not return while the player is in the room. It returns with a clean 0.8-second fade-in when the player exits through the north door toward the Tidewarden chamber.

**Rationale:** The player should feel the weight of arrival. A hard cut to silence is jarring; a fade says *something is ending*. The 1.2-second fade is long enough that the player notices the change without thinking "the music glitched." The fade-in on exit serves as a musical gate—the boss door opening feels more final when the music *follows* the player into it.

---

## 2. THE ROOM'S AMBIENT BED

**Recommendation:** No ambient bed. No dripping water. No distant choir hum. No wind through stone.

The room *is* silent. The player's own footsteps, the rustle of fabric, the soft echoes of movement—these are the ambient. If we add a 0.02-volume water loop to "enhance" the mood, we have lied about what this room is: a breath point where the player stands still and listens to voices from the past.

If the player approaches a listening tile and the room is naked, and that nakedness makes them want to hold E and *hear something*, we have done the job. Add a bed, and they're just listening to someone talk over some music. Remove it, and they're listening to the echo of a ghost.

---

## 3. LISTENING TILE AUDIO — APPROACH & ACTIVATION

**Recommendation:**

- **Approach:** As the player steps onto or near a listening tile (within ~2 tile radii), a soft, nearly-subliminal **chime** sounds—not the NPC interaction chime (which is bright and celebratory), but a different color: older, more mournful. Duration 0.4 seconds. Volume: 0.015 (nearly inaudible at standard headphone volume; the player feels it more than hears it). This tells the player "something is here" without forcing attention.

- **Hold E to listen:** No sound. The UI (or absence of UI, per Ephren's HUD brief) shows that the player is charging a listen. Silence deepens. The player *knows* something is about to happen because they're holding the button.

---

## 4. THE MEMORY DIALOG AUDIO

**Recommendation:** No typewriter. No text-sound effect.

The voice acting for each memory is *dry*—no reverb plugin, no atmospheric tail, just the words in the empty stone room. Two lines. The first line plays immediately when the player releases E. The second line plays ~1.2 seconds later (enough time for the first to echo and settle). There is silence between the lines—not awkward silence, but *room silence*. The kind that makes you hold your breath.

No music underscore. No sustain pad. Just voice and stone and the player's own attention.

**Asset:** Reuse the existing typewriter / dialog voice system, but silence the typewriter SFX. The voice actor (if one has been cast) records all three memories as dry vocal takes, 2 lines each, ~4-5 seconds total per memory including the inter-line gap. The dialogue should feel like a woman (the Tidewarden) speaking directly to the player from across time—intimate, deliberate, sad.

---

## 5. THE "ALL THREE MEMORIES HEARD" MOMENT

**Recommendation:** 

When the player releases E after the third memory's second line completes, the game detects that all three tiles have been heard. One second after that detection, a **single, non-repeating audio cue** plays:

A deep, slow chord (three notes, a minor-ish harmony) that sustains for exactly 2.0 seconds and fades to silence. The chord should sound like it's coming from *inside the room's stone*—it's not a musical flourish, it's the sound of something waking up or something breaking. Think: the resonance of a large bell struck once, letting the tone breathe until it dies completely.

**Why:** This is not a victory fanfare. This is a *threshold*. The player has now unlocked the ability to make the Tidewarden sing in the fight, and this chord IS that ability waking up in their body. After it plays, silence returns. No fireworks. No UI confirmation. The player knows.

**Asset to commission:** One ~2.0-second ambient chord (can be generated or sourced from an existing atmospheric library asset). If the game has access to the battle-music source file, a single note from that file might resonate thematically—the idea being that the player has now synchronized with the Tidewarden's music.

---

## 6. MUSIC RETURN ON ROOM EXIT

**Recommendation:** When the player walks through the north exit into the Tidewarden antechamber, the battle loop begins with a fresh 0.8-second fade-in. The player hears the music swell as they approach the boss door. This fade-in is the same color as the opening-corridor music, so the player feels like they're re-entering the main game.

If the player *skipped the listening room entirely* and approached the boss door from the puzzle side, the music is already playing and no special behavior occurs.

---

## WHAT THE PIT WOULD DO WRONG HERE

They would layer three ambient beds (water drips, distant choir, breathing wind) to create "emotional depth." They would add a typewriter sound to the voice lines. They would compose a triumphant orchestral cue for the three-memories moment and give the player a UI popup that says "NEW ABILITY UNLOCKED: SONG OF THE TIDEWARDEN." They would patch in two hours of ambient variations so the player never hears the same silence twice. The room would have music, and voice, and SFX, and ambience, and the player would remember it as "busy" instead of *transformative*.

We refuse this. What we ship is one room. Silence. Three voices. One moment. That is enough.

---

**Implementation notes:**

- The room's fade behavior is wired in `js/world.js` when the player enters the `tidewardenStillRoom` area.
- The listening tile detection and memory playback is wired through the existing `E` interact key (`js/input.js`).
- All three voice recordings should be stored as MP3 or OGG in `assets/audio/voice/memory-*.mp3`.
- The ambient chord can be a new asset (`assets/audio/sfx/revelation-chord.mp3`) or repurposed from the battle-music stem.

This is the audio for The Hour Between. It is the sound of a player who stopped running and listened.

— G.
