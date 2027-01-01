# ComputingSG Atlas

A quality checker for ComputingSG books, learning activities and assessment banks. Run it before releasing a revised edition to find broken references, mismatched marks, incomplete solutions and changes in what was tested. The output is an offline dashboard with searchable evidence and CSV exports.

## Atlas and the public dashboard

### [World map](https://computing.sg/world/#world-map)

Open **Explore all → World map** for a next step and the six realm badges. The map reads existing progress in the current browser. Retry and review prompts take priority, followed by unfinished work. Each of the six learning trails opens a shareable topic sequence. Try the Python walkthrough first if you are new. Say or type **world map**, **continue learning**, **library** or **saved resources** in Voice.

### [Teacher dashboard](https://computing.sg/world/teacher.html)

Choose **Explore a sample class** to practise with eight fictional learners. For a real group, select **Create a class**. Save the 12-group private teacher key in a password manager before continuing. Use it to reopen that class on another device. There is no recovery process. Sign out when finished. Anyone holding the teacher key can read the class and close it.

Give students only the separate four-group class code and individual seat numbers. Keep the seat list offline. Each learner connects an 11-group Firebase passport at [Cloud sync](https://computing.sg/world/#sync), chooses **Join a class**, checks the code and confirms sharing. A student can share with one class at a time. The class code allows joining, never reading the roster. Seats are self-reported and duplicates are flagged. Verify them in class. Anyone can create a class. Confirm the source of the invitation.

The owner sees the latest shared stages, badges, stamps, topic quiz outcomes, solved checkpoints, retries and last change time. The summary is a separate numeric record linked to the Firebase account ID and seat number. It is readable by the class owner and service administrators. Passport contents remain encrypted. No pairing code, audio, notes, saved pages, submitted code or written responses are shared. Learners can edit their own records. Use the results for practice and follow-up.

The dashboard checks for updates every 30 seconds while visible. Click a realm to filter the table, then open a seat for all 22 topics. A retry follows a hint or missed answer. The Parcel Moon badge also needs a successful launch. CSV exports follow the current filters with one row per seat and topic. Store exports privately.

**Stop sharing and leave** removes the class record across devices. Disconnecting a browser leaves the membership in place. Closing the class removes all summaries and the teacher sign-in. A student whose class has closed can leave it before joining another. Existing teacher exports stay on the device that downloaded them.

### Interactive Python Coding Workshop and Intelligent Debugging Coach

| Pathway | Workshop | Coach |
|---|---|---|
| Sec 3 G3 | [Sequence](https://computing.sg/world/#workshop/g3/1) | [Using the updated value](https://computing.sg/world/#debug/g3/1) |
| JC H2 | [Base cases](https://computing.sg/world/#workshop/h2/1) | [Repair a base case](https://computing.sg/world/#debug/h2/1) |

**Prepare.** Select the pathway and lesson in Teacher Today or Teacher Starter Mode. Expand **Python Coding Workshop & Debugging Coach** to share the appropriate link. Links also appear in the lesson planner. Students can begin through Student Starter Mode. Use a connected browser and check Python in Classroom Readiness before teaching. Give independent trial assessments before practice.

**Workshop.** Predict the first result, run the example, and step through the trace. “Before” shows variables immediately before the highlighted statement. “Return” shows a result leaving a call. Reorder the lines, modify an incomplete function and write a new solution. Test each function on six inputs. Choose a failing input to inspect its trace.

**Coach.** Predict what the faulty program actually does. Investigate a failing input, locate the line, repair it and test again. Explain the cause and a revealing test in your own words. Solve a different problem to check transfer. Try without hints first. A prediction is a prompt for thinking, not a graded answer.

The browser runs one restricted Python function named `solve(n)` with a non-negative integer input. Use whole numbers, variables, comparisons, arithmetic, conditions, loops and the supported calls listed in the editor. H2 includes recursive calls. G3 uses direct steps and loops. The worker limits trace length, active calls and runtime. Test results check examples and broad method use. Ask learners to justify the method and predict another case.

**Review.** Open **My practice** for each lesson to see repeated difficulties, hints, repairs, explanations and transfer. “Without hints” refers to the optional hint button. Test feedback and guided prompts are available to everyone. Learners can save a summary or their explanation to share privately. The browser saves counts and best outcomes locally. Code and written explanations stay on screen until navigation. Clear memory on a shared device. Lumi's resting mode skips saved practice. No class, trial, warning or mastery records are changed.

### Teacher Today and Student Catch-Up Mode

| Course | Teacher Today with sample seats | Student Catch-Up Mode |
|---|---|---|
| Sec 3 G3 · Python | [Preview Today](https://computing.sg/world/teacher.html#today/g3) | [Choose a G3 lesson](https://computing.sg/world/#catch-up/g3) |
| JC1 H2 · Recursion | [Preview Today](https://computing.sg/world/teacher.html#today/h2) | [Choose an H2 lesson](https://computing.sg/world/#catch-up/h2) |

1. **Before class**, try the preview, then exit the sample and open your own class. Choose **Today**, the pathway and the lesson. Today remembers the view in this browser for a real class. Confirm the selected lesson against your timetable. Check any trial milestone and give independent assessments before supported practice. H2 assumes functions, lists and loops.
2. **Plan or teach.** Start the guided lesson or edit the lesson plan. A valid draft in this tab supplies the duration and prompts. Save the plan separately before leaving. The counts cover unique shared seats for the selected topic. More than one lesson may share a topic. A cleared checkpoint does not establish lesson completion. Check due memory work before showing worked examples.
3. **Review students.** Verify the seat and ask what happened. Choose a missed lesson, a need for practice or an unconfirmed reason. A quiet or missing seat may be practising privately. Log a pending check-in and copy the student link. It contains only the course and lesson number. The log is encrypted under the teacher key on this browser. Remove old records before reassigning seats. Closing the class removes the local log from that browser.
4. **Students** can open the link without signing in or enter through Student Starter Mode. Predict each step, reveal the example, practise with feedback and solve a new case without a hint. After an error, review the explanation and try a different input. The browser remembers the step and completion date. Use Clear memory on shared devices. Catch-up gives no trial marks or checkpoint credit.
5. **Confirm the outcome.** Ask for an explanation and check the completion screen or the student's optional text receipt. Edit the seat in Today and mark it complete. Alternatively, a learner on the same browser in a live room for the matching lesson can opt to share a completion flag. Verify the seats privately in Launchpad and choose **Confirm in Teacher Today** before ending the room. This saves a separate check-in on the teacher device. Withdrawing the live flag removes it from the live view. A saved teacher check-in must be removed separately. No answers, completion dates or reasons travel with the flag.

### Intelligent Lesson Planner and Classroom Trial Research Dashboard

| Pathway | Lesson planner | Trial research |
|---|---|---|
| Sec 3 G3 · Python | [Plan a lesson](https://computing.sg/world/teacher.html#planner/g3) | [Review a study](https://computing.sg/world/teacher.html#research/g3) |
| JC1 H2 · Recursion | [Plan a lesson](https://computing.sg/world/teacher.html#planner/h2) | [Review a study](https://computing.sg/world/teacher.html#research/h2) |

**Before teaching**

1. Open **Plan this lesson** in Teacher Starter Mode or use a link above. Choose a lesson, 15–120 minutes, enrolment, class profile and objective. The default is 50 minutes. Replace the suggested 20 learners with the actual class size.
2. **Generate plan** uses the lesson bank, class profile and a rule-based allocation. With three or more unique shared topic records, at least one third with retries suggests more modelling. At least 80% clear suggests extension. Otherwise the suggestion is mixed readiness. Confirm with a prediction. A topic can span several lessons. Records from a sample class are fictional.
3. Edit the prompts and timings. Keep all six blocks positive and the total equal to the lesson duration. Save the editable JSON or download text notes. **Use in Classroom Launchpad** carries over the class size, practice suggestion, private objective and prompts. The prediction timer combines retrieval and prediction. Discussion uses the modelling time. Practice combines paired and solo work. The exit question has its own timer. The public lesson questions remain fixed.
4. Use the separate projector. Without a class sign-in use local slides. During a trial administer the independent baseline before practice or diagnostic work.

**After assessment**

1. Choose **Analyse in research dashboard** from the assessment summary, open a saved markbook or start a blank study. Use a stable number per learner in each class. Record 0–20 marks, A for absent, and blank for unrecorded. Enter lessons attended out of six and total preparation and delivery minutes separately for each class.
2. Keep the three main papers at baseline, immediate and Day 90. Only enter Days 7, 14, 30 and 60 when equivalent independent checks are available. Decide this schedule in advance because extra testing may change retention. Day 14 is optional and does not modify the original trial calendar. Do not substitute completion, confidence or practice scores.
3. Select **Update dashboard**. The chart follows the same three-paper cohort. Optional points require every learner in that cohort. Use the paired tables for earlier evidence and inspect the numbers contributing to each estimate. Open individual trajectories privately. Compare the starting scores of those with and without Day 90 marks.
4. Paired gain is the mean change from baseline. Change since immediate indicates maintenance or decline. The dashboard reports a paired standardised change and an approximate t interval for mean gain where estimable. Small cohorts, class effects and selective absence limit interpretation. A difference between two classes cannot isolate the effect of Computing World.
5. **Save private study** before reloading, signing out or closing the tab. Store the JSON in restricted school storage. Reopening a matching markbook replaces all three main columns, including missing values, while preserving additional checks, attendance and time. Confirm the class order and numbering first. The aggregate CSV omits learner identifiers and suppresses means and effects for fewer than five contributing learners. Review small counts before sharing. No study is uploaded to a live class.

### Interactive Python Visualiser and Student Confidence and Metacognition Engine

| Course | Student trace | Projector demonstration | My confidence |
|---|---|---|---|
| Sec 3 G3 | [Sequence](https://computing.sg/world/#visualise/g3) | [G3 demonstration](https://computing.sg/world/#visualise/g3/1/show) | [Private review](https://computing.sg/world/#confidence/g3) |
| JC1 H2 | [Base case](https://computing.sg/world/#visualise/h2) | [H2 demonstration](https://computing.sg/world/#visualise/h2/1/show) | [Private review](https://computing.sg/world/#confidence/h2) |

1. In Teacher Starter Mode or Launchpad select a lesson and open the Python demonstration on a second screen. Project only that tab. The demonstration omits personal history and rating controls. Students use the visualiser in Student Starter Mode or **Trace Python** during guided practice.
2. Choose one of three inputs for the selected example. Ask students to predict the next value, decision or output before stepping. Use **Back** to examine the first point of disagreement. The highlighted line is the completed step. The active frame appears first. A return removes a frame and resumes the caller. Change the input to test a boundary or compare two traces.
3. Students can choose **Unsure** or **Confident** before an answer. A confident error prompts a counterexample. An unsure success prompts a justification. For an unsure error, model one smaller step. For a confident success, try transfer to a new input. A written reflection disappears when moving on. Do not enter identifying information.
4. **My confidence** groups up to 48 rated observations per pathway on this browser. Unrated checks, answers after a hint and replayed steps within a trace are excluded. A new visit can repeat a question. The history describes practice, not independent assessment. Confidence does not change marks, mastery or revision. Clear the history on shared devices. Resting Lumi pauses saved history.
5. During live predictions, students must opt in separately for each vote to include confidence. The teacher's private panel shows the current question and patterns repeated on at least two different questions in this temporary room. Missing ratings and duplicate seats are excluded. Ask about the reasoning before interpreting the pattern. Confidence alone cannot establish guessing. End the room online to remove shared ratings with the votes.
6. Update saved offline lessons before using the visualiser offline. All 36 examples use recorded CPython execution and work without downloading a runtime. To revise these examples, edit the fixed teaching programs in `lesson_traces.py`, run `python3 lesson_traces.py` and run `python3 -m unittest test_publish`. The generator accepts no learner input.

### Student Learning Readiness Diagnostic and Differentiated Classroom Mode

| Pathway | Before lesson one | Teacher planning |
|---|---|---|
| Sec 3 G3 | [Check my starting point](https://computing.sg/world/#diagnostic/g3) | [Plan G3 practice](https://computing.sg/world/teacher.html#differentiate/g3) |
| JC1 H2 | [Check my starting point](https://computing.sg/world/#diagnostic/h2) | [Plan H2 practice](https://computing.sg/world/teacher.html#differentiate/h2) |

1. In a classroom trial, administer the independent baseline first. In Teacher Starter Mode, choose the lesson and **Differentiate practice**. Alternatively open the planning link above. Choose the lesson and copy the learning check link. Run the technical device check separately.
2. Allow 5–8 minutes before the lesson. Students can choose **Not sure** and revisit earlier answers. G3 checks instructions, logic, variable tracing, decisions and repeating patterns without requiring prior coding. H2 checks expressions, parameters, list indexing, iteration and return values before introducing recursion.
3. Students see five results out of two and can practise a short bridge with a worked example and a different question. Ask each learner to explain a step. A bridge never rewrites an original score. Students can change the lesson to see which foundations matter. The learning check is optional. It does not award mastery, alter revision schedules or contribute trial marks.
4. **Automatic** uses the private check. A relevant skill at 0/2 without a completed bridge suggests **Supported**, with a step-by-step example. **Extension** adds a transfer challenge when all relevant skills have 2/2 and the overall result is at least 9/10. **Standard** provides independent practice with hints in all other cases, including no result. These are provisional teaching suggestions. The ten items repeat on a retake, so retakes cannot measure independent retention.
5. Teach the same prediction, three common checks and exit question. Share an individual practice link privately or start a live room in Classroom Launchpad. Open the private **Differentiated Classroom Mode** controls to suggest practice for the class or a unique seat before or during practice. A seat selection overrides the class default until **Use class default** is sent. Students can switch paths without clearing their current common answer. The projector never displays assignments.
6. Online suggestions last for the temporary room. The teacher does not receive diagnostic scores, item responses or student path choices. Completed skill counts and bridge flags stay in the student browser when storage is available and Lumi is awake. Use **Clear learning check** before changing users on a shared device. The path picker, diagnostic and bridges work in an updated offline lesson copy. Without live connectivity, give the practice instructions verbally.

### Classroom Readiness Checker and Lesson Continuity Mode

| Pathway | Before class | Student lessons | Teacher slides |
| --- | --- | --- | --- |
| Sec 3 G3 · Python fundamentals | [Check this device](https://computing.sg/world/#ready/g3) | [G3 lessons](https://computing.sg/world/#continuity/g3) | [G3 projector](https://computing.sg/world/teacher.html#continuity/g3) |
| JC1 H2 · Recursion | [Check this device](https://computing.sg/world/#ready/h2) | [H2 lessons](https://computing.sg/world/#continuity/h2) | [H2 projector](https://computing.sg/world/teacher.html#continuity/h2) |

1. **Before class**, open the checker on the teacher computer and a student device on school Wi-Fi. Choose **Run checks**. Leave Python selected for a two-input execution test. The text report lists the time, pathway, results and suggested fixes. Test the projector and join a temporary room separately. A service response alone cannot confirm a successful sign-in or adequate bandwidth for the whole class.
2. **Before going offline**, choose **Save offline lessons** on each device in the browser profile used for class. Wait for confirmation. Test reopening the links above with Wi-Fi off. Both pathways and the teacher slides are included. Browser cleanup or storage limits can remove saved pages. Update the copy online after a release. **Remove copy** keeps learning progress.
3. **During a disruption**, keep the current tabs open. Choose **Teach locally** on the live teacher screen and **Continue locally** on student devices. Without a live room, open the teacher slides directly, select the lesson and enter the actual class size. Project only the separate projector window. Learners can also use paper. Ask for A, B or C, enter hand counts and show the distribution after at least three responses. Work through the trace and collect an individual explanation before showing the model.
4. **After reconnecting**, choose **Restore live slide** if the original room is still open. Learners who left can rejoin explicitly. End the room online to remove temporary records. Keep student tabs open for guest cleanup and any previously connected passport to retry eligible checkpoint changes. Confirm sync status before closing. Lesson positions stay in that browser. Save written answers before leaving the page.

The optional offline copy contains only the two published HTML pages. Live seats, media, external activities and Python execution require connectivity. Manual counts never enter learner records. Private explanations and offline votes are never queued for upload.

### Classroom Launchpad and Live Teaching Mode

Open [Classroom Launchpad](https://computing.sg/world/teacher.html#launch). Rehearse with fictional seats or create or open a class. From an existing dashboard choose **Classroom Launchpad**. Use one teacher tab per lesson.

1. Select Sec 3 G3 Python or JC1 H2 recursion, one of six lessons and the expected number of students. The default comes from the trial or starts at 20. For H2, check prior knowledge of functions, lists and loops.
2. Prepare the room. Use **Open projector** on an extended display. Share only that new window. Keep the teacher dashboard private. The invitation QR is generated locally. In a sample it opens private practice. In a real class, students scan, use the invitation link or visit [Join live lesson](https://computing.sg/world/#live) and type the four groups. The invitation is for this lesson only. Keep it in the classroom.
3. Assign different seat numbers. Learners can opt in or practise without sending live responses. Confirm missing seats verbally. A quiet seat has no update for over 35 seconds. Duplicate numbers are excluded until one learner leaves and rejoins with the correct seat. These are participation signals, never attendance or grades.
4. **Predict** for 3 minutes. Each pupil locks one vote per question. Privately check the most frequent wrong option and help requests. **Show votes** shares aggregate counts only with at least three responses. **Close vote & reveal** shows the answer. Use **Next worked step** to trace the example. Pause, extend or resume the clock. Only the teacher advances the slide.
5. **Practise** for 9 minutes. Ask pairs to swap roles. The teacher sees starters and students who reached the ticket after all three checks. **Explain** for 3 minutes. Ask for independent reasoning before revealing the example. Written responses remain private. Usual Starter Mode saving and any existing class progress settings still apply.
6. Students should choose **Leave live room** or finish the lesson. Select **End lesson** to delete the temporary room. Keep student pages open for cleanup. If the teacher tab closed early, reopen the class on the same browser and prepare another room to clear the previous one.

The existing Firebase owner, row and assignment rules also serve separate temporary lesson rooms. A fresh generated sign-in holds an empty encrypted lesson marker, never a copy of the student's passport. The first five digits in its fixed-width score represent readiness, choice, help, starting and finishing. A dedicated task carries the lesson phase. These rooms have no role in long-term reports. The teacher checks about every four seconds and students check the phase about every three seconds. Slow connections and background tabs may delay updates. The tab retains a temporary cleanup credential in session storage. Interrupted cleanup can leave generated records. A later live join in that tab retries cleanup. Use private practice if network, storage or sign-in limits prevent joining.

### Student Misconception Engine

- Students can open [Check my thinking](https://computing.sg/world/#check), choose [G3](https://computing.sg/world/#check/g3) or [H2](https://computing.sg/world/#check/h2) and select one of six topics. Each check uses the opening prediction and two new problems. Students answer all three before seeing explanations and a practice suggestion. Private responses stay in the page and never change grades, shared checkpoints or retention estimates.
- Teachers can [preview the teaching moves](https://computing.sg/world/teacher.html#misconceptions) or open the Launchpad in a real class. During **Predict**, ask for independent votes. Use **Ask a fresh question** before revealing the answer, up to twice. Check the new prompt on the student screen and wait for responses. Closing the vote reveals the current answer. Keep the private dashboard off the projector.
- Expand a pattern to inspect the actual choices and suggested teaching move. Ask the student to explain and record whether the reasoning fits. This review applies to the current evidence, resets on new answers and leaves the underlying choices intact. Seat details and teacher judgements remain off the projector. Teacher judgements stay in memory.
- A wrong option suggests a hypothesis. Two distinct prompts selecting distractors with the same meaning give a repeated pattern, even when their letters differ. Different errors give mixed evidence. A correct latest answer after an error prompts a later transfer check. A missing answer contributes no evidence. Duplicate seats are excluded. These rules are instructional prompts, not validated diagnoses. A repeated answer after coaching does not prove retention.
- Live response positions 1, 13 and 14 (zero-based) in the temporary row store the three choices. Zero means unanswered. Room deletion removes the responses. An ordinary lesson can still proceed with one vote.

### Teacher Rehearsal Mode

1. Open [Teacher Rehearsal Mode](https://computing.sg/world/teacher.html#rehearse). Choose a pathway, lesson and class size. Choose fast progress, shared misunderstanding, frequent hints, an early finisher, lost connections or mixed starting points.
2. Start the rehearsal, open the separate projector if useful, and start the prediction. Inspect the fictional answers and choose a teaching response. The class tries a new problem. Compare the evidence and decide whether to check again.
3. Close the vote. Model the worked steps, choose how to support practice and decide how to collect independent explanations. Reveal the example to see a private debrief. Replay the same class and compare a different decision.
4. All outcomes are scripted examples, not effect estimates or teacher evaluations. No rehearsal opens a real lesson room. Decisions and the debrief disappear on exit. To teach live, leave the sample and open your own class.

### Student Starter Mode

Open [Student Starter Mode](https://computing.sg/world/#student) from Start here, Classroom or the world map. A teacher can use **Copy guided lesson link** for any of the six lessons in the selected pathway. Links contain only a pathway and lesson number.

- [Sec 3 G3](https://computing.sg/world/#student/g3) starts with sequence, variable updates, decisions and loops before counting and selective sums. [JC1 H2](https://computing.sg/world/#student/h2) starts with a base case, then call and return order, repair, iteration and transfer. Begin H2 after functions, lists and loops.
- **Predict** for three minutes. Make a choice and explain why. **Practise** for nine minutes. Swap roles after each of three checks. A hint or wrong answer on a Signal Run task leaves a retry until an independent pass. Guided questions do not award extra shared checkpoint credit. **Explain** for three minutes. Write your own exit ticket, compare it with a worked answer, revise and download it privately if requested.
- Start without an account. To share progress, follow **Joining a class?** in the starter. Only the existing checkpoint records use normal opt-in class sharing. Predictions and written responses are never sent. Saving a ticket creates a local text file. The writing clears on leaving. Resume markers and completion flags are browser-local per pathway. Letting Lumi rest pauses saving. **Reset lesson progress** clears only that pathway’s markers. Clearing Lumi’s memory also resets starter progress.

### Teacher Feedback Centre

Open [Teacher Feedback Centre](https://computing.sg/world/teacher.html#feedback) independently or use **Feedback Centre** inside a class. Choose **Log lesson feedback** during Review to preselect the lesson. For a trial, select a stage such as baseline, immediate paper or day 90.

1. Record a teaching observation, usability issue, accessibility concern, technical problem, success or suggestion. Select the affected tool, impact and device. Use patterns across the class. Remove names, identifiers, codes and marks.
2. Record a next step and optional review date. Filter to **Due or overdue** when planning lessons. Open **Edit or follow up** to record a change and outcome, then mark it resolved. The summary counts cover the whole pathway. The theme and CSV follow the filters.
3. The sample log clears on exit. A standalone log stays in this tab until reload or class change. Save a JSON log to reopen it later. In an open class, entries are encrypted in this browser under the teacher key, isolated by class and pathway. Sign out after use. Closing a class removes the local log here. Manage other devices and downloads separately.
4. Export a filtered CSV or save the whole pathway log as JSON. Downloaded files are unencrypted. Review and share privately through a school-approved channel. Import adds unseen entries from the same pathway, leaving existing IDs unchanged. Keep sample logs separate. There is no automatic upload, issue filing or email.


### Teacher Starter Mode

The [teacher dashboard](https://computing.sg/world/teacher.html#starter) opens in Starter Mode for a new teacher. Choose a pathway and **Explore a sample class** to rehearse without sending work. Sample changes reset on exit. Use **Full dashboard** for the six realms, assignments, cross-topic reports and predictive tools. Select **Starter mode** to return. Direct links to advanced reports still open the full view.

1. **Prepare** a topic. [Sec 3 G3](https://computing.sg/world/teacher.html#g3) uses sequence, updates, decisions and iteration, with two combined applications. Keep students on the direct lesson links. Avoid the longer trail and badge mission for this unit. [JC1 H2](https://computing.sg/world/teacher.html#h2) assumes functions, loops and lists and covers recursive calls and returns, termination, translation to iteration and independent transfer.
2. **Teach** with the 3 / 9 / 3 minute routine. Show only the activity link. Ask for a prediction, practise, then collect one individual exit response. Reveal teacher notes privately.
3. **Review** the current topic. Check connection and duplicate seats before interpreting shared results. Ask for a fresh explanation and assign a suggested revision individually if appropriate. Advanced reports are still available. The pathways curate teacher links and do not lock the public World map.

### Classroom trial mode

Open the [trial planner](https://computing.sg/world/teacher.html#trial). Try the sample first. Choose a real class to keep a plan on this browser. Follow school permissions and use a restricted location for research records. The planner does not enrol students or schedule assignments.

- **One class** is the default. Compare each learner’s baseline, immediate and delayed performance. This measures change under usual conditions and cannot separate the effects of World from ordinary teaching, testing or maturation.
- **Two classes** can have different enrolments. Designate one World and one comparison class by a coin toss after both baselines. Plan both arms in the World teacher’s room. Keep the comparison group on equal-time conventional practice until the final assessment. One class per arm is a pilot and can still reflect class differences.
- Enter the actual roll in place of the suggestion of 20. It is independent of how many students share on the dashboard. Choose the baseline once the class is ready. The planner suggests six lessons over about three teaching weeks. Changing the baseline regenerates those suggestions. Expand **Check or adjust the six lesson dates** to fit the timetable. The default baseline and suggested lessons skip weekends and common [2027 Singapore school closures](https://www.moe.gov.sg/news/press-releases/20260714-school-terms-and-holidays-for-2027) for Sec 3 and JC1. Other years use weekdays only. Check orientation, exam venues and local closures. H2 needs prior work with functions, lists and loops. Lesson 6 anchors the next-day paper, reviews at 7, 30 and 60 days and the day-90 paper. These intervals stay exact, with conflicts flagged. Record any deviations in the trial log. Dates are Singapore calendar days. The calendar is a snapshot with reminders for unfinished milestones. Remove a previous import before importing again.
- Use equivalent independent papers with rotated forms. Test before in-app checks. Mark delivery separately for each group. The CSV includes planned dates, dates marked, and space to record actual minutes, attendance and exceptions. Use **Calculate learning and retention** with each class’s own matched students, keeping the same subset across its three means. Report missing data and reasons. Do not combine G3 and H2 results.
- Each classroom has independent G3 and H2 plans. Settings, enrolments and dates are stored locally without student records or keys. Aggregate calculator inputs are temporary. Sign out after use. **End trial** removes the selected plan, leaving shared class progress unchanged. Closing a class here removes this browser’s settings. Other devices and downloaded calendars or logs must be managed separately.

### Classroom Simulation Lab

Open the [Classroom Simulation Lab](https://computing.sg/world/teacher.html#simulation) directly or from Classroom trial. No sign-in is required. Choose G3 or H2, one or two classes, and a scenario. Try **Observe only**, then rerun with the same seed and **Guided practice**. Day 0 is the end of lesson six. Use the slider to inspect the first attempt, a retry, day 30 and day 90. Look for a missed check, a first lapse, a false alarm and an unresolved prerequisite. Select a fictional seat for the event history. The CSV covers the entire run and is labelled SIMULATED.

- All events are synthetic. The lab reuses the dashboard’s retention schedule, teacher priorities, foundation ordering, prospective warnings, intervention scoring and threshold review. A separate rehearsal explores switching support and recovery after repeated difficulty. It leaves the main timeline untouched.
- The lab reads only the course and suggested enrolments from the planner. It makes no assignments, sends no learner data, changes no class settings and cannot add rows to the markbook. The simulation cap is 200 per group.
- Initial readiness, forgetting, absences and intervention responses are assumptions. Recall practice and guided practice assume a 12 and 20 percentage point change respectively to the next check, with bounded probabilities. Comparison classes receive equal assumed teaching time and no app checks. Fictional paper marks use a separate draw for each mark and the same gain assumptions in both groups. Fictional results and differences cannot demonstrate learning effectiveness, prediction accuracy in a school, or causation.

### Independent Assessment Engine

Open [Independent Assessment Engine](https://computing.sg/world/teacher.html#assessment) directly or from the trial planner. This is a public teacher page with examples and marking guides. Use low-stakes, supervised sittings. The parallel forms share a blueprint and scoring rules. Their difficulty and reliability still need to be evaluated with real learners.

1. Pick the pathway and class sizes, then **Generate new set** if you changed enrolments. Save the markbook to restricted school storage before issuing forms. Each set contains three 20-mark papers. G3 takes 20 minutes and covers sequence, updates, decisions, loops, counting and selective sums. H2 takes 25 minutes and covers tracing calls and returns, termination, iteration and recursive transfer. Neither paper awards credit for activity data.
2. Download the allocation CSV. Randomly assign stable, anonymous study numbers within each class and keep the identity key separately. Students 1, 2 and 3 follow ABC, BCA and CAB respectively. The pattern repeats. Keep the same numbers after absences. Use the same set for baseline, immediate and day-90 papers in both classes. Compare like with like.
3. Select A, B and C in turn and download each student HTML activity. Share only the assigned file through the school’s approved channel. Open it in a browser, complete independently offline, then save and privately return the response file. For a paper sitting, print a blank student page and enter marks manually. No names, teacher keys, solutions, analytics or network calls are included in student files.
4. Select the group and sitting before opening a response. Study numbers repeat across groups, so keep returns in separate class folders. Check the number and assigned form. Verify the suggested eight trace marks. Award 0–4 for each remaining question against the four criteria. Accept equivalent solutions. The tool never runs a submission. Record absences separately. Save the updated markbook after each batch, before leaving, reloading, changing class or signing out. Restore it in the same pathway. Files are local and unencrypted. The markbook contains marks only, without the written responses.
5. Review missing papers and the matched means by question. Only learners with all three scores enter the change calculations. A zero is a score and a blank is missing. Export the results CSV. Within the matching live trial, the teacher can explicitly copy only aggregate means and counts into the temporary calculator. The tool never writes grades to Firebase. Each markbook holds up to 500 study numbers per group.


### Teacher intelligence

Open the [teacher dashboard](https://computing.sg/world/teacher.html) and choose **Explore a sample class**. Choose **Full dashboard**. The first panel helps you plan a lesson from the whole class’s shared work. The four counts are distinct seats in each view. The same seat can appear in more than one view. Select a skill to see the students and their evidence. **Export plan** includes all rows for that selection, including those below **Show more**. Keep seat numbers and downloads private.

- **Teaching priorities** starts with unresolved recovery, then changes of approach, repeated difficulty, individual check-ins and revision. In the sample, open Seat 5 to check why counting categories comes before another majority vote example. A hint or missed answer warrants a conversation. A quiz retry alone cannot identify a specific skill, so it stays in the seat report.
- **Practice groups** brings together at least two seats with an unresolved memory check on the same skill and no support recorded for that skill. Try integer division with Seats 1 and 4. Project only the practice page. Record support individually if it took place.
- **Checks due now** includes overdue memory checks. When no attempt has appeared for three days after a due date, check access and sync first.
- **Next 7 days** covers tomorrow through seven days from today in Singapore. Both schedule views include assignment, intervention and recovery checks. Each shows the earliest matching check per seat and skill. Later dates can shift after retries.

The panel excludes duplicate seat numbers until resolved. It reads the same shared summaries as the existing reports, including the first three suggested revision topics per seat. It creates no assignments or new shared data. Private adaptive practice remains on the learner’s device. A blank view does not establish mastery.

### Predictive Early Warning System

Open the [teacher dashboard](https://computing.sg/world/teacher.html#warnings), choose **Explore a sample class** and select **Early warnings** on the full dashboard. The number near the top of Teacher Intelligence counts distinct seats. Filter by warning or seat, open the dated evidence and use **Preventive activity** for a pair of questions, teacher notes, practice and the dependency map. **Export warnings** includes the filtered seat numbers. Store it privately.

- **First lapse.** Seat 8 needed help with fixed references after 23 days. Ask where the uncertainty began. Keep the retry independent and save worked examples for separate practice. The warning requires an earlier independent pass on that skill and uses the current class threshold. It expires after seven Singapore days. A second difficult day leaves early warning and belongs in the existing support reports.
- **After a retry.** Seat 5 needed help with SQL filtering after 23 days, passed on retry and now faces 30 days between checks. Plan one short recall task 11 days after that retry. The rule uses half the observed gap to difficulty, rounded down to at least one day. By default, it applies when the next scheduled gap is at least as long. The reminder ends on the due date or when new evidence supersedes it.
- **Check readiness.** If a skill has a first lapse and a directly related skill is due in two to seven days, check the earlier step with fresh inputs. For example, check integer division before remainders. A later successful check of the related skill suppresses the prompt. The teaching link alone cannot establish a gap.

These are planning rules, with no validated probability of future difficulty. Each date counts once per seat and skill, with help taking precedence. Mission checks are matched to the stage actually tested. A new support series or recovery review starts a fresh comparison. Private rounds, missing checks and duplicate seats are excluded. The panel refreshes with the class and does not contact learners, modify assignments or start tracking without your choice. Use practice links separately from the teacher view.

### Predictive intervention effectiveness

On the [teacher dashboard](https://computing.sg/world/teacher.html#effectiveness), choose **Explore a sample class → Intervention effectiveness**. Try **Median** and switch **Show records** between **Acted on**, **False alarms** and **Missed difficulties**. The fictional checks illustrate the calculations. They do not measure performance in a real class.

1. For a real class, select **Start tracking on this browser** on a private device. The dashboard captures current warnings and upcoming checks without a warning when a prior independent result exists for the same skill. It only captures forecasts while open. There is no retrospective reconstruction of missed warnings. Reopen to match new shared results, including those synced while the dashboard was closed.
2. Choose a response under **Early warnings** or in the history and select **Save response** after delivering the activity. Select **No intervention** to confirm an observation without support. A blank response stays unknown. Undo a mistake if needed. Recording same-skill support through the existing support tools links that action to a pending warning and follows the first check on its new schedule. Recording a response alone never assigns work.
3. Filter by seat, skill or signal to update the calculations. **Show records** narrows only the list and CSV. Dates use Singapore time. Store exports privately. Look closely at the denominators and missed difficulties even when accuracy is high.

| Scored observation | Needed help at the predicted check | Independent at the predicted check |
| --- | --- | --- |
| Warning, confirmed no intervention | Correct warning | False alarm |
| Eligible check without warning | Missed difficulty | Correct clear |

Accuracy is the sum of correct warnings and correct clears divided by all four cells. The false alarm tile shows false alarms divided by scored warnings. The false positive rate uses all scored independent results as its denominator. First lapse predicts the next retry, while after a retry and longer interval predict the next scheduled check. Readiness prompts are advisory. Interventions, unknown warning responses, ambiguous timing, replaced checks and missing results are excluded from prediction scores. A late action report can count towards responses but cannot establish timing.

For retention, follow a successful retry to the next spaced check on the same skill. Count the first attempt at that check, including hints, even if a later retry succeeds. A single shared spaced result counts once across overlapping warnings, favouring recorded action. Comparisons describe observed outcomes. Other help, different intervals, sample size and which cases received support may all affect the result.

Tracking is opt-in for each class and browser. The history contains the class seat, account and assignment references, forecast dates and response codes. It is encrypted locally with a key derived from the teacher key. No new Firebase fields or student data collection are required. Use one tab, wait for the saved message, and sign out when finished. Duplicate seats are excluded. A refresh removes departed or renumbered records and matches results against the current shared history. Removed evidence may no longer be comparable. **Stop and erase history**, closing the class here or clearing browser storage removes this browser’s history. Other browsers and downloaded files must be managed separately.

### Automatic threshold review

Under [Intervention effectiveness](https://computing.sg/world/teacher.html#effectiveness), choose **Start tracking on this browser** for a real class. Automatic refinement runs at each dashboard refresh. Open **Automatic threshold review** to see the current class settings, evidence counts and the reason each rule changed or stayed at its default. Filters affect the report only. The thresholds use the encrypted records for this class on this browser. An untracked class uses the defaults.

| Signal | Starting rule | Alternatives tested |
| --- | --- | --- |
| First lapse | Warn after the first lapse following independent recall | Warn only if the lapse followed a pass within 30, 23 or 7 days |
| After a retry | Warn if the upcoming gap is at least 100% of the gap before the lapse | Test 75%, 125% or 150% |
| Longer interval | Off | Warn after a clean pass when the next gap is at least 30, 23 or 6 days |

The last rule looks for difficulties missed by the original system. A longer interval warning calls for a short recall activity. It does not mean the student has already struggled. Readiness reminders, scheduled checks, support and recovery continue independently of these thresholds.

For each rule the dashboard replays up to 120 scored outcomes from the previous 180 Singapore days. It needs at least 18 checks across four or more seats. It holds back newer dates for validation, targeting a two-thirds split with at least 12 older checks and six newer checks. It chooses the most accurate qualifying setting on older checks, preferring fewer missed difficulties on ties. It then tests that one choice against the default on the newer checks. Both sets must show at least two additional correct predictions, at least two affected seats and no additional misses. The review shows validation accuracy, false alarms and misses. A reduction in false alarms alone cannot justify extra missed difficulties.

The dashboard retains the rule and cutoff used at issue, including decisions to withhold warnings. A withheld first lapse is compared with the retry, and a withheld interval warning with the next spaced check. Changing a threshold cannot rewrite these decisions. As the evidence changes or expires, new forecasts revert to defaults unless a candidate still qualifies. Advisory readiness prompts can retire unscored comparisons. Records without saved inputs remain in the original history only. The export includes the original threshold where available.

Only results before today qualify. The dashboard excludes duplicate seats, repeated results on the same day for the same seat and skill, interventions, unknown warning responses, readiness prompts, ambiguous dates and missing or replaced checks. These minimums and cutoffs are conservative design choices. Replay describes past performance and cannot establish that a change will improve future predictions. Check the counts alongside percentages, especially when many students received help.

### Knowledge Dependency Map

In the [teacher dashboard](https://computing.sg/world/teacher.html), open **Explore a sample class → Knowledge map**. Select **Seat 5**. Counting categories scored 1/2 while comparing numbers scored 2/2. Ask the student to tally a new set of labels before returning to Majority vote. Select **Nearest neighbours** to step back or **Checking predictions** to go forward. **Map skill** on a teaching priority opens that skill in the whole-class view.

- **All teaching paths** shows the 53 skills and 52 suggested teaching links. A skill may appear on several paths. The arrows indicate teaching choices. They do not lock activities or establish a cause for difficulty. **Suggested teaching order** puts earlier skills before their dependants when several paths converge.
- Each skill has two foundation checks drawn from 47 foundations. Expand **Also used by** to see where a foundation recurs. Select a skill or open a practice link. Project only the practice page.
- **Teach first** uses shared scores for unresolved retries. A completed recovery review takes precedence over the initial check. For each foundation we count distinct seats at 0/2 first, then distinct seats below 2/2, then affected skills. An alphabetical tie-break keeps equal priorities stable. Use **View evidence** to inspect the task and score. Two items provide limited evidence, so confirm with a fresh example.
- **Check first** is a suggestion to investigate when a target retry has no foundation scores. Private adaptive practice, missing work and duplicate seats do not count. When both scores reach 2/2 but the target still needs a retry, check how the student combines the steps. A resolved retry leaves the current list.

Maintain the teaching links in `teachingEdges` in `teacher.html`. Keep them acyclic and explain each link. The student and teacher apps share the diagnostic pairs in `prerequisiteMap`. The map reads existing results locally and does not change schedules, assignments or shared data.

### Retention support for teachers

The teacher dashboard shows a prioritised list by seat with dated evidence, a short teaching activity, a lesson and a practice link. Select **Explore a sample class** to try the filters. In a real class, recommendations update with each refresh using only the current shared memory checks.

- **Check in** after one day with a hint or incorrect check. Ask the student to explain the first uncertain step.
- **Reteach** after two or more distinct Singapore dates with difficulty on the same unresolved skill. Use the worked prompt, change the inputs and check for independent recall on the scheduled retry.
- **Check access** when an unattempted check is at least three days overdue. Check access and sync before drawing conclusions.

Overlapping assignments for a skill count once per date. A pass clears the corresponding pending check. Other unresolved checks remain visible. The first card per student shows their highest priority. Filters include secondary recommendations. Teachers decide how to respond. No new student data is collected and no intervention is sent automatically.

Open **Practise together** in Retention support to find two or more students working on the same pending skill. In the sample class, seats 1 and 4 both need integer division practice. Choose a seat to inspect the evidence, or use **Try together** to model an example. Change the inputs and ask each student to try independently. Keep the seat list private.

Groups follow the current retention filter and include secondary recommendations. They exclude duplicate seats, access checks and skills already receiving support. Use **Support recorded** to find original recommendations that are being followed up. Each seat appears once per skill. A group disappears when fewer than two distinct seats qualify. The dashboard builds these groups locally without creating assignments or saving a group roster.

### Intervention insights

In the [teacher dashboard](https://computing.sg/world/teacher.html), choose **Explore a sample class → Intervention insights → Skill → Median**. Compare the first approaches at day 30, then switch to day 90. Expand **All intervals and seat history** to see the five checks and open an individual record. In your own class the panel appears when support is recorded.

- **First approaches** groups students by the original support they received for each skill, including those who later switched. Use **Help before support** to compare similar starting points.
- **Before and after a switch** pairs the same student's original and alternative results for the same skill and interval. It shows who improved, who declined and the change in independent passes in percentage points. Try **Bubble sort · First pair** at day 30 in the sample.
- Each rate uses the first attempt at the selected check. Later success stays in the history. Missing results, early switches without an original result and duplicate seats are excluded from the rate. A student can appear under several skills.
- Fewer than five observations are marked **Small sample**. These comparisons cannot establish cause. Groups can differ in prior knowledge, teaching and practice.
- **Export insights** downloads group counts for the selected filters without seat IDs. Keep small-group results private.

### Retention after support

Open **Explore a sample class** to see 17 fictional outcomes. In a real class, expand **Record support today** on a student's recommendation after a check-in, reteaching or guided practice. Choose what you did and select **Record & schedule checks**. A recommendation, a copied link or a private practice answer never counts as evidence that support happened. Record the intervention on the day it happens in Singapore.

The teacher dashboard records whether the student needed help on one day or multiple days on the unresolved skill before support. Each tracked student and skill gets a new series of independent checks on that same skill, starting the next day. After a pass the next gaps are 6, 23, 30 and 30 days. A hint or incorrect attempt postpones the next try until tomorrow. A shared attempt supplies both records when the same skill is due on an original assignment and a support check together. A different skill cannot count towards the follow-up.

**Retention after support** shows the intervention, its date, the baseline and the first result at each interval. The 30-day percentage uses only first attempts at that interval. A recovery after help remains visible in the history. Students who have yet to attempt that check are shown separately. Compare the support types using the filter. The outcome filter narrows the cards and CSV while keeping the summary for that support type. The unit is a support record, so one student may appear for more than one skill. These are observed changes among students selected for help. Differences between groups do not establish the cause of a change.

Use **Export results** to save filtered seat-level evidence privately. The export excludes names, student answers, passport codes and teacher keys. One active series per student and skill is supported. After a switch, this summary follows the alternative series. The original stays available under **Intervention comparisons**. Recording uses a free individual follow-up for that topic. Existing assignments are preserved. If no follow-up is available, review the revision tracker. **Remove tracking** withdraws just that series. Export first if you need its history. Leaving the class removes the student's records. Dates and results depend on the student device and sync.

### Alternative interventions

**Alternative interventions** appears automatically when a student needs help on the same skill after recorded support. Open **Explore a sample class** to see a delayed difficulty (Seat 8), repeated difficulty (Seat 2) and an early warning (Seat 7).

- **Watch next check** means the student needed a hint or made an error on one day at the first check.
- **Try another approach** means the student still needs help on two separate days at the same check, or needed help at a 7-, 30-, 60- or 90-day check after passing an earlier one independently.
- An independent pass clears the current flag. A later difficulty can reopen it. Missing results and older assignments do not trigger flags. Resolve duplicate seats before acting.

Review the dated evidence with the student. After a check-in, try modelling the skill again. After reteaching, try guided practice with fewer prompts. After guided practice, use a diagnostic check-in to find the first step the student cannot explain. Each suggestion includes a worked teaching prompt, a second question to try independently and teacher notes. These are prompts for a conversation, not proof that the intervention failed.

Use the matching filters under **Retention after support** to export the evidence and suggested approach. Keep the export private. Reviewing a recommendation leaves the original support record, assignments and retry schedule intact.

### Compare two interventions

After you use a different approach, open **Record alternative today** in **Alternative interventions** or on the original result in **Retention after support**. Choose what you actually did and select **Record & compare**. This is available after at least one original check and requires another free personal follow-up slot. A recommendation alone never records a switch.

**Intervention comparisons** pairs the same student's results on the same skill. The original series ends on the switch date in Singapore. New checks begin the following day, with the usual 6-, 23-, 30- and 30-day gaps after independent passes. A retry or delay can shift the actual dates. The original assignment remains intact.

- **Improved** means the student needed help on the original first attempt and passed independently on the alternative first attempt at that interval.
- **Still needed help**, **Independent both times** and **Declined** describe the other three possible paired results. Recoveries appear below the first result.
- Choose day 30, 60 or 90. The rates use the same student–skill pairs in both denominators. If you switch before the original 30-day attempt, you can compare earlier checks but cannot establish a 30-day change. Missing results and duplicate seats are excluded from the rates.
- Filter by the two approaches to change the summary. The outcome filter narrows the cards and **Export comparisons**. Each CSV row contains the methods, dates, check histories, comparisons and next check for one seat and skill. Keep it private.

In the sample class, Seat 3 improves, Seat 5 still needs help and Seat 6 is waiting for a 30-day result. These fictional cases illustrate the display. A change can reflect practice, elapsed time or the order of support as well as the intervention.

World keeps one original and one alternative per skill. **Remove both support records** stops the series and removes both tracking entries. Export first to preserve the comparison.

### Recovery after two interventions

World checks each shared pair of interventions for the same student and skill. If the student needed help after the original approach and still has an unresolved hint or error after the alternative, **Recovery after two interventions** appears. One such error opens a check, without assuming a cause. Missing attempts do not count. Resolve duplicate seat numbers before using a pathway. Open the sample class and look at Seat 5 for an example.

1. The student opens **My assignments → Memory checks → Check my foundations**. All 53 target skills have two mapped prerequisites. Four short questions check the two prerequisites twice each. Students can leave before finishing without sharing the partial attempt.
2. The teacher and student see two scores out of two after completion. Start with 0/2, then examine 1/2 by asking the student to explain their reasoning. Two correct answers are limited evidence. If both scores are 2/2, work on combining the skills in a new context.
3. Use the worked examples and private practice in the suggested order, then return to the original target. For example, the first binary search check asks about zero-based indexing and integer division separately. A student who gets both indexing questions right can focus on integer division before trying the midpoint again.
4. Use the next scheduled memory check to see whether the student can apply the skill independently. Practice and diagnostic answers do not advance this schedule. A pass clears the active flag. Select **Cleared by independent pass** to see past pathways. A later difficulty reopens the pathway using the initial prerequisite scores for that intervention pair.

The dashboard filters by the next action. **Export pathways** saves the selected seats, evidence dates, prerequisite scores, recommendations and retry dates. Keep the file private. The two scores use the paired support records’ separate, undated follow-up fields. Individual choices stay on the device. Dated retention results stay separate. Removing the pair withdraws the pathway with it.

### Recovery pathway effectiveness

After the first prerequisite check, choose **Start recovery review** under **My assignments**. Work through the recommended foundations and the original skill, then complete four fresh questions. Leaving before finishing does not record a review. The first completed review shares its Singapore date and two scores out of two. Practice choices and individual answers stay private. A separate series of memory checks on the target skill starts the next day and continues at days 7, 30, 60 and 90 or later. A single independent attempt covers matching checks due on the same day.

On the teacher dashboard, **Recovery pathway effectiveness** compares prerequisite scores before and after practice and shows the target skill separately. Select **Export recovery results** to save the filtered history. The sample class includes Seat 3 with sustained recovery and Seat 5 awaiting review.

- **Insufficient evidence** covers an unfinished review or no subsequent attempt.
- **Persistent difficulty** means the student needed help and has yet to pass independently after the review.
- **Early recovery** begins with an independent pass.
- **Fragile recovery** means help was needed again after a pass. A later retry remains visible.
- **Sustained recovery** requires first-attempt independent passes at both day 60+ and day 90+. This takes precedence over any earlier difficulty.

The sustained recovery rate includes only student–skill pairs with an observed day 90+ attempt. The prerequisite improvement count uses only initial scores below 2/2 with a completed recheck. Results describe change and cannot isolate the effect of the pathway. Late passes shift later dates, so a student who returns after a break still spaces out the checks.

### Guided practice

From **Retention support**, open **Guided practice** or use **Copy practice link** for a group or a single recommendation. Try [integer division](https://computing.sg/world/#together/fs13) or [fixed spreadsheet references](https://computing.sg/world/#together/fr102). These public links identify only the practice skill. Share the link instead of projecting the teacher dashboard.

Ask learners to predict an answer before revealing the worked example. Then let them answer a different question on their own. A first miss brings back the example. After a second miss the activity explains the solution. There are 30 pairs for realm stages and 23 for additional Signal Run skills.

Students can open **Practise with an example** from a pending retry in My assignments or My revision. The practice result stays on the current screen. It does not change badges, assigned follow-ups or memory checks. Use the scheduled independent check to see whether students retained the skill.

### [Adaptive practice](https://computing.sg/world/#revision)

Open **My revision** or **My assignments** and look for **Your adaptive pathway**. Start a Signal Run checkpoint and ask for a hint to try a pathway without joining a class. The pathway uses independent results, hints and misses from active memory checks, new Signal Run attempts and completed private rounds. Each skill has its own history. Unattempted skills have no inferred score.

| Practice | What the student does | When it changes |
| --- | --- | --- |
| Rebuild | Try the relevant foundations, review explanations and solve a problem with a worked example. | A missed check or a hint brings back the skill. Earlier diagnostic gaps narrow the practice. A missed foundation gets attention on the next round. |
| Recall | Solve a problem without the example. Asking for the example counts as help. | After guided practice, try again the next day. One independent result gives a three-day gap. |
| Apply | Solve a core problem and apply the idea in a harder situation. | Two, three and four or more successive independent days give gaps of 7, 14 and 30 days. |

Dates use Singapore calendar days. A shared check takes priority when due. Optional recall also yields to a shared check due the day after the planned practice. Duplicate shared results on a day count once per skill and help takes precedence. A guided success cannot count as independent. Completing private practice never changes a badge, teacher assignment, diagnostic score or scheduled retention result.

Private practice keeps the last ten dated results per skill in this browser, including which foundations need practice. It stores no answers. These extra rounds are excluded from class sharing, cloud sync and passport exports. On another device the shared check history can rebuild a starting plan. Resting Lumi pauses suggestions. Clearing Lumi’s memory removes the private log. If storage is unavailable, private rounds last for the current tab.

### Automatic memory checks

After a class assignment earns a badge or a teacher-assigned follow-up passes independently, the next student sync starts a schedule. Previously completed work starts on first sync with this release. Students see due checks first in **My assignments** and **My revision**. The schedule is in-app only. Keep World open until results sync.

Checks fall on Singapore calendar days 1, 7, 30, 60 and 90. Each independent pass starts the next gap of 6, 23, 30 or 30 days, so late work cannot be completed all at once. Hints and incorrect checks leave that checkpoint outstanding until at least the next day. The app rotates practice cases for a specific follow-up. A completed realm mission samples stages 2, 4 and 5 in sequence and returns to stage 5 at the longer intervals. Existing 30-day passes automatically unlock the next check after a 30-day gap. A check leaves the original results unchanged.

**Long-term mastery** shows each seat, sampled skill, dates, retries and next check. Filter for due work or open History. Retained at 90+ days means five independent passes at least 90 calendar days after the baseline, evidence for the sampled skills only. Dates and results are reported by the student device. This does not establish outside assistance, exam readiness or permanent mastery. Withdrawal hides that assignment and reassigning starts fresh. Leaving the class removes evidence. No answers or code are shared.

Topics and the library use the 26 selected repositories. Only the root landing page is included from the main domain repository to keep short links and other project paths out of the index.

### One-click revision assignments

On the [teacher dashboard](https://computing.sg/world/teacher.html), select a seat and choose **Assign revision + follow-up** on a suggestion, or assign the remaining suggestions together. The sample class lets you try the buttons without sending anything. Assignments are individual and have no deadline. The tracker shows the original result separately from the new attempt, even after the suggestion disappears. Withdrawal removes that assignment from the tracker. Reassigning starts a new record.

Students open **Revision from your teacher** in [My assignments](https://computing.sg/world/#assignments) or [My revision](https://computing.sg/world/#revision). Read the refresher and start the assigned follow-up. A hint or failed check marks that attempt as supported. After a correction, start a new round to demonstrate an independent pass. A previous badge or private practice result cannot pass a new follow-up. A student may also need to return to the original mission, checkpoint or quiz.

An independent pass means a correct first check in a new attempt without an in-app hint. The result is client-reported and does not verify outside assistance or long-term retention. Assigned follow-ups share started, support and independent pass flags with the class owner. Keep World open until pending results sync. No answers or code are sent. When students leave, World removes their personal assignments and evidence.

### [My revision](https://computing.sg/world/#revision)

Open My revision from the World map, Classroom, My assignments or Lumi, or say “my revision”. World suggests up to three distinct topics. It puts unfinished mission stages with a hint or failed check first, then checkpoint retries, quiz retries and spaced reviews. A hint is a reason to offer help, not a judgement about ability. Untouched topics are never labelled difficult.

Expand a refresher, try a practice case, then return to the original mission or retry the indicated check. Practice does not change mission progress. A successful original stage clears its suggestion. A Signal Run checkpoint needs an independent pass. Topics without a closely related badge stage use Signal Run as the follow-up mission.

Teachers select a seat for suggestions derived from shared records only. Shared mission flags are matched to the active assignment and seat. Unshared mission hints and misses are held in the current tab only. Spaced reviews use the student's own passport schedule. World calculates recommendations in the browser without creating new accounts, assignments or database fields.

### [Mission assignments](https://computing.sg/world/teacher.html)

Open the teacher dashboard with your private key or explore the sample class. Assign one or more of the six missions to the class (including future joiners) or selected seats. Deadlines are optional and run through the end of the selected day in Singapore. Late work stays open. One active assignment per audience and mission is allowed. A personal assignment takes priority over class work for that mission. Withdraw it to restore the class assignment.

Students connect their Firebase passport, join using the class code and seat, then open [My assignments](https://computing.sg/world/#assignments). A badge counts even if earned earlier. Rescue the Orchid also requires launch. Opening an assigned mission enables stage sharing for that assignment in this tab. Practice cases and answers stay private. Keep World open while details are waiting to sync.

Select an assignment to see completion, outstanding work, overdue seats and stage-level follow-up. A hint or failed check flags that stage until a successful check or mission badge clears it. Flags show whether something happened, not the number of attempts. A blank means no such event was reported. Use review links for reteaching or download the filtered CSV with one row per seat and stage. This is a formative view of self-reported progress. It cannot prove independent mastery. Withdrawal preserves badges. Leaving a class removes the shared row, personal assignments and stage details. Closing a class removes the room.

### [Cloud sync](https://computing.sg/world/#sync)

1. On your own device, open **My passport → Cloud sync → Start a new sync**. For automatic reconnect after closing the tab, tick the personal device option first.
2. Save the private code somewhere safe. Review the progress summary and choose **Connect and sync**.
3. On another device, choose **Use my code** and enter it. Check both sets of progress before combining. Use a separate browser profile for each learner.

Changes sync automatically while World is open. Open Cloud sync to see status, wait for **Synced** before switching devices, or select **Sync now**. A connection problem triggers retries. Finish a running activity to apply incoming changes. If you work in another tab, reload the older tab first.

This is optional. Without a connection your progress stays local. The browser compresses and encrypts the same progress as a passport file. No name, student login, microphone recording, Python source or written response is required. The private code controls access, including deletion. Keep it out of messages, screenshots, links and teacher reports. If you lose it, check **Pair another device** in a connected browser. There is no account recovery.

**Disconnect this browser** keeps both copies. **Delete my cloud copy** removes the server record. Both leave progress on the device. Anyone using the same browser profile can access local progress. Automatic reconnect also stores the code in that browser. Never use a shared profile for personal progress.

New codes contain 11 groups. ComputingSG uses Firebase Authentication with a generated sign-in at the reserved `.invalid` domain. No real email address or name is used. Your browser derives separate sign-in and encryption keys from the random code and holds the Firebase session in memory. The [Realtime Database rules](cloud/database.rules.json) restrict reads and writes to the signed-in passport owner. The Singapore database stores a revision and encrypted data. The hosting and identity providers process requests, including network metadata. Deleting the cloud copy also requests removal of its generated sign-in.

Codes with 10 groups still use the original [Apps Script storage handler](cloud/Code.gs). To switch, first sync and download your passport. Delete the old cloud copy on a connected device, start a new sync with the local progress and pair your devices again. There is no automatic transfer between the services.

Firebase rules and the legacy handler are deployed separately from Pages. The Spark plan has [usage limits](https://firebase.google.com/docs/database/usage/limits). The browser accepts up to 49,124 compressed bytes on Firebase or 5,972 on the legacy service. Keep a file backup. Release checks create and delete temporary test passports.

### [Transfer your passport](https://computing.sg/world/#transfer)

1. Choose **My passport → Take your progress → Download passport** on the first device. You can also say “transfer progress”.
2. Bring the JSON file to the second device. Open the same screen and choose the file.
3. Compare **Here**, **File** and **After**. If trails differ, keep the current trail or choose the file’s trail. Select **Combine progress** to save, or **Cancel** to leave your progress unchanged.

The file contains learning progress, saved pages, trail, review schedule and Night Mail arrows. It excludes audio, typed code and exit tickets. Keep it private. It is a personal record and can be edited. The text practice report in Classroom is for reading only.

The merge keeps earned stamps and badges, combines solved checkpoints, and keeps unresolved retries and the earlier review date. A new review is due when two partial sets complete a topic. When rounds differ, only one active round continues. Existing arrow sequences and the receiving device’s Lumi sleep setting stay in place. A page removed from the resource library is skipped. Download a fresh file after studying. Files are snapshots. To keep devices up to date, use Cloud sync.


### [Resource library](https://computing.sg/world/#library)

Choose a project, search by title, heading, path or guide, or use the star beside a link to save it on this device. Search includes all published catalogue entries and the guides’ picks. Project roots stay available even when a site has no indexable lesson titles. Stars and study progress stay in the browser. They may disappear when site data is cleared or storage is blocked.

The public resource dashboard separates publication time from the last successful monitor run. It checks the public GitHub Actions history when open, and remembers the most recent confirmed successful run locally. If GitHub rate-limits a classroom or browser, the dashboard labels the last confirmed run or published report and links to the run history. The dashboard flags a check older than 15 minutes. A timer and an independent cron trigger share one publishing workflow. Both use GitHub Actions and can be affected by a service outage.

### [First flight](https://computing.sg/world/#first-flight)

Take the last bumboat home. Light one lantern in each realm by solving a short task. Try **Guided** or **Edit Python**. After a successful attempt, explain the result before flying on. The next stop keeps the mode you just used. Choose **First flight** in Missions, the passport or the video guide to return to the harbour. Select any lantern to revisit its task. The main button leads to the first unlit lantern.

For a class, try [Baya’s signal](https://computing.sg/world/#first-flight/1), [Kopi’s oven](https://computing.sg/world/#first-flight/2), [Pip’s neighbours](https://computing.sg/world/#first-flight/3), [Taro’s message check](https://computing.sg/world/#first-flight/4), [Nori’s ferry](https://computing.sg/world/#first-flight/5) or [Lux’s landing gate](https://computing.sg/world/#first-flight/6). Append `/python` to a stop link to open the editor. Voice commands include “first flight”, “start first flight” on the map and “next stop” after a solution.

The six lights use a separate browser key, `atlas-lanterns-v1`. Solving a stop leaves full mission checkpoints and badges unchanged. With browser storage blocked, lights last for the open page. A shared link carries no progress, answers or identity.

### [Return Flight](https://computing.sg/world/#return-flight)

Try a second trip with a new prediction at each stop. Choose one answer and read the guide’s explanation. Missed topics move to the back of the queue with a different example. Each guide has three examples. When all six topics are solved, the review shows the last successful example for each one and suggests a full mission, prioritising unfinished missions on topics that needed practice. Start a new round to replace the review with a fresh set.

The harbour and Missions both offer **Return Flight**. Try the commands “return flight”, “option two” and “next stop”. Teachers can share the link above. Each browser resumes its own queue, with the topic order, attempt counts and example numbers stored under `atlas-return-flight-v1`. If storage is blocked, the review lasts for the open page. Answers do not earn First flight lanterns or full mission badges.

### [Night Mail](https://computing.sg/world/#night-mail)

Program a bumboat to collect the gold stars, avoid reefs and finish at the green dock. Choose arrows, predict where the boat will stop, then select **Run** or **Step**. Tap an arrow in your program and choose a new direction to replace it. **Rewind** keeps the program and returns the boat to the start.

| Delivery | Question to try in class |
| --- | --- |
| [Baya · Moon post](https://computing.sg/world/#night-mail/1) | Where will a single Up leave you? |
| [Kopi · The mooncake pier](https://computing.sg/world/#night-mail/2) | Can you reach the dock without collecting the stamp? |
| [Pip · Prism Narrows](https://computing.sg/world/#night-mail/3) | Which moves are forced by the reefs? |
| [Taro · The twin reefs](https://computing.sg/world/#night-mail/4) | Where should the first pass end? |
| [Nori · Cloud stairway](https://computing.sg/world/#night-mail/5) | How can two arrows move the boat six times? |
| [Lux · The orchid run](https://computing.sg/world/#night-mail/6) | How does the same sequence collect two different pairs of stamps? |

Open Night Mail from Missions, the passport or a completed Return Flight. Try “night mail”, “up”, “arrow two”, “right”, “step”, “run” and “next route”. A flat map is available alongside the 3D chart and appears automatically without WebGL. The six arrow programs and delivery marks stay in this browser under `atlas-night-mail-v1` or in memory if storage is blocked. Route links carry no student data. Deliveries do not affect other badges.

#### [Night Mail in Python](https://computing.sg/world/#night-mail/1/python)

Try **Arrows** first. Choose **Edit Python** to turn your moves into calls to `up()`, `right()`, `down()` and `left()`. With no arrows, each editor starts with a program to debug. **Starter** restores that example. **Use my arrows** replaces the draft with your current arrows. Python drafts last only until you reload or leave the page. Both modes earn the same delivery marks.

For [Baya](https://computing.sg/world/#night-mail/1/python), use **Step** to see where the single call in the starter leaves the boat. Try adding another call. **Run Python** executes the function in the browser, then animates its moves. **Step** advances one movement call per press. Watch the highlighted line and the boat together. **Rewind** returns to the start of that recording. Edit any line to run the changed code. Python loads on demand and the arrow version works without it.

On [Taro’s route](https://computing.sg/world/#night-mail/4/python), [Nori’s route](https://computing.sg/world/#night-mail/5/python) and [Lux’s route](https://computing.sg/world/#night-mail/6/python), write `deliver(laps)`. The checks compare the trip with zero passes and a single pass. For Nori, try replacing `range(laps)` with `range(3)` after a successful delivery. Why does the boat still reach the dock while the zero-pass check fails?

#### [Changing Tides](https://computing.sg/world/#changing-tides)

Nori needs one Python function to pilot the bumboat across five maps. The boat starts at A3 and must dock at E3 within 12 moves. The star marks the only gap in the reef. The argument in `deliver(gap)` gives its row, counting from the top.

Before pressing **Test all**, predict which crossings will work. The first missed crossing plays automatically. Compare maps 1 and 2 with **Step**. Which line sends the boat into a reef? Change the function and test again. When all five pass, explain why the boat can go straight across map 3.

Try the voice commands “changing tides”, “test all”, “map two”, “step” and “hint”. The Tide pilot badge is saved separately from Night Mail. Your draft stays in memory until you reload or leave the page.

#### [Reef Radar](https://computing.sg/world/#reef-radar)

Taro’s boat has two sensors. `clear_right()` tells you whether the square to the right is open. `docked()` tells you whether you have reached the green dock. Write one `pilot()` function using `right()` and `up()` to collect the star and dock on all five maps.

Predict what happens on map 2 after four moves. Press **Test all**, then **Rewind** and **Step**. Watch the sensor readings after each move. What should tell the loop to stop? **New reefs** keeps your code and changes maps 2–5. Map 1 stays straight for comparison.

Try “reef radar”, “map two”, “step”, “hint”, “test all” or “new reefs” in Voice controls. The Reef navigator badge stays in this browser. Reloading restores the original maps and starter code.

#### [Echo Strait](https://computing.sg/world/#echo-strait)

Help Lux count a crossing using recursion. Each call to `echo()` makes one move and asks the next call how far it is to the dock. The call that starts at the dock returns without moving. Collect the star and return the correct number of remaining moves from each square.

Try **Test all** with the starter. The boat reaches the dock on map 1, yet the result is one too high. **Rewind** and use **Step** to count the moves. After docking, follow the gold marker back through the calls. The boat stays at the dock. **Back** lets you inspect the previous move or return. Where did the extra move enter the count?

Use **New reefs** to try another set with the same code. The Echo keeper badge stays in this browser. Reloading restores the starter. Try “echo strait”, “test all”, “map five”, “step”, “back” and “hint” in Voice controls.

### [River journey](https://computing.sg/world/#orchid-relay/journey)

Open **Missions** or **My passport** and choose **River journey**. Each activity lights one petal. Finish one Orchid Relay delivery, one Midnight Regatta race, all six Python Harbour checks in one run, one Lantern Quay search and [The last crossing](https://computing.sg/world/#orchid-relay/finale) to earn River Navigator. Choose any activity, or use **Continue** to open the first unfinished one.

The finale follows a new shipment through six realms. Work out which records to count, trace growth, correct false alarms, fill packets, compare routes and find the smallest capacity that meets a tighter deadline. Review stops marked with a retry arrow, then try a new crossing. Three voyages rotate through Pulau Ubin, Kusu Island and St John’s Island.

The log uses local browser storage. Completed Orchid Relay deliveries carry over from earlier releases. Race, program and search completions count from this release onwards. The relay and finale resume at the next unanswered stop. Other activities retain completions only. When storage is unavailable, keep the tab open. Voice commands include "river journey", "activity two", "final crossing", "answer eight", "check answer", "next stop" and "new crossing".

### [Orchid Relay](https://computing.sg/world/#orchid-relay)

Get one shipment to the Singapore River by midnight. Choose **Begin with Baya**. Enter a whole number and select **Check answer**. Each solved stop grows an orchid in its realm and sends the result to the next guide. In the 3D world, tap a relay orchid to open the cargo log. The flower symbols in the log work without WebGL.

| Guide | What travels to the next stop |
| --- | --- |
| Baya | Count the shoots once per crate ID, even when a crate gets scanned twice. |
| Kopi | Trace the loop that doubles the crop each night. |
| Pip | Separate false alarms from confirmed sick plants. |
| Taro | Pack the tracking records, including any partial packet. |
| Nori | Compare per-packet travel time with a route that has a one-off setup cost. |
| Lux | Test the latest departure time that still meets the midnight deadline. |

Use **Cargo log** to resume, review the results or revisit an earlier stop. After the delivery, choose **New delivery** to change the data. The destinations cycle through Clarke Quay, Boat Quay and Marina Bay. For a class discussion, ask why the faster route can change even when the number of packets stays the same.

Voice controls accept “orchid relay”, “continue”, “answer twenty five”, “check answer”, “hint”, “next stop” and “cargo log”. Check the number before submitting it. The current delivery, unlocked flowers and stops needing review stay in this browser under `atlas-orchid-relay-v1`. Replaying a completed stop leaves the shipment intact. Existing badges, Signal Run and Lumi’s memory stay separate.

#### [Midnight Regatta](https://computing.sg/world/#orchid-relay/race/1)

Open **Midnight Regatta** from the cargo log to try Nori’s two routes with the same shipment. Predict which will win when each packet can carry one more record. Watch Sky wait during setup, then compare the times. Move the capacity slider to find the smallest value that meets the midnight deadline. Compare that value with the one below it to show why it works. The boats represent the time to send all packets in sequence. Reduced motion shows the result immediately.

Try [Clarke Quay](https://computing.sg/world/#orchid-relay/race/1), [Boat Quay](https://computing.sg/world/#orchid-relay/race/2) and [Marina Bay](https://computing.sg/world/#orchid-relay/race/3). Which changes of capacity leave the packet count unchanged? Voice commands include "river race", "Reef", "Sky", "continue", "capacity eight", "check capacity", "replay" and "cargo log". Each race is independent and leaves delivery progress untouched.

#### [Python Harbour](https://computing.sg/world/#orchid-relay/python)

After a race, select **Code your strategy**. Nori’s dispatcher tries capacities from 3 to 13. Repair its packet count, route choice and deadline check. Tap **Packets**, **Route** and **Deadline** to try alternative rules or edit the Python directly. **Run Python** tests the actual function against six shipments in the existing browser worker. The chart shows the reference journey times independently of your code. Tap a capacity to work out why a result differs. Try adding `print(c, p)` inside the loop and inspect a shipment to read the output.

The function takes the record count `n`, Reef minutes per packet `r`, Sky setup time `s`, Sky minutes per packet `k` and time left `t`. Return the first capacity that meets the deadline, or 0 when none works. Voice controls include "Python Harbour", "packets", "route", "deadline", "hint", "run Python" and "stop Python". Drafts stay in memory until reload. The guided race remains available without loading Python.

#### [Lantern Quay](https://computing.sg/world/#orchid-relay/search/1)

Compare two ways to find the first capacity that works. The loop in Python Harbour checks capacities in order from 3 to 13. In Lantern Quay, tap the middle of the remaining range, rounding down. If that capacity works, save it and check for a smaller one. If it fails, rule it and all smaller capacities out. An empty range ends the search. Return 0 if nothing worked.

Each shipment compares the number of capacity checks. Try [Short hop](https://computing.sg/world/#orchid-relay/search/5) and [Missed tide](https://computing.sg/world/#orchid-relay/search/6) to see why the winner depends on the input. **See the Python trace** runs a worked binary search in the browser on all six shipments. Compare each printed low, midpoint and high with the history table. Voice controls include "Lantern Quay", "lantern eight", "smaller", "larger", "undo", "show Python" and "run Python". Each shipment starts fresh when opened.

### [Classroom](https://computing.sg/world/#classroom)

Open Classroom on the World map or Knowledge map, or say “classroom”. All 22 topics have a 15-minute lesson. Use the [Python lesson](https://computing.sg/world/#classroom/python) or [Recursion lesson](https://computing.sg/world/#classroom/recursion) to start. The six trails can share topics.

1. Spend three minutes on the idea and example. Ask for a prediction.
2. Spend nine minutes on the three Signal Run checkpoints. Swap driver and explainer each time.
3. Use three minutes for an exit ticket. Have learners justify a result, compare it with the worked answer and change one detail.

Open **Share lesson & teacher notes** for the link and a downloadable plan with a sample round, clues and worked answers. Shared links identify the topic. Inputs can vary across rounds. Exit ticket text clears on leaving the lesson. Learners can download their own text before leaving and a separate practice report from Classroom. The report uses browser-local progress, excludes written responses and needs Lumi awake. It is a self-study record. Class sharing is optional and separate from the practice report.

On publication, the live smoke test also checks the distinct ComputingSG page destinations in the library and guides over HTTPS. It reports page failures in the Actions summary. This check runs after deployment and separately from the branch timer. It checks page availability, excluding fragment anchors and links inside the destination sites.

### [Signal Run](https://computing.sg/world/#signals)

Choose **Signal Run** in Missions, My passport or a related topic guide. Each signal has three checkpoints. Tap choices in order, or select every matching row when prompted. Tap a choice again to remove it. **Reset** clears your selection. **Check answer** gives feedback. Choose **Topic guide** for an explanation and related resources.

The first seven signals are listed below. Find the other 15 in Classroom or Signal Run.

| Signal | Classroom question |
| --- | --- |
| [Jade carousel](https://computing.sg/world/#signals/order/1) | Which crate is guaranteed to be in position after one bubble sort pass? |
| [Lost transmission](https://computing.sg/world/#signals/search/1) | Why does binary search probe the middle even when you can see the target? |
| [Dockside dispatch](https://computing.sg/world/#signals/structures/1) | How does removal order differ between a queue and a stack? |
| [Cloud canteen](https://computing.sg/world/#signals/sheets/1) | Which references should move when a formula is copied down? |
| [Star manifest](https://computing.sg/world/#signals/sql/1) | What happens to the ship right on the seat limit? |
| [Beacon relay](https://computing.sg/world/#signals/web/1) | Where does a browser request end and a response begin? |
| [Orchid observatory](https://computing.sg/world/#signals/ai/1) | Can high accuracy hide a model that misses every sick plant? |

Change the final number in a link to 2 or 3 to practise that checkpoint. Links identify the task. Practice data can vary by browser and round. The spreadsheet and SQL tasks use worked examples with predefined operations. Voice controls accept “signal run”, “signal three” on the list, “option two”, “check answer”, “hint”, “next stage” and “all signals”.

Lumi recommends retries first, then due reviews, unfinished signals and new topics. Solving with a hint or after a miss counts towards the 66 checkpoints and leaves a retry marker until you solve it independently. Once all three are clear, Lumi suggests one checkpoint after a day. A successful due review moves the interval to three days, then seven days. Early practice does not postpone a review. There are no notifications.

Progress, practice variants and due dates stay in this browser with Lumi’s memory. **Let Lumi rest** pauses tracking and opens practice mode. **Clear Lumi’s memory** clears these records along with Lumi’s stars. Realm badges are separate.

### [Six realm missions](https://computing.sg/world/#missions)

Choose **Missions** from the Parcel Moon or the passport. Each guide has a five-stage mission. Select **Mission** in the other realms to start or resume that guide’s journey. The original shorter activities are available under **Quick challenge**. The Parcel Moon still has its **Rescue** shortcut.

| Realm and guide | Mission | Try it with a class |
| --- | --- | --- |
| Parcel Moon · Baya | [Rescue the Orchid](https://computing.sg/world/#rescue) | [Trace a countdown](https://computing.sg/world/#practice/countdown/4/python) and explain the base case. |
| Glowcap Forest · Kopi | [Mooncake Express](https://computing.sg/world/#mission/glowcap-forest) | [Program the oven](https://computing.sg/world/#mission/glowcap-forest/3/1) and compare adding gifts before and after the loop. |
| Prism Peaks · Pip | [The Crystal Harvest](https://computing.sg/world/#mission/prism-peaks) | [Choose three neighbours](https://computing.sg/world/#mission/prism-peaks/2/1) by distance, then discuss majority votes and accuracy. |
| The Sunken Keep · Taro | [The Coral Watch](https://computing.sg/world/#mission/sunken-keep) | [Inspect four fictional messages](https://computing.sg/world/#mission/sunken-keep/3/1) using a Boolean rule. What could the rule miss? |
| Cloud Armada · Nori | [The Last Sky Ferry](https://computing.sg/world/#mission/cloud-armada) | [Find the fewest crossings](https://computing.sg/world/#mission/cloud-armada/2/1/python) and test an empty queue. |
| Starfall Spires · Lux | [The Starlight Trial](https://computing.sg/world/#mission/starfall-spires) | [Test both boundaries](https://computing.sg/world/#mission/starfall-spires/3/1) and explain why a middle value might miss a fault. |

Each new mission offers **Guided** controls and **Edit Python**. The Python task turns the same idea into a function and checks it against several inputs. The two exercises involving a median supply a helper named `middle` that returns the middle of five values when sorted. The examples are teaching checks, so passing them does not establish correctness for all possible inputs.

The five new badges track completed stages on this browser under `atlas-expeditions-v1`. Select a stage or one of its four numbered cases to practise without changing mission progress. **Copy practice link** shares the realm, stage, case and mode. Drafts stay in memory while that mission is open. **Resume mission** returns to the next unfinished stage. Try the voice commands “all missions”, “Kopi mission”, “stage three”, “option two”, “check answer”, “edit Python”, “run Python”, “hint” and “next stage”. Use the same commands by typing them in Voice controls.

### Parcel Moon

[Rescue the Orchid](https://computing.sg/world/#rescue) is the five-stop Python trail’s final mission. Baya is stranded on the Parcel Moon. Fix the radio sequence, recharge the spacecraft, check the shield threshold, ignite the engines and make a recursive countdown reach zero. **Run tests** compares the current program with example cases. Ask Lumi for a clue or review the related topic and return through **Rescue**. Try “rescue”, “option three”, “run tests”, “next repair” and “launch” in the voice controls.

**Guided** offers three sequences for the first repair. The remaining four also accept short expressions using the displayed names, integers from 0 to 99, parentheses, addition, subtraction, multiplication and a single comparison. A bounded simulator checks these expressions locally. Passing the examples does not prove that a solution works for every input.

[Edit Python](https://computing.sg/world/#python) lets students rewrite the whole function. Try **Run Python** on the starter, inspect the first failing call, change one line and rerun with Ctrl+Enter or Command+Enter. The runner uses the Pyodide distribution hosted at [Better Computing](https://computing.sg/bettercomputing/) on demand in a disposable worker. It supports a teaching subset of Python with a single function, small integers, booleans, assignments, conditions, loops, recursion, print and the repair’s own actions. Imports and attribute access are excluded. The runner stops long computations after four seconds. **Guided** remains available without Pyodide. Switching modes keeps the current draft until the mission closes.

The mission saves the repair number and pilot badge under `atlas-rescue-v1` in this browser. It never saves typed code. Practising again starts at the radio and keeps the badge. Sound effects are opt-in. Reduced motion skips the animated flight, and a simple illustrated ship is available without WebGL.

### Practise a single repair

Select any system below the ship to practise without changing your rescue checkpoint or pilot badge. Choose the inputs, predict the result and run the program. The chosen case runs first, followed by the other checks. A passing solution unlocks a visual replay and a question to discuss. **New input** keeps the current solution. **Back to mission** returns to your last checkpoint. The separate **Practise again** command after launch restarts the full mission.

| Try in class | Ask before running |
| --- | --- |
| [Antenna with three scans](https://computing.sg/world/#practice/antenna/3) | What must come immediately before the SOS? |
| [Power with no spare cells](https://computing.sg/world/#practice/power/6,0) | Can this case distinguish addition from subtraction? |
| [Shield at the threshold](https://computing.sg/world/#practice/shield/8) | What changes when you replace `>` with `>=`? |
| [Engines with zero units](https://computing.sg/world/#practice/engines/0) | How many times will the loop run? |
| [Countdown from four in Python](https://computing.sg/world/#practice/countdown/4/python) | How many calls are made, including the base case? |

**Copy practice link** includes only the selected system, numbers and editor mode. Answers, drafts, badge and test results stay out of the URL. Try the voice commands “practise countdown”, “new input” and “back to mission”. In the radio exercise, choose one to three scans. Power accepts 0–12 per input, shield 0–16 and engines and countdown 0–8. The replay illustrates the expected behaviour for the chosen case after the checks pass.

New visitors can select [Start here](https://computing.sg/world/#start) for a narrated two-minute walkthrough with English captions, chapter shortcuts and a transcript. The video loads on demand. **Open the five-stop trail** leads directly to Algorithms, Python basics, Decisions, Loops and Recursion. Opening this route leaves a previously saved custom trail in browser storage until the learner edits a trail.

[Trace recursion](https://computing.sg/world/#trace) follows the walkthrough’s `count(3)` example. Predict the output, then press **Step** or **Play**. Each new call goes on top of the stack. A waiting call shows the addition it still has to do. At the base case, step back and forward to see where the first value comes from. Change the addition to 2, then try starting at 0. Use the left and right arrows outside the selectors, or try the voice commands “trace recursion”, “step”, “back” and “reset”. This is a simulation of the displayed Python function for six starting values and two increments. Predictions stay in the open activity and do not award quiz stars.

[Meet Lumi](https://computing.sg/world/#lumi), a firefly that travels with you. Tap Lumi in the scene or use the **Lumi** button. Choose a topic and select **Quiz me**. Try predicting the answer, ask for a clue if needed, then explain the result in your own words. Correct answers earn one star per topic. Revealing an answer on its own earns no star. Two hints are also available in each guide challenge and field mission. With voice controls open, try “companion”, “hint” or “option two”.

Lumi remembers solved topics, retry topics, the latest topic and its trail, and the rest setting in this browser under `atlas-lumi-v1`. A resumed shared trail leaves the saved custom trail alone until you edit the trail. If storage is blocked, progress lasts for the open page. On a shared device, choose **Clear Lumi’s memory** to remove this learning history separately from existing passport, reveal and saved trail data. **Let Lumi rest** hides the firefly and pauses its hints and tracking until you wake it.

[Enter Atlas](https://computing.sg/world/), [open the summary](https://computing.sg/world/dashboard.html) or [inspect the update history](https://github.com/computingsg/world/actions/workflows/monitor.yml). The public site uses the explicit list in [public-projects.json](public-projects.json). The historical catalog in `projects.json` remains available for local scans.

Select **Fly** to pilot a bumboat between six ports. Select **Follow** to bring the camera in close, or **Overview** to see all the ports. Tap a guide to fly there, or steer with WASD or the arrow keys. Press E to visit a nearby guide. Escape skips a teleport or leaves flight. Use Pause or your device's reduced motion setting to bypass the star tunnel. Without WebGL, the realm controls, guides, missions and resources remain available.

Open **Topics** to explore 22 connected concepts, or ask a guide to explain one and give an example. Each guide uses curated notes and offers self-checks. Add up to eight topics to a learning trail, reorder them and copy the link to share with a class. Try the [Python to recursion trail](https://computing.sg/world/#trail/steps,python,decisions,loops,recursion). Links contain topic names only. Progress stays in the browser. No sign-in is required.

Voice controls are optional. Select Voice, load TinyASR, then start speaking. Try “next realm”, “find Python”, “mission” or “option two”. Check the transcript before selecting Go. Speech recognition uses the [TinyASR WebAssembly engine and English model](https://github.com/dkaraush/tinyasr) downloaded from a pinned GitHub revision on request (about 36 MB). Audio is processed in the browser. Read-aloud uses an available local English voice. The app also supports text commands.

The source `atlas.html` includes Three.js r160 and its MIT licence, followed by Atlas UI, voice and 3D code. The Pages build inserts the selected project names and a search index of public page paths, titles and first headings. It publishes this as `index.html`. The source `index.html` is the public checks interface and becomes `dashboard.html` on Pages. Anyone with that URL can read the aggregate summary. The offline audit template named `dashboard.html` stays out of the Pages build. Newly selected projects appear in Starfall Spires until a custom entry is added.

To change the public selection, edit the JSON array of repository names and commit to `main`. Use public projects under `computingsg` only. A change to this repository or a manual run triggers a refresh. The automatic checks skip publication if all selected revisions and World itself are unchanged.

### Keeping checks within 15 minutes

The [World monitor timer](https://github.com/computingsg/world/actions/workflows/world-timer.yml) uses a dedicated GitHub environment named `world-monitor-timer` with a 13-minute wait rule. Leave it empty of secrets. It waits without occupying a runner or creating a Pages deployment. Each tick queues one successor on main before dispatching the dashboard. The two minutes of headroom allow for queueing and startup. A guard prevents rearming when the wait is shorter than 12 minutes. The timer has its own concurrency group and cannot delay a release.

Every dashboard run checks for an armed successor, including runs started by the timer. If the parent is still running, the check allows the handoff to finish. If there is no active timer, the check requests a replacement after a short delay. A 12-minute cooldown prevents a rapid restart loop if the environment rule is removed. The independent cron at minutes 07, 22, 37 and 52 UTC checks the same projects and can also restart a missing timer. Only the deployment job holds the Pages lock. It rechecks the source revisions before releasing a build. Browser checks and builds do not block new branch scans. When GitHub job history is available, the dashboard compares the actual branch scan completion times of up to five successful automatic dispatches among the latest 30 monitor runs. Manual refreshes, cron and pushes are excluded. GitHub may delay or drop scheduled events. To recover manually, verify the wait rule, then run **Public dashboard** on main with the checkbox cleared. This forces a fresh build and checks whether the timer needs restarting. To pause automatic checks, disable both workflows in Actions and cancel the remaining timer run. Re-enable both and run **Public dashboard** to resume.

The workflow reads public commits and downloads changed source snapshots. It rechecks the collection together for cross-project links. It skips deployment if the set of revisions is unchanged. If a project cannot be verified the previous published report stays in place. The publication job receives only the interface and aggregate JSON. Neither the local book folders nor the full findings reports are part of this workflow. The report date records its last rebuild. Only scheduled checks appear in the run history when no sources change.

To recover a failed update, inspect the failed step, correct any renamed or inaccessible repository in the list, then use **Actions → Public dashboard → Run workflow** on `main`. The Pages publishing source should remain GitHub Actions. No external API key is needed.

## Run a first check

Use Python 3.11 or newer and Node.js 22 or newer. From the repository root, run the following commands in an environment of your choice.

```sh
python -m pip install -r requirements.txt
python -m unittest discover -v
python inventory.py --latest --project h2book --out snapshot-h2.json
python audit.py --lock snapshot-h2.json --restore --repos repos-h2
python audit.py --scope sites --snapshot --lock snapshot-h2.json --repos repos-h2 --out run-h2
```

Open `run-h2/dashboard.html` in a browser. No server or spreadsheet software is required. For an offline test with local checkouts, point `--repos` at a parent containing one folder per GitHub Pages project, for example `repos/h2book/index.html`. Omit `--snapshot` and `--lock` when reading a full local checkout.

## Choose the inputs

| Task | Command |
| --- | --- |
| Local books only | `python audit.py --scope books --out run-books` |
| Local sites only | `python audit.py --scope sites --repos repos --out run-sites` |
| Build the pinned public inventory | `python inventory.py` |
| Download the selected files into an empty directory | `python audit.py --restore --repos repos` |
| Scan pinned sites and local books together | `python audit.py --snapshot --repos repos --out run` |
| Render a saved report again | `python audit.py --render run/report.json --out run-copy` |
| Compare the next book release | `python audit.py --scope books --baseline run-books/report.json --out run-next --gate` |

The default book parent is the current user's Downloads folder. Override it with `--books PATH`. Put published PDFs directly under `SGComputing`, `G0CPBook`, `G3CPBook` and `H2CPBook`. The selector in `sources.py` also accepts the two standalone manuscript names ending in `-Standalone.docx`. It includes current print variants and covers, excludes filenames ending in `old.pdf`, and keeps only the 2027 syllabus among the 9569 reference PDFs. Keep student records outside these folders.

The catalog in `projects.json` records 50 public ComputingSG projects and the selected files used in the initial audit. It excludes this checker. Each project has its own source revision. Add another project under the same account with its default-branch revision and selected text paths. Use `python inventory.py --latest --out snapshot-next.json` to refresh the existing list. This adds eligible source files up to 500,000 bytes, so selection counts can grow. To scan fewer projects, repeat `--project NAME`. Use a fresh destination for a new edition. Restore refuses to overwrite a differing file. It verifies Git blob IDs and uses only public GitHub endpoints. API limits, missing commits or transient network failures can interrupt downloads. Rerun the same restore to reuse verified files.

The private release archive includes a ready-made snapshot and report. The public repository contains the tools and catalog only. Keep generated files out of commits. Dashboard and CSV exports contain filenames and short evidence strings.

## Optional browser checks

Install Playwright in the project and obtain Chromium once. Set `CHROME_BIN` if using an existing compatible headless shell. Use only with reviewed local projects. A page can execute JavaScript during these checks.

```sh
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
python audit.py --snapshot --browser --out run-browser
```

Use the full project set for browser checks. The harness serves local text files from an intercepted test origin, blocks other HTTP requests and checks the H2 chapter 5 recursion controls. It investigates unresolved HTML fragments by looking for generated elements, activity dialogs, scene transitions and distinct page responses. A distinct response is weaker evidence than a matching element. Inspect `browser.json` for details and `static.json` for the original findings. The harness does not test every answer, offline asset, keyboard path or remote dependency.

`node test_dashboard.cjs baseline/dashboard.html` exercises the initial complete release dashboard, including the expected 18 ICAIC references, six views, CSV download, subject filtering, pagination and mobile overflow. It is a baseline acceptance test. Update fixture expectations when the underlying reference issues change.

## Interpreting results

- **Error** identifies a concrete discrepancy in the supplied sources. Inspect redirects and any generated site before declaring a URL broken in production.
- **Review** calls for editorial or technical judgement. Examples include missing page language and scripts with unexpected syntax.
- **Info** documents a limitation or intended exception, such as an explicitly faulty notebook exercise.
- **Changes** compares stable finding fingerprints and SHA-256 file hashes. Edits that move a line can look like a removal and an addition. Missing inputs are unverified. Use matching scan options and scope when comparing two runs.

With `--gate`, exit code 1 indicates new errors, missing sources or lower check counts. Without a baseline, all errors count. Inspect reduced counters before accepting a narrower release. A clean exit cannot establish pedagogical correctness. The default is to write results without failing on findings.

## Data contract

`report.json` uses version 1. Arrays have the same field names in the corresponding CSV exports. Paths are relative to the collection. PDF pages are one-based physical positions. In HUAT reference checks, the evidence may also cite a printed folio.

| Object | Fields and meaning |
| --- | --- |
| collections | Collection name maps to source, total inventoried files, inventory completeness and optional Git revision returned by the tree endpoint. |
| resources | collection, path, role, sha256, pages, topics. Topics map to numbered text units. A web page or manuscript uses unit 1. |
| outcomes | book, id, syllabus, objectives, index. The last three fields locate a syllabus page, chapter objective pages and revision index pages. |
| issues | id, collection, path, rule, severity, location, evidence, fix, state. IDs include location and evidence. |
| stats | Counters for completed checks, unsupported cells, and links left unchecked. Counters overlap and must not be summed into an accuracy score. |
| missing, browser, delta | Unavailable inputs, optional interactive evidence and optional changes since the baseline. |

`topics.json` holds editable keyword groups. Topic mentions are discovery aids. The H2 crosswalk separately reads explicit codes from pages 6–13 of the 2027 syllabus and expands ranges within a single section. Test a new edition before trusting these layout-specific rules.

## Scope and maintenance

### Learning pathways maintenance

- The student app in `atlas.html` builds the plan in `practiceSources`, `practiceState` and `practicePlan`. Match the 66 checkpoints and 30 mission stages to the 53 skill codes with `togetherCode`. Each new skill needs two foundations, a worked example, a recall item and an application item.
- Keep the shared schedule in `retentionSchedule` aligned across `atlas.html` and `teacher.html`. The teacher view covers retention, support, switches, recovery and group comparisons. Private practice does not write shared evidence.
- `world-smoke.cjs` exercises the pathways in `adaptiveCheck` and `testAssignments` with simulated dates. For each release check both **Quality checks** and **Public dashboard**, including **verify-live**, for the matching commit in [Actions](https://github.com/computingsg/world/actions). A successful build alone does not verify production.
- Future evaluation should compare subsequent independent checks by skill and interval. Do not infer effectiveness from practice completion alone.


- Book checks depend on the current heading, font and mark badge conventions. G0, G3 and H2 item pairing and HUAT reference checks have different scopes. DOCX extraction covers main-body text only. No OCR or visual print approval is performed.
- The checker parses Python, selected notebook cells, JavaScript and data files. Only the three hand-reviewed H2 files with the expected SHA-256 digests are executed. A change to one of them requires inspection and a deliberate update to `verify.py`. Notebook magics and non-Python code are skipped.
- The 2027 specimen reader verifies item structure, keys, marks, selected displayed answers and classifier arithmetic. Legacy IJAIO files use another format. The engine cannot establish empirical provenance or validate every answer explanation.
- A site inventory checks names and case for referenced assets. It does not prove that every image renders or that the deployed host has identical contents. External URLs remain unchecked.
- The workflow definition runs unit tests on pushes to main and pull requests. Its manual input accepts one public project from the catalog. It uses read-only repository permissions and never pushes changes. If workflow installation is unavailable, use the local commands above.

### Singapore New Year celebration

Keep [ComputingSG World](https://computing.sg/world/) visible. The countdown starts automatically at 23:59:50 Singapore time on 31 December 2026 using the device clock. Fireworks start at midnight. Late arrivals join the current second. Only **Replay countdown** appears on the home page once the fireworks finish at 00:00:10 on 1 January 2027. The [direct link](https://computing.sg/world/#countdown) opens the replay screen only after that time.

A tap, click or keypress on the page prepares the sound silently. If a browser blocks playback, interact during the show to join at the current second. Mute stays in effect for replay until you unmute or reload. Fireworks appear above your current realm, with Parcel Moon artwork when the 3D scene is unavailable. Remove the `nyLaunch` div in atlas.html to retire the home button while preserving the direct link.
