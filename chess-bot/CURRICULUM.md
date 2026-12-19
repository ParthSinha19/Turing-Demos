# Chess Bot Creator — Curriculum (UK Years 3–6)

**Audience:** Years 3–6 (approximately ages 7–11)  
**Prerequisites:** None. Pupils do not need to know chess notation, chess strategy or Python before starting.  
**Learning journey:** understand the board → choose a simple strategy → attack and defend → arrange visual rules → write Python rules → compare bots.

Every mission contains an executable or reproducible practical demonstration. Teachers can run the examples on the existing Arena and Workshop, while the position and code examples can also be used in a teacher-led demonstration.

## Teaching conventions

- Start with the board visible and explain the goal in ordinary language before using terms such as *rank*, *file*, *legal move* or *UCI*.
- Let pupils click and explore. The engine highlights legal moves and remains responsible for deciding whether a move is allowed.
- A bot is a set of instructions, not a person. It does not “know” what a good move is unless its rules or search have been designed to evaluate it.
- A bot may lose even when its code is working correctly. Ask pupils to inspect the move and improve one rule rather than treating every loss as a failure.
- Use `white` and `black` as board-side names. The colour of a piece is not a description of the pupil.

---

## Mission 1 — Meet the Chessboard

**Level:** Foundations  
**Suggested time:** 25–35 minutes

### Learning objectives

Pupils will recognise the six chess pieces, understand that each piece has its own movement pattern, identify a square using its board label, and distinguish a legal move from an impossible move.

### Practical demonstration: move a pawn, then a knight

**Starting position:** Select **New Game** so the normal chess starting position is shown. White pieces begin at the bottom of the board.

1. Point to a pawn in front of the white pieces. Explain that pawns normally move forward one square. On its first move, a pawn may move forward two empty squares.
2. Find the pawn on **e2**. Explain the label: letters a–h name the columns, and numbers 1–8 name the rows. The square is where the e-column and row 2 meet.
3. Click the pawn on e2. Look at the highlighted destinations. Click **e4** to move it two squares forward.
4. Find the knight on **g1**. Click it and observe its L-shaped destinations: two squares in one direction and one square sideways. A knight may jump over other pieces.
5. Ask the pupil to move the knight to one of the highlighted squares. Undo the move and try a different legal destination.

**What the pupil should do:** click a piece first, inspect the highlighted choices, and select one of those choices. Say the piece name and describe its movement aloud.

**What the pupil should NOT do:** drag a pawn backwards, move a rook diagonally, move a piece through another piece, or assume every highlighted destination is a capture. Pawns capture diagonally, not straight ahead.

### Why this works

The board is made of 64 squares. Each piece has a movement rule. The green/red highlights are generated from the same legal-move rules used by the chess engine, so a highlighted move is a move the game will accept. The knight is the only piece that can jump over intervening pieces.

### Activities

- Make a “piece movement museum”: pupils take turns naming a piece and demonstrating one legal move.
- Ask pupils to predict the destinations before clicking a piece, then compare their prediction with the highlights.
- Introduce check as “the king is under attack and must be made safe”. Do not require pupils to memorise notation.

### Hints

- “Can the piece travel in a straight line, diagonally, or in an L shape?”
- “Are there any pieces blocking the path?”
- “Did the game highlight the square?”

### Challenge

Find one legal move for each of the six piece types. Explain why a knight can jump but a bishop cannot.

### Assessment

The pupil can identify at least four piece types, select a highlighted legal move, and explain one illegal move in their own words.

### Independent repeat

Start a new game. Without help, choose a pawn and a knight, inspect their highlighted moves, and make one legal move with each. Tell a partner how you checked that the moves were allowed.

### Extension

Introduce the terms *file* (a lettered column), *rank* (a numbered row), and *square name*. Ask pupils to read the label of three squares on the board.

---

## Mission 2 — Build Your First Bot

**Level:** Basic Bot Workshop  
**Suggested time:** 30–40 minutes

### Learning objectives

Pupils will understand that a bot chooses from legal moves, create a bot without writing code, select a simple strategy, and describe how a setting changes its choices.

