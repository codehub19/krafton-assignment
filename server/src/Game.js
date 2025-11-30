class Game {
    constructor() {
        this.players = {};
        this.coins = [];
        this.width = 800;
        this.height = 600;
        this.status = 'WAITING'; // WAITING, PLAYING
        this.lastCoinSpawn = Date.now();
        this.coinSpawnInterval = 3000; // 3 seconds
        this.playerSpeed = 5;
        this.playerSize = 20;
        this.coinSize = 10;

        // Start game loop
        setInterval(() => this.update(), 50); // 20 TPS
    }

    addPlayer(name) {
        const id = Math.random().toString(36).substr(2, 9);
        const color = '#' + Math.floor(Math.random() * 16777215).toString(16);
        this.players[id] = {
            id,
            name: name || `Player ${id.substr(0, 4)}`,
            x: Math.random() * (this.width - this.playerSize),
            y: Math.random() * (this.height - this.playerSize),
            color,
            score: 0,
            inputs: { up: false, down: false, left: false, right: false }
        };

        if (Object.keys(this.players).length >= 2 && this.status === 'WAITING') {
            this.status = 'PLAYING';
            console.log('Game Started!');
        }

        return id;
    }

    removePlayer(id) {
        delete this.players[id];
        if (Object.keys(this.players).length < 2) {
            this.status = 'WAITING';
        }
    }

    handleInput(id, input) {
        if (this.players[id]) {
            this.players[id].inputs = input;
        }
    }

    update() {
        if (this.status !== 'PLAYING') return;

        // Update players
        for (const id in this.players) {
            const p = this.players[id];
            if (p.inputs.up) p.y = Math.max(0, p.y - this.playerSpeed);
            if (p.inputs.down) p.y = Math.min(this.height - this.playerSize, p.y + this.playerSpeed);
            if (p.inputs.left) p.x = Math.max(0, p.x - this.playerSpeed);
            if (p.inputs.right) p.x = Math.min(this.width - this.playerSize, p.x + this.playerSpeed);

            // Check collision with coins
            this.checkCoinCollisions(p);
        }

        // Spawn coins
        if (Date.now() - this.lastCoinSpawn > this.coinSpawnInterval) {
            this.spawnCoin();
            this.lastCoinSpawn = Date.now();
        }
    }

    spawnCoin() {
        this.coins.push({
            id: Math.random().toString(36).substr(2, 9),
            x: Math.random() * (this.width - this.coinSize),
            y: Math.random() * (this.height - this.coinSize)
        });
    }

    checkCoinCollisions(player) {
        for (let i = this.coins.length - 1; i >= 0; i--) {
            const coin = this.coins[i];
            if (
                player.x < coin.x + this.coinSize &&
                player.x + this.playerSize > coin.x &&
                player.y < coin.y + this.coinSize &&
                player.y + this.playerSize > coin.y
            ) {
                // Collision detected
                player.score += 1;
                this.coins.splice(i, 1);
            }
        }
    }

    getState() {
        return {
            players: this.players,
            coins: this.coins,
            status: this.status
        };
    }
}

module.exports = Game;
