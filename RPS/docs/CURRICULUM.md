# Curriculum: Build a Rock-Paper-Scissors Bot

**Audience:** UK Key Stage 2, Years 3–6 (ages 7–11)  
**Structure:** Six progressive missions  
**Suggested duration:** 45–70 minutes per mission  
**Approach:** Build, play, inspect evidence, improve and test again.

## Curriculum intent

Children use a familiar game to explore how computer programs make decisions. They begin with rules and random choices, then build bots that react to earlier moves, identify patterns and make predictions. The final mission uses repeated simulations to compare strategies and improve a bot using evidence.

The sequence introduces probability and statistics gradually. Children first experience chance, then collect data, compare frequencies, make predictions and interpret rates. Predictions are presented as estimates rather than certainties. Reinforcement learning is not a required concept.

## Mission overview

| Mission | Title | Main ideas | Suggested time |
|---|---|---|---:|
| 1 | Meet the Game | Rules, moves, wins, losses, draws | 45 min |
| 2 | Your First Bot | Algorithms, randomness, equally likely choices | 50 min |
| 3 | Become a Strategist | Conditions, IF/THEN, counter-moves, priority | 55 min |
| 4 | Spot the Pattern | History, tallying, frequency, sequences | 55 min |
| 5 | Predict the Opponent | Prediction, evidence, accuracy, uncertainty | 60 min |
| 6 | Bot Championship | Simulations, rates, comparisons, iteration | 70 min |

## Mission 1: Meet the Game

**Big question:** How can three simple choices make a game?

**Learning objectives**
- Name the three moves and explain which move beats each other move.
- Identify a win, a loss and a draw.
- Explain why both players need to make a choice before the result is known.
- Record a short sequence of rounds accurately.

**Child-friendly explanation**

Rock, Paper and Scissors follow a small set of rules. Rock beats Scissors, Scissors beats Paper, and Paper beats Rock. When both players choose the same move, nobody wins that round. A game bot follows instructions to choose a move for itself.

**Activities**
- Play human-versus-human rounds and explain each outcome.
- Sort move cards by what each one beats.
- Record wins, losses and draws across ten rounds.
- Replay the recorded match and check the outcomes.

**Bot-building challenges**
- *Rule Referee:* Given two moves, identify the winner or draw. Success means correctly resolving all nine possible pairings.
- *First Bot Match:* Set up two players and record the score. Success means the score matches the recorded outcomes.

**Hints and feedback**

Use the circle: Rock beats Scissors, Scissors beats Paper, Paper beats Rock. Matching moves are draws. Feedback should prompt the learner to compare the two moves and identify the winning relationship rather than simply reveal the answer.

**Success criteria**
- I can explain all three winning relationships.
- I can recognise a draw.
- I can record a match without mixing up the score.

**Extension**
Investigate whether longer matches always have a different winner from shorter matches. Explain why knowing the rules does not tell us what an opponent will choose.

## Mission 2: Your First Bot

**Big question:** Can a bot make a fair choice without being told which move to pick?

**Learning objectives**
- Describe an algorithm as a set of steps.
- Build a bot that selects from all three moves.
- Explain randomness as a choice that is not deliberately following a fixed pattern.
- Use probability language such as likely, unlikely and equally likely.

**Child-friendly explanation**

A random bot does not always choose the same move. It makes a random choice from rock, paper and scissors. If each choice has the same chance, each move is equally likely in one turn. That does not mean the bot must use each move exactly the same number of times in a short game.

**Activities**
- Act out a random-choice algorithm using three equally sized move cards.
- Build a Random Explorer bot.
- Run 10, 30 and 100 choices and tally each move.
- Compare the tallies and discuss why random results can look uneven.

**Bot-building challenges**
- *Random Explorer:* The bot can choose any of the three moves without a fixed sequence.
- *Fair Choice Check:* Collect at least 30 choices and compare the counts without assuming a small difference proves an error.

**Hints and feedback**

A random bot can choose Rock twice in a row. Random does not mean taking turns equally. More trials can give a clearer picture, but they do not promise perfectly equal counts.

**Success criteria**
- I can describe the steps my random bot follows.
- I can explain why one move may appear more often in a short test.
- I can compare observed results with an expectation.

**Extension**
Change the weights so one move is more likely. Estimate how many times each move might appear in 60 equally likely choices. Discuss why a random bot can still lose several rounds in a row.

## Mission 3: Become a Strategist

**Big question:** Can a bot use an IF rule to respond to an opponent?

**Learning objectives**
- Use a condition to make a decision.
- Explain an IF/THEN rule.
- Build a bot that responds to an opponent's previous move.
- Explain how priority and weight can influence a decision.

**Child-friendly explanation**

A condition is a question the bot checks. For example: IF the opponent's last move was Rock, THEN choose Paper. The bot can check several rules. When more than one strategy gives an answer, priority and weight help decide which advice matters most.

**Activities**
- Write three IF/THEN cards for all three opponent moves.
- Play against a partner and respond to their previous move.
- Build a Quick Counter bot.
- Add a fixed-preference component and adjust priority or weight.

**Bot-building challenges**
- *Quick Counter:* Create one rule for each possible previous opponent move.
- *Strategy Mix:* Combine a fixed preference with a history rule and tune their influence.

**Hints and feedback**

Paper beats Rock, so Paper is the response to a previous Rock. The bot sees earlier moves, not the move the opponent is choosing now. High priority does not automatically make a strategy clever; it must be tested.

**Success criteria**
- I can write and test an IF/THEN rule.
- I can build a bot that responds to a previous move.
- I can explain how two components influence a final choice.

**Extension**
Add a rule for an opponent who repeats the same move twice. Test which rule is used when more than one condition could match. Find an opponent that makes Quick Counter unreliable.