### Practical demonstration: make a random bot, then give it a plan

1. Open **Workshop** and choose the **Basic / Assisted** level (the UI agent should map this to `ChessBotBots.BasicBot`).
2. Select **Random legal move**. Explain that “random” does not mean “anything on the board”: the bot must still choose a move from the legal-move list.
3. Save the bot and open the Arena. Choose **My Bot** as the opponent and start a new game.
4. Watch the bot choose a move. Ask the pupil to point to the piece and destination it selected.
5. Return to the Workshop. Turn off Random legal move and enable **Prefer captures** and **Move toward the centre**. Save the revised bot.
6. Play again. When a capture is available, observe whether the bot prefers a capture. When there is no capture, observe whether it tries to improve its position toward the centre.

**What the pupil should do:** change one setting at a time, save after changing it, and compare the bot’s choices before and after the change.

**What the pupil should NOT do:** expect the bot to invent a move, assume a strategy guarantees a win, or switch on every setting before observing what each one does.

### Strategy cards and child-friendly explanations

| Setting | What it tells the bot |
|---|---|
| Random legal move | “Choose any move the chess rules allow.” |
| Prefer captures | “When I can take an opponent’s piece, give that move extra points.” |
| Protect valuable pieces | “Try not to leave my queen, rook or another piece where it can be taken.” |
| Prioritise the centre | “Prefer moving toward the middle squares, where pieces can influence more of the board.” |

These settings are preferences, not promises. A bot may still choose another move when its other rules give that move a higher score.

### Worked example

Imagine the bot has three legal moves: one captures a pawn, one moves a knight toward the centre, and one moves a rook to the edge. With **Prefer captures** switched on, the capture receives a bonus. If no capture exists, **Prioritise the centre** can make the knight move more attractive. The bot then returns the highest-scoring legal move.

### Why this works

The chess engine supplies all the legal moves. The bot only ranks those choices using the pupil’s settings. This keeps chess rules separate from the bot’s strategy and makes a bot built with settings compatible with bots written using blocks or Python.

### Activities

- Compare Random Bot and Basic Bot over several short games.
- Ask pupils to predict which setting will affect the next move.
- Keep a simple “strategy diary”: setting changed, move observed, what happened.

### Hints

- “What do you want the bot to try first?”
- “Did you change just one setting?”
- “Was the move legal even if it was not the move you expected?”

### Challenge

Create two bots with different personalities: one that prefers captures and one that protects valuable pieces. Predict which one will perform better in a short match, then test the prediction.

### Assessment

The pupil can name one setting, explain what it encourages, and show that the bot always chooses a legal move.

### Independent repeat

Create a new bot without copying the teacher’s settings. Choose at least two strategies, save it, play a game, and explain one move it made.

### Extension

Ask pupils to explain why a random legal-move bot is a useful starting point but is unlikely to plan several moves ahead.

---

## Mission 3 — Learn to Defend and Attack

**Level:** Basic strategy and threat awareness  
**Suggested time:** 35–45 minutes

### Learning objectives

Pupils will identify a threatened piece, distinguish a safe capture from an unsafe capture, recognise that pieces can protect one another, and add defensive preferences to a bot.

### Practical demonstration: rescue a rook

Use this teaching position (the service can load it as a FEN for the demonstration):

```text
8/4r1k1/8/8/4R3/8/5PPP/6K1 w - - 0 1
```

The white rook is on e4 and the black rook is on e7. The black rook has a clear path down the e-file and is attacking the white rook. White is to move.

1. Show the position and point to the white rook on e4. Explain that the black rook is looking down the same column.
2. Click the white rook. Inspect its legal destinations.
3. Compare moving to **d4** with staying on e4. The move to d4 takes the rook off the attacked column.
4. Choose the move e4–d4. Ask: “Can the black rook now travel straight to d4?” It cannot; the rooks are no longer on the same row or column.
5. Undo the move and inspect another possible destination. Discuss whether that square is attacked.
6. In the Basic Bot settings, enable **Protect valuable pieces** and **Avoid attacked squares**. Test the bot again.

