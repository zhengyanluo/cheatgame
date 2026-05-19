/**
 * Nim Game Frontend
 * Canvas drawing and game interaction
 */

class NimGameUI {
    constructor() {
        this.gameId = null;
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.gameState = null;
        this.selectedPile = null;
        this.animatingStones = [];
        
        this.initEventListeners();
        this.setupCanvasSize();
        window.addEventListener('resize', () => this.setupCanvasSize());
    }

    setupCanvasSize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }

    initEventListeners() {
        // Setup phase
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());

        // Game phase
        document.getElementById('moveBtn').addEventListener('click', () => this.submitMove());
        document.getElementById('pileSelect').addEventListener('change', (e) => {
            this.selectedPile = e.target.value ? parseInt(e.target.value) : null;
            this.updateMoveButtonState();
        });
        document.getElementById('stoneCount').addEventListener('input', () => this.updateMoveButtonState());
        
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));

        // End phase
        document.getElementById('restartBtn').addEventListener('click', () => this.restartGame());
        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
    }

    showPhase(phaseName) {
        document.querySelectorAll('.phase-section').forEach(el => el.classList.remove('active'));
        document.getElementById(`${phaseName}Phase`).classList.add('active');
    }

    async startGame() {
        const hostFirst = document.querySelector('input[name="hostFirst"]:checked').value === 'true';
        const betAmount = parseInt(document.getElementById('betAmount').value);

        const response = await fetch('/api/game/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ host_first: hostFirst, bet_amount: betAmount })
        });

        const data = await response.json();
        if (data.success) {
            this.gameId = data.game_id;
            this.gameState = data.state;
            this.showPhase('game');
            this.updateGameUI();
            this.animationLoop();
        } else {
            this.showMessage(data.message, 'error');
        }
    }

    updateGameUI() {
        document.getElementById('currentPlayer').textContent = this.gameState.current_player;
        document.getElementById('hostBalance').textContent = this.gameState.host_balance;
        document.getElementById('guestBalance').textContent = this.gameState.guest_balance;
        document.getElementById('xorValue').textContent = this.gameState.xor_value;

        // Update pile select options available stones
        const pileSelect = document.getElementById('pileSelect');
        const stoneCount = document.getElementById('stoneCount');
        if (this.selectedPile !== null && this.gameState.piles[this.selectedPile] > 0) {
            stoneCount.max = this.gameState.piles[this.selectedPile];
        }
    }

    updateMoveButtonState() {
        const moveBtn = document.getElementById('moveBtn');
        const pileSelect = document.getElementById('pileSelect');
        const stoneCount = document.getElementById('stoneCount');

        if (this.selectedPile === null) {
            moveBtn.disabled = true;
            return;
        }

        const count = parseInt(stoneCount.value);
        const pileStones = this.gameState.piles[this.selectedPile];
        moveBtn.disabled = count < 1 || count > pileStones;
    }

    async submitMove() {
        if (this.selectedPile === null) {
            this.showMessage('请选择一个堆', 'error');
            return;
        }

        const takeCount = parseInt(document.getElementById('stoneCount').value);
        const response = await fetch(`/api/game/${this.gameId}/move`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                pile_index: this.selectedPile,
                take_count: takeCount
            })
        });

        const data = await response.json();
        this.gameState = data.state;

        if (data.success) {
            this.showMessage(`${this.gameState.current_player === 'Host' ? 'Guest' : 'Host'} 移除了 ${takeCount} 个石头`, 'success');
            
            // Animate stone removal
            this.animateStoneRemoval(this.selectedPile, takeCount);
            
            // Reset controls
            document.getElementById('pileSelect').value = '';
            document.getElementById('stoneCount').value = '1';
            this.selectedPile = null;
            this.updateMoveButtonState();

            if (data.game_over) {
                setTimeout(() => this.endGame(), 1000);
            } else {
                this.updateGameUI();
            }
        } else {
            this.showMessage(data.message, 'error');
        }
    }

    handleCanvasClick(event) {
        if (this.gameState.game_over) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        // Check which pile was clicked
        const pileWidth = this.canvas.width / 3;
        for (let i = 0; i < 3; i++) {
            const pileX = (i + 0.5) * pileWidth;
            const pileY = this.canvas.height / 2;
            const distance = Math.sqrt((x - pileX) ** 2 + (y - pileY) ** 2);

            // Click radius for pile
            if (distance < 60) {
                document.getElementById('pileSelect').value = i;
                this.selectedPile = i;
                this.updateMoveButtonState();
                document.getElementById('stoneCount').focus();
                break;
            }
        }
    }

    animateStoneRemoval(pileIndex, count) {
        const pileWidth = this.canvas.width / 3;
        const pileX = (pileIndex + 0.5) * pileWidth;
        const pileY = this.canvas.height / 2;

        for (let i = 0; i < count; i++) {
            const stone = {
                x: pileX + (Math.random() - 0.5) * 40,
                y: pileY,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 3 - 2,
                life: 1,
                radius: 8
            };
            this.animatingStones.push(stone);
        }
    }

    updateAnimatingStones() {
        this.animatingStones = this.animatingStones.filter(stone => {
            stone.x += stone.vx;
            stone.y += stone.vy;
            stone.vy += 0.1; // gravity
            stone.life -= 0.02;
            return stone.life > 0;
        });
    }

    drawGame() {
        // Clear canvas
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        if (!this.gameState) return;

        const piles = this.gameState.piles;
        const pileWidth = this.canvas.width / 3;
        const pileLabels = ['A', 'B', 'C'];

        // Draw each pile
        for (let i = 0; i < 3; i++) {
            this.drawPile(i, piles[i], pileWidth);
        }

        // Draw animating stones
        this.drawAnimatingStones();

        // Draw UI overlay
        this.drawUIOverlay();
    }

    drawPile(index, stoneCount, pileWidth) {
        const pileX = (index + 0.5) * pileWidth;
        const pileY = this.canvas.height / 2;
        const label = ['A', 'B', 'C'][index];

        // Draw pile label
        this.ctx.fillStyle = '#6366f1';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, pileX, pileY - 120);

        // Draw pile border (circle)
        this.ctx.strokeStyle = this.selectedPile === index ? '#ec4899' : '#d1d5db';
        this.ctx.lineWidth = this.selectedPile === index ? 3 : 2;
        this.ctx.beginPath();
        this.ctx.arc(pileX, pileY, 70, 0, Math.PI * 2);
        this.ctx.stroke();

        // Draw stones in the pile
        const radius = 8;
        const spacing = 18;
        const cols = Math.ceil(Math.sqrt(stoneCount));
        const rows = Math.ceil(stoneCount / cols);

        this.ctx.fillStyle = '#ec4899';
        for (let i = 0; i < stoneCount; i++) {
            const row = Math.floor(i / cols);
            const col = i % cols;
            const x = pileX - (cols - 1) * spacing / 2 + col * spacing;
            const y = pileY - (rows - 1) * spacing / 2 + row * spacing;

            this.ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
            this.ctx.strokeStyle = '#be185d';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(x - radius, y - radius, radius * 2, radius * 2);
        }

        // Draw stone count
        this.ctx.fillStyle = '#1f2937';
        this.ctx.font = 'bold 28px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(stoneCount, pileX, pileY + 100);
    }

    drawAnimatingStones() {
        this.animatingStones.forEach(stone => {
            this.ctx.fillStyle = `rgba(236, 72, 153, ${stone.life})`;
            this.ctx.fillRect(
                stone.x - stone.radius,
                stone.y - stone.radius,
                stone.radius * 2,
                stone.radius * 2
            );
        });
    }

    drawUIOverlay() {
        if (this.selectedPile !== null) {
            const pileWidth = this.canvas.width / 3;
            const pileX = (this.selectedPile + 0.5) * pileWidth;
            const pileY = this.canvas.height / 2;

            // Draw glow effect
            this.ctx.shadowColor = 'rgba(236, 72, 153, 0.5)';
            this.ctx.shadowBlur = 20;
            this.ctx.strokeStyle = '#ec4899';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.arc(pileX, pileY, 75, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.shadowColor = 'transparent';
        }
    }

    animationLoop() {
        this.updateAnimatingStones();
        this.drawGame();

        if (!this.gameState || !this.gameState.game_over) {
            requestAnimationFrame(() => this.animationLoop());
        }
    }

    async endGame() {
        this.updateGameUI();
        
        const winner = this.gameState.winner;
        const winMessage = winner === 'Host' ? 'Host 赢了!' : 'Guest 赢了!';
        const emoji = winner === 'Host' ? '🎉' : '🎊';

        document.getElementById('endTitle').textContent = `${emoji} ${winMessage}`;
        document.getElementById('endHostBalance').textContent = this.gameState.host_balance;
        document.getElementById('endGuestBalance').textContent = this.gameState.guest_balance;
        
        this.showPhase('end');
    }

    async restartGame() {
        const response = await fetch(`/api/game/${this.gameId}/reset`, {
            method: 'POST'
        });

        const data = await response.json();
        if (data.success) {
            this.gameState = data.state;
            this.showPhase('game');
            this.selectedPile = null;
            this.animatingStones = [];
            document.getElementById('pileSelect').value = '';
            document.getElementById('stoneCount').value = '1';
            this.updateGameUI();
            this.animationLoop();
        }
    }

    newGame() {
        this.gameId = null;
        this.gameState = null;
        this.selectedPile = null;
        this.animatingStones = [];
        document.getElementById('pileSelect').value = '';
        document.getElementById('stoneCount').value = '1';
        this.showPhase('setup');
    }

    showMessage(text, type = 'info') {
        const box = document.getElementById('messageBox');
        box.textContent = text;
        box.className = `message-box ${type}`;
        
        setTimeout(() => {
            box.className = 'message-box';
        }, 3000);
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.gameUI = new NimGameUI();
});
