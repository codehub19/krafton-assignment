const express = require('express');
const http = require('http');
const path = require('path');
const NetworkManager = require('./NetworkManager');
const Game = require('./Game');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Serve static files from client directory
app.use(express.static(path.join(__dirname, '../../client')));

// Initialize Game and Network Manager
const game = new Game();
const networkManager = new NetworkManager(server, game);

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
