const WebSocket = require('ws');

class NetworkManager {
    constructor(server, game) {
        this.wss = new WebSocket.Server({ server });
        this.game = game;
        this.clients = new Map(); // ws -> playerId

        this.wss.on('connection', (ws) => {
            console.log('New client connected');

            // Handle incoming messages with simulated latency
            ws.on('message', (message) => {
                setTimeout(() => {
                    this.handleMessage(ws, message);
                }, 200); // 200ms simulated latency (inbound)
            });

            ws.on('close', () => {
                this.handleDisconnect(ws);
            });
        });

        // Start broadcasting game state
        setInterval(() => {
            this.broadcastState();
        }, 50); // 20 TPS
    }

    handleMessage(ws, message) {
        try {
            const data = JSON.parse(message);
            if (data.type === 'join') {
                const playerId = this.game.addPlayer(data.name);
                this.clients.set(ws, playerId);
                this.sendTo(ws, { type: 'init', id: playerId });
            } else if (data.type === 'input') {
                const playerId = this.clients.get(ws);
                if (playerId) {
                    this.game.handleInput(playerId, data.input);
                }
            }
        } catch (e) {
            console.error('Error handling message:', e);
        }
    }

    handleDisconnect(ws) {
        const playerId = this.clients.get(ws);
        if (playerId) {
            this.game.removePlayer(playerId);
            this.clients.delete(ws);
            console.log(`Player ${playerId} disconnected`);
        }
    }

    sendTo(ws, data) {
        // Simulate outbound latency
        setTimeout(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify(data));
            }
        }, 200);
    }

    broadcastState() {
        const state = this.game.getState();
        const data = JSON.stringify({ type: 'state', state, timestamp: Date.now() });

        for (const ws of this.clients.keys()) {
            this.sendTo(ws, JSON.parse(data)); // Re-parsing to avoid double stringify issues if sendTo expects obj, but here sendTo takes obj. Wait, sendTo takes obj and stringifies it.
            // Optimization: Stringify once, but sendTo adds latency per client. 
            // Actually, to simulate latency per client correctly, we should schedule the send.
            // If we stringify here, we pass the object to sendTo.
        }
    }
}

module.exports = NetworkManager;