## Mission 4: Spot the Pattern

**Big question:** What can an opponent's previous moves tell us?

**Learning objectives**
- Collect and organise move-history data.
- Count how often each move appears.
- Identify a repeated sequence and a most frequent move.
- Explain why a past pattern does not guarantee the next move.

**Child-friendly explanation**

A bot can look back at earlier moves. It can count how many times the opponent used Rock, Paper and Scissors. It can also look for a sequence that happened before. These clues may help the bot make a prediction, but people can always change what they do next.

**Activities**
- Play 15 rounds and record every opponent move in order.
- Create a frequency table and identify the most common move.
- Find a repeated two-move sequence and record what happened next.
- Build a Frequency Scout or Pattern Spotter bot.

**Bot-building challenges**
- *Frequency Scout:* Count recent opponent moves and counter the most frequent move.
- *Pattern Spotter:* Find a repeated two-move sequence and counter its recorded continuation. Fall back safely when there is not enough history.

**Hints and feedback**

Use tallies to compare frequency. Keep the order of moves when looking for a sequence; a frequency table does not show order. If two moves are equally common, there may not be one clear most frequent move.

**Success criteria**
- I can build a frequency table from move history.
- I can identify a repeated sequence.
- I can explain why past behaviour does not prove what happens next.

**Extension**
Compare the full-history frequency with the most recent five moves. Try a longer pattern. Design an opponent that changes its pattern after several rounds.

## Mission 5: Predict the Opponent

**Big question:** How can a bot make a prediction and check whether it was right?

**Learning objectives**
- Use move history to predict a next move.
- Choose a counter-move based on that prediction.
- Measure prediction accuracy across repeated rounds.
- Explain why a reasonable prediction can still be wrong.

**Child-friendly explanation**

A prediction is an educated guess based on clues. Your bot might notice that an opponent often chooses Scissors after Rock. It can predict Scissors and choose Rock to beat it. The prediction will not always be right, so the bot should check its results and be ready to change its strategy.

**Activities**
- Study a sequence where one move often follows another.
- Record a prediction before revealing the next move.
- Count correct predictions and total predictions.
- Change the predictor or history window and test again.

**Bot-building challenges**
- *Next-Move Predictor:* Return both a predicted opponent move and a counter-move when enough evidence exists.
- *Improve the Evidence:* Compare whole-history and recent-window prediction rates.

**Hints and feedback**

Look at what happened after the opponent's previous move in earlier rounds. Counter predicted Rock with Paper, Paper with Scissors, and Scissors with Rock. Prediction accuracy is correct predictions divided by all predictions; do not count rounds where no prediction was made.

**Success criteria**
- I can explain the evidence behind a prediction.
- I can choose the correct counter-move for a predicted move.
- I can calculate and interpret prediction accuracy.
- I can describe a limitation of my prediction method.

**Extension**
Add a fallback for little history. Compare a frequency predictor with a move-transition predictor. Create an opponent that changes its behaviour after three rounds.

## Mission 6: Bot Championship

**Big question:** Which strategy works best against which opponent, and how do we know?

**Learning objectives**
- Run repeated matches against different baseline opponents.
- Compare win, loss and draw rates.
- Interpret move frequencies and prediction accuracy.
- Make one evidence-based change and test a new version.
- Explain why no strategy is guaranteed to win against every opponent.

**Child-friendly explanation**

A championship is an experiment as well as a competition. A bot might beat one opponent but struggle against another. Run several matches, look at the results and decide what to improve. Save the old version before making a change so you can compare fairly.

**Activities**
- Test a bot against Random, Cycle, Last-Move Counter and Frequency opponents.
- Run at least 20 matches per opponent.
- Compare wins, losses, draws, move frequencies and prediction accuracy.
- Save Version 1, change one component, save Version 2 and repeat the same tests.
- Present the evidence and explain the results.

**Bot-building challenges**
- *Championship Entry:* Build a bot with at least two strategy components and save its configuration.
- *Evidence-Based Upgrade:* Identify one weakness, change one part and run the same tests.
- *Strategy Report:* Explain which opponents the bot performed well against and what should be tried next.

**Hints and feedback**

Compare the same number of matches for each bot. Change one strategy at a time. A high win rate in a small test may be due to chance. A bot that wins against one opponent may lose against another style.

**Success criteria**
- I can run simulations against more than one baseline bot.
- I can compare win, loss and draw rates.
- I can use move frequencies or prediction accuracy to explain a result.
- I can compare two saved versions and explain a change.
- I can describe why one test does not prove a strategy is always best.

**Extension**
Create a round-robin tournament with three or more student bots. Explore how sample size affects comparisons. Build a bot that detects when an opponent changes behaviour. Write a strategy guide explaining which opponents suit different bots.

## Differentiation across Years 3–6

| Year | Suggested emphasis |
|---|---|
| Year 3 | Physical move cards, visual rules, short matches, tally marks and spoken explanations. |
| Year 4 | Longer records, frequency tables, simple IF/THEN rules and basic comparisons. |
| Year 5 | Recent-history windows, sequence patterns, rates and controlled comparisons. |
| Year 6 | Weights and priorities, prediction accuracy, sample size, version comparisons and experiment limitations. |

## Assessment approach

Assessment should focus on the learner's reasoning and iteration, not just match wins. Useful evidence includes move-outcome references, bot configurations, ordered histories, frequency tables, prediction logs, simulation reports and explanations of a strategy change.

## Curriculum data

The frontend-friendly structured version of this curriculum is `curriculum/curriculum.json`. It includes all six missions with learning objectives, explanations, practical activities, bot-building challenges, hints, feedback, success criteria, extension tasks, year adaptations and assessment evidence.