**What the pupil should do:** check whether the piece is under threat before moving it, inspect whether its destination is attacked, and consider whether another friendly piece protects the destination.

**What the pupil should NOT do:** assume every capture is safe, move a threatened piece to another attacked square without checking, or believe that a piece is protected just because it is near another piece.

### Worked example: attack and defence

A capture can be tempting because it wins material, but the capturing piece may be taken straight back. A safe capture is a capture whose destination is not attacked by the opponent in the resulting position. A defended square is one that a friendly piece can protect. The engine provides these facts on each analysed legal move as `is_capture`, `is_safe`, `destination_attacked`, and `destination_protected`.

### Why this works

The bot looks one move beyond the proposed move to inspect whether the destination square is attacked. It also checks whether the moving piece was already threatened. Defence and attack become facts the bot can use when ranking legal moves, rather than guesses made from the piece’s name or value alone.

### Activities

- “Rescue or capture?”: show two candidate moves and ask which one saves a threatened piece.
- Ask pupils to find a capture and then look for the opponent’s possible reply.
- Compare the Basic Bot with protection settings switched on and off.

### Hints

- “What could the other side capture next?”
- “Can your piece move to a square that is not attacked?”
- “Which piece would be most expensive to lose?”

### Challenge

Find a position where the bot can capture a pawn but the capture is unsafe. Improve the bot so it prefers a safe capture instead.

### Assessment

The pupil can identify a threatened piece, explain why a destination is safer, and state why “capture whenever possible” is not a complete chess strategy.

### Independent repeat

Use a different game position. Find one threatened piece, choose a safe legal move for it, then enable the defensive settings and test whether the bot makes a similar choice.

### Extension

Introduce piece values as a simple comparison tool (pawn 1, knight/bishop 3, rook 5, queen 9). Explain that the values are teaching guides, not the official rules of chess.

---

## Mission 4 — Discover Block Programming

**Level:** Visual blocks  
**Suggested time:** 45–60 minutes

### Learning objectives

Pupils will understand a rule as “IF something is true, THEN do something”, build conditions using AND and OR, use ELSE for an alternative, repeat a strategy, and change rule priority or order.

### Practical demonstration: build a defend-first bot

1. Open the **Block Programming** level. Start with an empty Program workspace.
2. Add an **IF** block. Place an **AND** condition inside it.
3. Add `pieceUnderThreat` and `moveIsSafe` conditions inside AND. Explain that AND means both facts must be true.
4. In the THEN area, place the `moveToSafety` strategy block.
5. In the ELSE area, add a second IF block with an **OR** condition containing `moveIsCapture` and `givesCheck`. Explain that OR means either fact may be true.
6. In its THEN area, place a **REPEAT 2** block containing `preferSafeCaptures` and `preferChecks`. A repeat applies the strategy bonus twice; it does not make an illegal move or run forever.
7. In the final ELSE area, place `moveToCenter`.
8. Run **Test / Debug**. Read the trace: it tells how many legal moves matched each IF condition and which strategies affected their scores.
9. Change the block order or priority and test again. Compare the top-scoring move list.

**What the pupil should do:** connect every IF to a condition, put actions in THEN or ELSE, use AND when both facts must be true, use OR when either fact can be true, and keep REPEAT between one and five.

**What the pupil should NOT do:** leave a condition unconnected, use an unlimited loop, expect a block to bypass chess rules, or assume that adding more blocks always makes a better bot.

### Worked block example

```json
{
  "type": "program",
  "version": 1,
  "blocks": [
    {
      "type": "if",
      "condition": {
        "type": "and",
        "conditions": [
          { "type": "condition", "name": "pieceUnderThreat" },
          { "type": "condition", "name": "moveIsSafe" }
        ]
      },
      "then": [ { "type": "strategy", "strategy": "moveToSafety", "priority": 10 } ],
      "else": [
        {
          "type": "if",
          "condition": {
            "type": "or",
            "conditions": [
              { "type": "condition", "name": "moveIsCapture" },
              { "type": "condition", "name": "givesCheck" }
            ]
          },
          "then": [
            {
              "type": "repeat",
              "times": 2,
              "blocks": [
                { "type": "strategy", "strategy": "preferSafeCaptures" },
                { "type": "strategy", "strategy": "preferChecks" }
              ]
            }
          ],
          "else": [ { "type": "strategy", "strategy": "moveToCenter" } ]
        }
      ]
    }
  ]
}
```

