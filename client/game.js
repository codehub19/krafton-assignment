const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusDiv = document.getElementById('status');
const leaderboardList = document.getElementById('leaderboard-list');
const loginModal = document.getElementById('login-modal');
const joinBtn = document.getElementById('join-btn');
const nameInput = document.getElementById('player-name-input');

let ws = null;
let myId = null;
let myName = "";
let gameState = null;
let stateBuffer = [];
const RENDER_DELAY = 100; // ms to buffer for interpolation

// Input state
const inputs = {
    up: false,
    down: false,
    left: false,
    right: false
};

// Login Handling
joinBtn.addEventListener('click', joinGame);
nameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') joinGame();
});

function joinGame() {
    const name = nameInput.value.trim();
    if (name) {
        myName = name;
        loginModal.classList.add('hidden');
        connectWebSocket();
    } else {
        alert("Please enter a name!");
    }
}

function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${protocol}://${window.location.host}`);

    ws.onopen = () => {
        statusDiv.innerText = 'Connected. Waiting for game...';
        ws.send(JSON.stringify({ type: 'join', name: myName }));
    };

    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === 'init') {
            myId = data.id;
            statusDiv.innerText = `Connected as ${myName}. Waiting for opponent...`;
        } else if (data.type === 'state') {
            // Buffer the state
            stateBuffer.push(data);
            // Keep buffer size manageable
            if (stateBuffer.length > 20) {
                stateBuffer.shift();
            }
        }
    };

    ws.onclose = () => {
        statusDiv.innerText = 'Disconnected from server.';
        loginModal.classList.remove('hidden'); // Show login again on disconnect
    };
}

// Input handling
window.addEventListener('keydown', (e) => {
    updateInput(e.key, true);
});

window.addEventListener('keyup', (e) => {
    updateInput(e.key, false);
});

function updateInput(key, isPressed) {
    let changed = false;
    if (key === 'ArrowUp' || key === 'w') { inputs.up = isPressed; changed = true; }
    if (key === 'ArrowDown' || key === 's') { inputs.down = isPressed; changed = true; }
    if (key === 'ArrowLeft' || key === 'a') { inputs.left = isPressed; changed = true; }
    if (key === 'ArrowRight' || key === 'd') { inputs.right = isPressed; changed = true; }

    if (changed && myId && ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', input: inputs }));
    }
}

// Game Loop
function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

function update() {
    // Client-side prediction could go here
}

function render() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (stateBuffer.length < 2) return;

    const latestState = stateBuffer[stateBuffer.length - 1];
    const renderTime = latestState.timestamp - RENDER_DELAY;

    // Find two states surrounding renderTime
    let p0 = stateBuffer[0];
    let p1 = stateBuffer[1];

    for (let i = 1; i < stateBuffer.length; i++) {
        if (stateBuffer[i].timestamp > renderTime) {
            p1 = stateBuffer[i];
            p0 = stateBuffer[i - 1];
            break;
        }
    }

    if (renderTime > p1.timestamp) {
        p0 = p1;
    }

    // Interpolate
    const t0 = p0.timestamp;
    const t1 = p1.timestamp;
    const alpha = (renderTime - t0) / (t1 - t0);
    const clampedAlpha = Math.max(0, Math.min(1, isNaN(alpha) ? 0 : alpha));

    // Render Players
    const players0 = p0.state.players;
    const players1 = p1.state.players;
    const playerIds = new Set([...Object.keys(players0), ...Object.keys(players1)]);

    for (const id of playerIds) {
        const pl0 = players0[id];
        const pl1 = players1[id];

        if (!pl0 || !pl1) continue;

        const x = pl0.x + (pl1.x - pl0.x) * clampedAlpha;
        const y = pl0.y + (pl1.y - pl0.y) * clampedAlpha;

        ctx.fillStyle = pl1.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = pl1.color;
        ctx.fillRect(x, y, 20, 20);
        ctx.shadowBlur = 0;

        // Draw Name
        ctx.fillStyle = 'white';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(pl1.name || 'Unknown', x + 10, y - 8);
    }

    // Render Coins
    const coins = p1.state.coins;
    ctx.fillStyle = 'gold';
    ctx.shadowBlur = 15;
    ctx.shadowColor = 'gold';
    for (const coin of coins) {
        ctx.beginPath();
        ctx.arc(coin.x + 5, coin.y + 5, 5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Update UI
    if (p1.state.status === 'WAITING') {
        statusDiv.innerText = 'Waiting for opponent...';
    } else {
        statusDiv.innerText = 'Playing!';
    }

    updateLeaderboard(players1);
}

function updateLeaderboard(players) {
    // Convert players object to array and sort by score descending
    const sortedPlayers = Object.values(players).sort((a, b) => b.score - a.score);

    leaderboardList.innerHTML = '';
    sortedPlayers.forEach(p => {
        const div = document.createElement('div');
        div.className = 'player-entry';
        if (p.id === myId) div.classList.add('current-player');

        const nameSpan = document.createElement('span');
        nameSpan.className = 'player-name';
        nameSpan.innerText = p.name || 'Unknown';

        const scoreSpan = document.createElement('span');
        scoreSpan.className = 'player-score';
        scoreSpan.innerText = `${p.score} pts`;

        div.appendChild(nameSpan);
        div.appendChild(scoreSpan);
        leaderboardList.appendChild(div);
    });
}

gameLoop();
