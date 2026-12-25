# Demo video script (about 2.5 minutes)

Record at 1440×900. Hide the browser bookmarks bar. Speak slowly. Every click below exists in the live site. Open each page in its own tab first, so you never type an address on camera.

**0:00 Home page (the problem)**
"Meera and Tom both scored 3 out of 6. A gradebook says they need the same help. But look at their answers." Point at 83 − 44: Meera wrote 41, Tom wrote 49.
"Wrong answers aren't random. Research going back to 1978 shows students often follow a consistent wrong rule, a bug. A score throws that information away."

**0:25 Click "Find each student's rule"**
"Bugspotter runs every known misconception as a procedure. Meera takes the smaller digit from the larger. Tom borrows but never pays back." Point at the redrawn working and the highlighted column. "Same mark, two different fixes."

**0:50 Diagnose: choose "Simulated: Borrows past the zero", Live session**
"Here's a live session. Watch the bars on the right. Each problem is chosen to split the rules that are still possible." Click "Answer as the simulated student" three times.
"Three problems, and it's sure. The best fixed worksheet I could build needs four or five."

**1:15 The report (scroll slowly)**
"It names the rule, redraws the student's pencil marks, and shows the evidence: every answer the rule predicted exactly. It explains why the rule makes sense to the student, gives a self-check they can do alone (add it back up), and names one problem that would confirm it."

**1:40 Detective (open `https://madhavan20906.github.io/Bugspotter/#/detective?as=borrow-skip-zero`, which fixes the hidden rule so this works every time)**
"For students there's Detective. This pretend student has a hidden rule." Type 83-44, then 302-47, then 650-208. "Right answers tell me nothing. The wrong one does. The counter says only one rule still fits." Click "I know the rule: test me". "To win, I must predict the student's next three answers. If you can run someone's rule in your head, you understand it."

**2:05 Evidence (scroll to "Students who use their rule only sometimes")**
"I tested it on simulated students, and that exposed a flaw. When a student used their rule only half the time, my first engine got subtraction right just 49% of the time. I fixed the model and tested on fresh students: now it's 99%. It hasn't been tested with real students yet. That's the next step."

**2:25 Close**
"Bugspotter: a mark tells you how many. Bugspotter tells you why. It's free, it runs in the browser, and no student data leaves the page."
