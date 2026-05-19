# Nim Game (Host vs Guest)

## Rules
- 3 piles of stones: A, B, C.
- Two players: Host and Guest.
- Each turn, a player removes at least 1 stone from exactly one pile.
- The player who removes the last stone wins.

## Betting System
- Both players start with `100` credits.
- Before the game starts, input one bet amount for the round.
- Bet must be an integer between `1` and the lower balance of both players.
- After the game:
	- Winner gains the bet amount.
	- Loser loses the bet amount.
- The program prints final balances at the end.

## Initial pile generation (based on turn order)
- If Host goes first: `A ^ B ^ C != 0`.
- If Host goes second: `A ^ B ^ C == 0`.

## Run
From this folder:

```bash
python nim_game.py
```