### Why this works

The block program is an ordered list of rules. Conditions test the current position and a candidate legal move. Strategy blocks add scores to matching legal moves. A higher priority or repeated strategy adds a stronger preference. The final choice is still selected from the engine’s legal-move list.

### Activities

- Translate a spoken rule into blocks: “If my piece is in danger and the move is safe, move it away.”
- Swap AND for OR and predict which moves will match more often.
- Compare debug traces before and after changing priority.

### Hints

- “AND means both. OR means at least one.”
- “THEN is what happens when the condition is true; ELSE is the other path.”
- “REPEAT counts a small number of times. It is not a forever loop.”

### Challenge

Make a bot that rescues a threatened piece first, prefers safe captures second, and otherwise moves toward the centre. Explain why your rules are in that order.

### Assessment

The pupil can build an IF/THEN/ELSE rule, correctly use AND or OR, explain a REPEAT block, and read one line of the debug trace.

### Independent repeat

Clear the workspace and build a new three-rule program without copying the worked example. Test it on at least two positions and change one priority after observing the results.

### Extension

Add a `NOT` condition (where supported by the block editor) or experiment with the `materialAhead` condition. Discuss how a rule can be helpful in one position but unhelpful in another.

---

## Mission 5 — Write Your First Python Chess Bot

**Level:** Python  
**Suggested time:** 50–70 minutes

### Learning objectives

Pupils will recognise a Python function, read a list, use a `for` loop and an `if` condition, return a legal move, and interpret syntax or runtime feedback. No prior Python knowledge is assumed.

### Practical demonstration: choose a safe capture

1. Open **Python** in the Bot Workshop. Explain that the editor is a place to write instructions, just as the block workspace was a place to connect instructions.
2. Point to `def choose_move(position):`. Explain that `def` starts a function and `position` is the information about the current chess position.
3. Point to `position["legal_moves"]`. Explain that it is the list of moves the chess engine says are allowed.
4. Read the `for move in legal_moves:` line aloud: “Look at each legal move, one at a time.”
5. Read the IF condition: `move["is_capture"] and move["is_safe"]`. Explain that AND means both facts must be true.
6. Click **Run Test**. If the bot finds a safe capture, it returns that move. If the code has a spelling or indentation error, use the line number and message to fix it.
7. Add the fallback line `return legal_moves[0]["uci"]`. Explain that a bot needs a backup plan when no safe capture exists.
8. Save the bot and test it in a match.

**What the pupil should do:** keep the function name `choose_move`, use the provided `position` data, indent the lines inside the function and loop, and return a move from `legal_moves`.

**What the pupil should NOT do:** try to import modules, read or write files, access the internet, run operating-system commands, or return a move they invented. The restricted runner intentionally does not provide those abilities.

### Worked Python example

```python
def choose_move(position):
    legal_moves = position["legal_moves"]

    for move in legal_moves:
        if move["is_capture"] and move["is_safe"]:
            return move["uci"]

    for move in legal_moves:
        if move["is_safe"]:
            return move["uci"]

    return legal_moves[0]["uci"]
```

### Why this works

The function examines the legal moves one at a time. It first returns a safe capture if it finds one. If it does not, it looks for another safe move. The last line is a fallback. The engine checks the returned move again before playing it, so Python code cannot change chess rules.

### Activities

- Change the code to prefer centre squares after safe captures.
- Ask pupils to predict what happens if the fallback line is removed.
- Compare the Python bot with the equivalent block program.

### Hints

- “A list holds several items.”
- “A loop visits the items one at a time.”
- “Indentation shows which lines belong inside the function or loop.”
- “The move’s `uci` text is its short from-square to to-square label, such as `e2e4`.”

### Challenge

