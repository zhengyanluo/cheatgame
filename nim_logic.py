"""
Nim Game Logic Module
Supports Host vs Guest with betting system
"""

import random
from typing import Tuple, List, Dict

MIN_STONES = 1
MAX_STONES = 15
PILE_LABELS = ["A", "B", "C"]
INITIAL_BALANCE = 100


class NimGame:
    def __init__(self, host_first: bool, bet_amount: int = 10):
        """Initialize a Nim game."""
        self.host_first = host_first
        self.bet_amount = bet_amount
        self.piles = self._generate_piles()
        self.current_player = "Host" if host_first else "Guest"
        self.host_balance = INITIAL_BALANCE
        self.guest_balance = INITIAL_BALANCE
        self.game_over = False
        self.winner = None
        self.move_history = []
        
    def _generate_piles(self) -> List[int]:
        """
        Generate 3 piles satisfying XOR condition:
        - host_first=True  => xor != 0
        - host_first=False => xor == 0
        """
        while True:
            a = random.randint(MIN_STONES, MAX_STONES)
            b = random.randint(MIN_STONES, MAX_STONES)
            
            if self.host_first:
                c = random.randint(MIN_STONES, MAX_STONES)
                if (a ^ b ^ c) != 0:
                    return [a, b, c]
            else:
                c = a ^ b
                if MIN_STONES <= c <= MAX_STONES:
                    return [a, b, c]
    
    def get_state(self) -> Dict:
        """Return current game state."""
        return {
            "piles": self.piles,
            "current_player": self.current_player,
            "host_balance": self.host_balance,
            "guest_balance": self.guest_balance,
            "game_over": self.game_over,
            "winner": self.winner,
            "move_history": self.move_history,
            "xor_value": self.piles[0] ^ self.piles[1] ^ self.piles[2],
        }
    
    def make_move(self, pile_index: int, take_count: int) -> Dict:
        """
        Make a move and return result.
        Returns dict with success status and message.
        """
        if self.game_over:
            return {"success": False, "message": "Game is already over"}
        
        if not (0 <= pile_index < 3):
            return {"success": False, "message": "Invalid pile index"}
        
        if self.piles[pile_index] == 0:
            return {"success": False, "message": "That pile is empty"}
        
        if take_count < 1 or take_count > self.piles[pile_index]:
            return {"success": False, "message": f"Invalid stone count. Pile has {self.piles[pile_index]} stones"}
        
        # Execute move
        self.piles[pile_index] -= take_count
        self.move_history.append({
            "player": self.current_player,
            "pile": PILE_LABELS[pile_index],
            "count": take_count,
            "piles_after": self.piles.copy()
        })
        
        # Check if game is over
        if sum(self.piles) == 0:
            self.game_over = True
            self.winner = self.current_player
            self._settle_bet()
            return {
                "success": True,
                "message": f"{self.current_player} wins!",
                "game_over": True,
                "winner": self.winner
            }
        
        # Switch player
        self.current_player = "Guest" if self.current_player == "Host" else "Host"
        
        return {
            "success": True,
            "message": f"Move accepted. {self.current_player}'s turn",
            "game_over": False
        }
    
    def _settle_bet(self):
        """Apply bet settlement."""
        if self.winner == "Host":
            self.host_balance += self.bet_amount
            self.guest_balance -= self.bet_amount
        else:
            self.guest_balance += self.bet_amount
            self.host_balance -= self.bet_amount
    
    def is_valid_move(self, pile_index: int, take_count: int) -> bool:
        """Check if a move is valid."""
        if not (0 <= pile_index < 3):
            return False
        if self.piles[pile_index] == 0:
            return False
        if take_count < 1 or take_count > self.piles[pile_index]:
            return False
        return True
