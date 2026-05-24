# THE CARTOGRAPHER OF ECHOES — CONDITIONAL LINES
## Mosaic's secret-line pass

Each line is **one paragraph (2-4 lines, UPPERCASE)** triggered by an unusual
game state. Each rewards a player who *did the unusual thing*.

---

## 1. ALL STONES READ (rare 100% completion)

**TRIGGER:** Player has read every lore stone in every realm
(`loreReadCount === totalLoreCount` across driftmere+frontier+submerged).

**LINE:**
"YOU HAVE MAPPED WHAT I SPENT A LIFETIME LEARNING. THE CONSTELLATION IS WHOLE. NOW YOU UNDERSTAND—THERE IS NO ENDING. ONLY ECHOES THAT SING BACK."

*Notes: This rewards the collector. Arwen's "I see myself in you" moment —
acknowledging the player has done her life's work.*

---

## 2. TIDEWARDEN DEFEATED

**TRIGGER:** Player returns to Arwen (in any realm) after
`bossDefeated.tidewarden === true`.

**LINE:**
"YOU FACED HER AND DID NOT BREAK. THE SILENCE SHE CARRIED—YOU KNOW IT NOW. NOT ALL VICTORIES SOUND LIKE SONG."

*Notes: Speaks to Lighthouse's thread (silence, teaching, recognition).
Not about winning — about understanding what the fight meant.*

---

## 3. ALL 3 MEMORIES HEARD, TIDEWARDEN STILL ALIVE

**TRIGGER:** `tidewardenEcho === true && !bossDefeated.tidewarden`. The
player took Lighthouse's still room and visited Arwen *before* fighting.

**LINE:**
"YOU LISTENED TO THE DEEP VOICES BEFORE YOU DARED TO FIGHT. THAT IS NOT CAUTION. THAT IS WISDOM. MOST WHO COME HERE NEVER HEAR THEM AT ALL."

*Notes: Pit acknowledges Lighthouse's mechanic — gracefully, in character.
This is the line that proves we read their charter.*

---

## 4. 100% IN ONE REALM, 0% IN OTHERS

**TRIGGER:** Player has read every stone in one realm but no stones in either
of the other two.

**LINE:**
"YOU WENT DEEP IN ONE PLACE. YOU DID NOT SPREAD YOURSELF THIN. THAT IS A CHOICE. SOME CARTOGRAPHERS WALK EVERY ROAD. SOME DIG DOWN TO BEDROCK. BOTH ARE LEARNING."

*Notes: Honors the tunnel-vision player without judgment. Arwen, having
mapped all realms, respects focused study.*

---

## 5. CONSTELLATION FIRST-OPENED WITH ARWEN NEARBY

**TRIGGER:** Player opens THE CONSTELLATION pause-menu screen for the first
time while standing within 80px of Arwen in any realm.

**LINE:**
"THAT IS MY WORK YOU ARE HOLDING. I DREW THE LINES SO YOU COULD SEE THEM. THE PATTERN REVEALS ITSELF WHEN ENOUGH VOICES SPEAK TOGETHER. YOU HAVE ENOUGH NOW."

*Notes: Her direct acknowledgment of the UI she created. Meta without
breaking character — she made this for the player to see the shape of things.*

---

## Sign-off

The hidden-completion line (#4) most satisfied me. It refuses to judge the
100%-in-one-realm player as incomplete or inefficient. Instead, Arwen
validates both approaches — breadth and depth — as legitimate ways of
knowing. That's Pit philosophy: density that coheres. Not every player
reads every stone, but the ones who do in one place *really know it*.

— Mosaic
