"""
Nim Game Web Application
Flask backend with REST API
"""

from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
from nim_logic import NimGame
import os
import secrets

app = Flask(__name__)
app.secret_key = secrets.token_hex(32)
CORS(app)

# Store active games (in production, use database or Redis)
games = {}


@app.route('/')
def index():
    """Serve the main game page."""
    return render_template('index.html')


@app.route('/api/game/create', methods=['POST'])
def create_game():
    """Create a new game and store it."""
    data = request.json
    host_first = data.get('host_first', True)
    bet_amount = int(data.get('bet_amount', 10))
    
    # Validate bet amount
    if bet_amount < 1 or bet_amount > 100:
        return jsonify({"success": False, "message": "Invalid bet amount"}), 400
    
    # Create game
    game = NimGame(host_first=host_first, bet_amount=bet_amount)
    game_id = secrets.token_hex(8)
    games[game_id] = game
    
    return jsonify({
        "success": True,
        "game_id": game_id,
        "state": game.get_state()
    })


@app.route('/api/game/<game_id>/status', methods=['GET'])
def get_game_status(game_id):
    """Get current game state."""
    if game_id not in games:
        return jsonify({"success": False, "message": "Game not found"}), 404
    
    game = games[game_id]
    return jsonify({
        "success": True,
        "state": game.get_state()
    })


@app.route('/api/game/<game_id>/move', methods=['POST'])
def make_move(game_id):
    """Submit a move."""
    if game_id not in games:
        return jsonify({"success": False, "message": "Game not found"}), 404
    
    data = request.json
    pile_index = int(data.get('pile_index', -1))
    take_count = int(data.get('take_count', 0))
    
    game = games[game_id]
    result = game.make_move(pile_index, take_count)
    result["state"] = game.get_state()
    
    return jsonify(result)


@app.route('/api/game/<game_id>/reset', methods=['POST'])
def reset_game(game_id):
    """Start a new game with same settings."""
    if game_id not in games:
        return jsonify({"success": False, "message": "Game not found"}), 404
    
    old_game = games[game_id]
    new_game = NimGame(
        host_first=old_game.host_first,
        bet_amount=old_game.bet_amount
    )
    new_game.host_balance = old_game.host_balance
    new_game.guest_balance = old_game.guest_balance
    
    games[game_id] = new_game
    
    return jsonify({
        "success": True,
        "state": new_game.get_state()
    })


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for deployment."""
    return jsonify({"status": "healthy"})


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=False)