Complete the six progressively harder Python challenges in `backend/data/python_challenges.json`: return a legal move, find a capture, choose a safe capture, prefer the centre, rescue a threatened piece, then combine several rules in order.

### Assessment

The pupil can point out the function, loop, IF condition and return statement; fix one simple error; and explain how the bot avoids returning a move not listed as legal.

### Independent repeat

Start from the first challenge and write a new `choose_move(position)` function without copying the worked example. Run it, fix any feedback, and explain which rule is checked first.

### Extension

Write a small score for each move using `is_capture`, `is_safe`, `gives_check` and `piece_under_threat`. Explain the difference between “first matching rule” and “highest-scoring move”.

---

## Mission 6 — Chess Bot Championship

**Level:** Competition and reflection  
**Suggested time:** 45–60 minutes

### Learning objectives

Pupils will compare bots built in different ways, understand that bots can play one another through the same interface, read a match result, and improve a strategy using evidence.

### Practical demonstration: run a fair mini-tournament

1. Choose three opponents: **Random Bot**, **Strategic Bot** and **Minimax Bot**. Explain their differences: random chooses any legal move, strategic scores simple preferences, and minimax looks ahead and compares possible replies.
2. Add the pupil’s own bot (Basic, Blocks or Python) to the tournament list.
3. Run a round-robin tournament with two games for each pair. Swap colours between the two games so each bot gets a turn as White and Black.
4. Read the standings: games played, wins, draws, losses and points. A win is one point, a draw is half a point, and a loss is zero.
5. Open one match replay. Pause at a move that changed the result. Ask which rule or evaluation caused the choice.
6. Change exactly one bot rule. Run the same tournament settings again and compare the results.

**What the pupil should do:** test each bot under the same match settings, swap colours, read the game replay, and use match evidence to choose one improvement.

**What the pupil should NOT do:** compare a bot after one lucky game only, change many settings at once, or claim that the strongest bot always wins every game. Randomness and starting positions can affect results.

### Worked example

A pupil’s Bot A plays Bot B twice: once as White and once as Black. Bot A wins one game and draws one. Its score is 1.5 points from 2 games. The pupil checks the replay and notices that Bot A repeatedly moves a threatened rook to another attacked square. They add `moveIsSafe` to the rescue condition and run the same two games again.

### Why this works

Every bot receives the same position information and legal-move list. All bots return a move through the same interface, and the chess engine validates it. The match runner records moves and results. Swapping colours and repeating games gives a fairer comparison than watching a single game.

### Activities

- Hold a class tournament with named bot profiles.
- Ask each team to predict the standings before play begins.
- Replay one winning move and one losing move, then explain the difference.

### Hints

- “Did both bots play White and Black?”
- “What did the replay show just before the mistake?”
- “Which single rule could change that decision?”

### Challenge

Improve a bot so it wins or draws against Random Bot in a best-of-four series, then explain which change made the biggest difference.

### Assessment

The pupil can explain the three baseline opponents, read a score table, describe one move from a replay, and justify one bot improvement using evidence.

### Independent repeat

Create a fresh tournament with at least three bots, swap colours, record the points, inspect one replay, and make one evidence-based change to the pupil’s bot.

### Extension

Compare a depth-2 and depth-3 Minimax Bot. Discuss why looking further ahead can improve decisions but also requires more computation time.

---

## Progress and assessment guidance

A mission is complete when the pupil has demonstrated the practical task and can explain the key idea. The completion toggle in the existing UI can record that the teacher or pupil has completed the mission; it is not an automatic assessment of mastery.

Suggested evidence to retain:

- the bot profile or block program used;
- one example move and the explanation for it;
- one debug trace or Python error the pupil corrected;
- a tournament scorecard and the improvement made afterwards.

## Accessibility and differentiation

- Read instructions aloud and demonstrate one action at a time.
- Use piece symbols and colour highlights alongside piece names.
- Allow pupils to work with a partner: one pupil predicts, the other operates the board.
- For additional support, start with one strategy and one condition. For additional challenge, combine several strategies or increase the minimax depth within the configured time limit.
- Do not assess pupils on memorising square labels; assess whether they can use the labels to communicate a move.
