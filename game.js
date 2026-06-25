const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const scoreElement = document.getElementById("score");

const hudModeElement = document.getElementById("hud-mode");
const hudHighScoreElement = document.getElementById("hud-highscore");

const controlButtonsDiv = document.getElementById("control-buttons");
const btnRestartOut = document.getElementById("btn-restart-out");
const btnMenuOut = document.getElementById("btn-menu-out");

// KUNCI PERBAIKAN 1: Ambil referensi elemen link melayang HTML
const aboutGithubLink = document.getElementById("about-github-link");

const bubbleRadius = 20;
const colors = ["#ff4757", "#2ed573", "#1e90ff", "#ffa502"]; 

const cannonX = canvas.width / 2;
const cannonY = canvas.height - 30;
let score = 0;

const ROWS = 13; 
const COLS = 10; 
let grid = [];
let isGameOver = false;
let isGameWon = false;

let missCounter = 0;
let MAX_MISSES = 5; 
let START_ROWS = 3; 

let isCeilingShifted = false;
let popParticles = [];
let explodingBubbles = [];

let gameState = "MAIN_MENU"; 
let currentMode = "medium"; 

const buttons = {
    mainMenu: [
        { id: "start", text: "Start Game", x: canvas.width / 2 - 100, y: 180, w: 200, h: 45, color: "#1e90ff" },
        { id: "how_to", text: "How to Play", x: canvas.width / 2 - 100, y: 245, w: 200, h: 45, color: "#ffa502" },
        { id: "about", text: "About", x: canvas.width / 2 - 100, y: 310, w: 200, h: 45, color: "#747d8c" }
    ],
    difficulty: [
        { id: "easy", text: "Easy Mode", x: canvas.width / 2 - 100, y: 150, w: 200, h: 40, color: "#2ed573" },
        { id: "medium", text: "Medium Mode", x: canvas.width / 2 - 100, y: 205, w: 200, h: 40, color: "#ffa502" },
        { id: "hard", text: "Hard Mode", x: canvas.width / 2 - 100, y: 260, w: 200, h: 40, color: "#ff4757" },
        { id: "endless", text: "Endless Mode ♾️", x: canvas.width / 2 - 100, y: 315, w: 200, h: 40, color: "#9b59b6" },
        { id: "back", text: "Kembali", x: canvas.width / 2 - 100, y: 385, w: 200, h: 40, color: "#747d8c" }
    ],
    backOnly: { id: "back", text: "Kembali ke Menu", x: canvas.width / 2 - 100, y: 420, w: 200, h: 40, color: "#1e90ff" },
    endGame: [
        { id: "restart", text: "Restart", x: canvas.width / 2 - 110, y: canvas.height / 2 + 30, w: 100, h: 40, color: "#2ed573" },
        { id: "menu", text: "Main Menu", x: canvas.width / 2 + 10, y: canvas.height / 2 + 30, w: 100, h: 40, color: "#1e90ff" }
    ]
};

if (btnRestartOut) {
    btnRestartOut.addEventListener("click", () => {
        if (gameState === "PLAYING") {
            initGame(currentMode); 
        }
    });
}

if (btnMenuOut) {
    btnMenuOut.addEventListener("click", () => {
        if (gameState === "PLAYING") {
            gameState = "MAIN_MENU"; 
        }
    });
}

function getHighScore(level) {
    const key = "bubble_highscore_" + level;
    return parseInt(localStorage.getItem(key)) || 0;
}

function updateHighScore(level, currentScore) {
    const key = "bubble_highscore_" + level;
    const record = getHighScore(level);
    if (currentScore > record) {
        localStorage.setItem(key, currentScore);
        if (hudHighScoreElement) hudHighScoreElement.innerText = "HI-SCORE: " + currentScore;
    }
}

function getBubbleX(row, col) {
    let x = col * (bubbleRadius * 2) + bubbleRadius;
    let isRowOdd = (row % 2 === 1);
    if (isCeilingShifted) {
        isRowOdd = !isRowOdd;
    }
    if (isRowOdd) {
        x += bubbleRadius; 
    }
    return x;
}

function getAvailableColors() {
    let activeColors = new Set();
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let isRowOdd = (r % 2 === 1);
            if (isCeilingShifted) isRowOdd = !isRowOdd;
            if (isRowOdd && c === COLS - 1) continue;

            if (grid[r][c] && grid[r][c].active && grid[r][c].color) {
                activeColors.add(grid[r][c].color);
            }
        }
    }
    if (activeColors.size === 0) {
        return colors;
    }
    return Array.from(activeColors);
}

function getRandomAvailableColor() {
    let available = getAvailableColors();
    return available[Math.floor(Math.random() * available.length)];
}

function initGame(difficulty) {
    score = 0;
    scoreElement.innerText = score;
    isGameOver = false;
    isGameWon = false;
    missCounter = 0; 
    isCeilingShifted = false; 
    popParticles = [];
    explodingBubbles = [];
    grid = [];
    currentMode = difficulty; 

    if (difficulty === "easy") {
        MAX_MISSES = 6;     
        START_ROWS = 2;     
    } else if (difficulty === "medium") {
        MAX_MISSES = 4;     
        START_ROWS = 4;     
    } else if (difficulty === "hard") {
        MAX_MISSES = 3;     
        START_ROWS = 6;     
    } else if (difficulty === "endless") {
        MAX_MISSES = 5;     
        START_ROWS = 4;     
    }
    
    if (hudModeElement) hudModeElement.innerText = "MODE: " + difficulty.toUpperCase();
    if (hudHighScoreElement) hudHighScoreElement.innerText = "HI-SCORE: " + getHighScore(difficulty);

    for (let r = 0; r < ROWS; r++) {
        grid[r] = [];
        for (let c = 0; c < COLS; c++) {
            grid[r][c] = { x: 0, y: 0, color: null, active: false };
        }
    }

    for (let r = 0; r < START_ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let isRowOdd = (r % 2 === 1);
            if (isRowOdd && c === COLS - 1) continue;

            grid[r][c].color = colors[Math.floor(Math.random() * colors.length)];
            grid[r][c].active = true;
        }
    }
    recalculateGridPositions();
    resetPlayerBubble();
    
    gameState = "PLAYING"; 
}

function spawnNewWaves() {
    for (let r = 0; r < 3; r++) {
        for (let c = 0; c < COLS; c++) {
            let isRowOdd = (r % 2 === 1);
            if (isCeilingShifted) isRowOdd = !isRowOdd;
            if (isRowOdd && c === COLS - 1) {
                grid[r][c].active = false;
                grid[r][c].color = null;
                continue;
            }

            grid[r][c].color = colors[Math.floor(Math.random() * colors.length)];
            grid[r][c].active = true;
        }
    }
    recalculateGridPositions();
    resetPlayerBubble();
}

let playerBubble = {
    x: cannonX,
    y: cannonY,
    color: "#ffffff",
    nextColor: "#ffffff", 
    isShooting: false,
    dx: 0,
    dy: 0,
    speed: 10
};

let mouseX = canvas.width / 2;
let mouseY = 0;

canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    mouseX = e.clientX - rect.left;
    mouseY = e.clientY - rect.top;
});

canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    let clickX = e.clientX - rect.left;
    let clickY = e.clientY - rect.top;

    if (gameState === "MAIN_MENU") {
        for (let btn of buttons.mainMenu) {
            if (clickX >= btn.x && clickX <= btn.x + btn.w && clickY >= btn.y && clickY <= btn.y + btn.h) {
                if (btn.id === "start") gameState = "DIFFICULTY_MENU";
                else if (btn.id === "how_to") gameState = "HOW_TO_PLAY";
                else if (btn.id === "about") gameState = "ABOUT";
                return;
            }
        }
    }

    else if (gameState === "DIFFICULTY_MENU") {
        for (let btn of buttons.difficulty) {
            if (clickX >= btn.x && clickX <= btn.x + btn.w && clickY >= btn.y && clickY <= btn.y + btn.h) {
                if (btn.id === "back") gameState = "MAIN_MENU";
                else {
                    initGame(btn.id); 
                }
                return;
            }
        }
    }

    else if (gameState === "HOW_TO_PLAY" || gameState === "ABOUT") {
        let btn = buttons.backOnly;
        if (clickX >= btn.x && clickX <= btn.x + btn.w && clickY >= btn.y && clickY <= btn.y + btn.h) {
            gameState = "MAIN_MENU";
            return;
        }
    }

    else if (gameState === "PLAYING") {
        if (isGameOver || isGameWon) {
            for (let btn of buttons.endGame) {
                if (clickX >= btn.x && clickX <= btn.x + btn.w && clickY >= btn.y && clickY <= btn.y + btn.h) {
                    if (btn.id === "restart") {
                        initGame(currentMode); 
                    } else if (btn.id === "menu") {
                        gameState = "MAIN_MENU"; 
                    }
                    return;
                }
            }
            return;
        }

        if (!playerBubble.isShooting) {
            let angle = Math.atan2(mouseY - cannonY, mouseX - cannonX);
            playerBubble.dx = Math.cos(angle) * playerBubble.speed;
            playerBubble.dy = Math.sin(angle) * playerBubble.speed;
            playerBubble.isShooting = true;
        }
    }
});

window.addEventListener("keydown", (e) => {
    if (gameState === "PLAYING" && e.key.toLowerCase() === "z" && !playerBubble.isShooting && !isGameOver && !isGameWon) {
        let temp = playerBubble.color;
        playerBubble.color = playerBubble.nextColor;
        playerBubble.nextColor = temp;
    }
});

function triggerPopEffect(x, y, color) {
    explodingBubbles.push({ x: x, y: y, color: color, currentRadius: bubbleRadius });
    const particleCount = 12; 
    for (let i = 0; i < particleCount; i++) {
        let angle = (Math.PI * 2 / particleCount) * i + Math.random() * 0.5;
        let speed = 3 + Math.random() * 4;
        popParticles.push({
            x: x, y: y,
            dx: Math.cos(angle) * speed, dy: Math.sin(angle) * speed,
            radius: 2 + Math.random() * 4, color: color, alpha: 1, gravity: 0.2
        });
    }
}

function update() {
    if (gameState === "PLAYING") {
        if (!isGameOver && !isGameWon) {
            if (playerBubble.isShooting) {
                playerBubble.x += playerBubble.dx;
                playerBubble.y += playerBubble.dy;

                if (playerBubble.x - bubbleRadius < 0) {
                    playerBubble.x = bubbleRadius; 
                    playerBubble.dx = -playerBubble.dx;
                } else if (playerBubble.x + bubbleRadius > canvas.width) {
                    playerBubble.x = canvas.width - bubbleRadius; 
                    playerBubble.dx = -playerBubble.dx;
                }

                if (playerBubble.y - bubbleRadius <= 0) {
                    snapToGrid(playerBubble);
                } else {
                    let collided = false;
                    for (let r = 0; r < ROWS; r++) {
                        for (let c = 0; c < COLS; c++) {
                            let target = grid[r][c];
                            if (target.active) {
                                let dist = Math.hypot(target.x - playerBubble.x, target.y - playerBubble.y);
                                if (dist < bubbleRadius * 1.5) { 
                                    collided = true;
                                    break;
                                }
                            }
                        }
                        if (collided) break;
                    }
                    if (collided) snapToGrid(playerBubble);
                }
            }
        }

        for (let i = explodingBubbles.length - 1; i >= 0; i--) {
            explodingBubbles[i].currentRadius -= 2.5; 
            if (explodingBubbles[i].currentRadius <= 0) explodingBubbles.splice(i, 1);
        }

        for (let i = popParticles.length - 1; i >= 0; i--) {
            let p = popParticles[i];
            p.x += p.dx; p.y += p.dy; p.dy += p.gravity; p.alpha -= 0.05; 
            if (p.alpha <= 0) popParticles.splice(i, 1);
        }
    }

    draw();
    requestAnimationFrame(update);
}

function snapToGrid(bubble) {
    let closestRow = 0;
    let closestCol = 0;
    let minDistance = Infinity;

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            let isRowOdd = (r % 2 === 1);
            if (isCeilingShifted) isRowOdd = !isRowOdd;
            if (isRowOdd && c === COLS - 1) continue; 

            if (!grid[r][c].active) {
                let dist = Math.hypot(grid[r][c].x - bubble.x, grid[r][c].y - bubble.y);
                if (dist < minDistance) {
                    minDistance = dist;
                    closestRow = r;
                    closestCol = c;
                }
            }
        }
    }

    if (closestRow >= ROWS) closestRow = ROWS - 1;

    grid[closestRow][closestCol].color = bubble.color;
    grid[closestRow][closestCol].active = true;

    if (closestRow >= ROWS - 2) {
        isGameOver = true;
        updateHighScore(currentMode, score);
        return;
    }

    checkMatches(closestRow, closestCol, bubble.color);
    if (isGameOver) return;

    checkWinCondition();

    if (!isGameWon) {
        resetPlayerBubble();
    }
}

function getHexNeighbors(r, c) {
    let neighbors = [];
    neighbors.push([r, c - 1], [r, c + 1]);
    
    let isRowOdd = (r % 2 === 1);
    if (isCeilingShifted) isRowOdd = !isRowOdd;

    if (!isRowOdd) {
        neighbors.push([r - 1, c - 1], [r - 1, c]);
        neighbors.push([r + 1, c - 1], [r + 1, c]);
    } else {
        neighbors.push([r - 1, c], [r - 1, c + 1]);
        neighbors.push([r + 1, c], [r + 1, c + 1]);
    }
    return neighbors;
}

function checkMatches(startRow, startCol, matchColor) {
    let matches = [];
    let visited = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    let queue = [[startRow, startCol]];
    visited[startRow][startCol] = true;

    while (queue.length > 0) {
        let [r, c] = queue.shift();
        matches.push({r, c});

        let neighbors = getHexNeighbors(r, c);

        for (let [nr, nc] of neighbors) {
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                if (!visited[nr][nc] && grid[nr][nc].active && grid[nr][nc].color === matchColor) {
                    visited[nr][nc] = true;
                    queue.push([nr, nc]);
                }
            }
        }
    }

    if (matches.length >= 3) {
        matches.forEach(pos => {
            triggerPopEffect(grid[pos.r][pos.c].x, grid[pos.r][pos.c].y, grid[pos.r][pos.c].color);
            grid[pos.r][pos.c].active = false;
            grid[pos.r][pos.c].color = null;
            score += 10; 
        });
        scoreElement.innerText = score; 
        updateHighScore(currentMode, score);

        dropFloatingBubbles();
    } else {
        missCounter++;
        if (missCounter >= MAX_MISSES) {
            dropCeiling(); 
            missCounter = 0; 
        }
    }
}

function dropCeiling() {
    for (let r = ROWS - 1; r > 0; r--) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c].active = grid[r - 1][c].active;
            grid[r][c].color = grid[r - 1][c].color;

            if (grid[r][c].active && r >= ROWS - 2) {
                isGameOver = true;
                updateHighScore(currentMode, score);
            }
        }
    }

    isCeilingShifted = !isCeilingShifted;

    for (let c = 0; c < COLS; c++) {
        let isRow0Odd = isCeilingShifted; 
        if (isRow0Odd && c === COLS - 1) {
            grid[0][c].active = false;
            grid[0][c].color = null;
        } else {
            grid[0][c].active = true;
            grid[0][c].color = getRandomAvailableColor();
        }
    }
    recalculateGridPositions();
}

function recalculateGridPositions() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            grid[r][c].x = getBubbleX(r, c);
            grid[r][c].y = r * (bubbleRadius * 1.732) + bubbleRadius + 10;
        }
    }
}

function dropFloatingBubbles() {
    let connected = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    let queue = [];

    for (let c = 0; c < COLS; c++) {
        if (grid[0][c].active) {
            connected[0][c] = true;
            queue.push([0, c]);
        }
    }

    while (queue.length > 0) {
        let [r, c] = queue.shift();
        let neighbors = getHexNeighbors(r, c);
        for (let [nr, nc] of neighbors) {
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                if (!connected[nr][nc] && grid[nr][nc].active) {
                    connected[nr][nc] = true;
                    queue.push([nr, nc]);
                }
            }
        }
    }

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c].active && !connected[r][c]) {
                triggerPopEffect(grid[r][c].x, grid[r][c].y, grid[r][c].color);
                grid[r][c].active = false;
                grid[r][c].color = null;
                score += 20; 
            }
        }
    }
    scoreElement.innerText = score;
    updateHighScore(currentMode, score);
}

function checkWinCondition() {
    let activeBubbles = 0;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c].active) activeBubbles++;
        }
    }
    
    if (activeBubbles === 0) {
        if (currentMode === "endless") {
            spawnNewWaves();
        } else {
            isGameWon = true;
            updateHighScore(currentMode, score);
        }
    }
}

function resetPlayerBubble() {
    let available = getAvailableColors();
    
    playerBubble.x = cannonX;
    playerBubble.y = cannonY;
    
    if (available.includes(playerBubble.nextColor)) {
        playerBubble.color = playerBubble.nextColor;
    } else {
        playerBubble.color = available[Math.floor(Math.random() * available.length)];
    }
    
    playerBubble.nextColor = available[Math.floor(Math.random() * available.length)];
    playerBubble.isShooting = false;
}

function drawButton(btn) {
    ctx.fillStyle = btn.color;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(btn.text, btn.x + btn.w / 2, btn.y + btn.h / 2);
}

function drawMenuOverlay(titleText, titleColor) {
    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = titleColor;
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(titleText, canvas.width / 2, canvas.height / 2 - 50);

    ctx.fillStyle = "#ffffff";
    ctx.font = "18px Arial";
    ctx.fillText("Skor Kamu: " + score, canvas.width / 2, canvas.height / 2 - 10);

    let record = getHighScore(currentMode);
    ctx.fillStyle = "#ffa502";
    ctx.font = "bold 16px Arial";
    ctx.fillText("Skor Tertinggi (" + currentMode.toUpperCase() + "): " + record, canvas.width / 2, canvas.height / 2 + 15);

    for (let btn of buttons.endGame) {
        drawButton(btn);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // KUNCI PERBAIKAN 2: Manajemen visibilitas HUD, Tombol Bawah, dan Link GitHub Melayang
    if (gameState === "MAIN_MENU" || gameState === "DIFFICULTY_MENU" || gameState === "HOW_TO_PLAY" || gameState === "ABOUT") {
        if (hudModeElement) hudModeElement.style.visibility = "hidden";
        if (hudHighScoreElement) hudHighScoreElement.style.visibility = "hidden";
        if (controlButtonsDiv) controlButtonsDiv.style.display = "none";
    } else {
        if (hudModeElement) hudModeElement.style.visibility = "visible";
        if (hudHighScoreElement) hudHighScoreElement.style.visibility = "visible";
        if (controlButtonsDiv) controlButtonsDiv.style.display = "flex";
    }

    // Hanya tampilkan link GitHub melayang jika di menu ABOUT
    if (gameState === "ABOUT") {
        if (aboutGithubLink) aboutGithubLink.style.display = "block";
    } else {
        if (aboutGithubLink) aboutGithubLink.style.display = "none";
    }

    if (gameState === "MAIN_MENU") {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 32px Arial";
        ctx.textAlign = "center";
        ctx.fillText("BUBBLE SHOOTER", canvas.width / 2, 100);

        for (let btn of buttons.mainMenu) {
            drawButton(btn);
        }
    }

    else if (gameState === "DIFFICULTY_MENU") {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 26px Arial";
        ctx.textAlign = "center";
        ctx.fillText("PILIH KESULITAN", canvas.width / 2, 90);

        for (let btn of buttons.difficulty) {
            drawButton(btn);
            
            if (btn.id !== "back") {
                let rec = getHighScore(btn.id);
                ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
                ctx.font = "11px Arial";
                ctx.fillText("Record: " + rec, btn.x + btn.w / 2, btn.y + btn.h + 12);
            }
        }
    }

    else if (gameState === "HOW_TO_PLAY") {
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        
        ctx.font = "bold 26px Arial";
        ctx.fillText("CARA BERMAIN", canvas.width / 2, 80);

        ctx.font = "15px Arial";
        let lines = [
            "1. Arahkan kursor mouse untuk membidik.",
            "2. Klik Kiri untuk menembakkan balon.",
            "3. Cocokkan 3 balon atau lebih dengan warna",
            "   yang sama untuk meledakkannya.",
            "4. Tekan tombol 'Z' untuk menukar warna balon.",
            "5. Balon yang terputus dari langit-langit",
            "   akan rontok jatuh bebas.",
            "6. Jangan biarkan tumpukan balon menyentuh",
            "   garis batas bawah canvas!"
        ];
        
        for (let i = 0; i < lines.length; i++) {
            ctx.fillText(lines[i], canvas.width / 2, 140 + (i * 26));
        }

        drawButton(buttons.backOnly);
    }

    else if (gameState === "ABOUT") {
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";

        ctx.font = "bold 26px Arial";
        ctx.fillText("TENTANG GAME", canvas.width / 2, 85);

        // KUNCI PERBAIKAN 3: Menambahkan Teks Kredit Nama Developer
        ctx.font = "bold 15px Arial";
        ctx.fillStyle = "#2ed573";
        ctx.fillText("Developed by Abi Rafdi Rahmad", canvas.width / 2, 130);

        ctx.fillStyle = "#ffffff";
        ctx.font = "14px Arial";
        ctx.fillText("Game Engine: Vanilla JS & HTML5 Canvas", canvas.width / 2, 175);
        ctx.fillText("Fitur: LocalStorage HighScore per Level,", canvas.width / 2, 200);
        ctx.fillText("Ammo Filter System, & Endless Mode.", canvas.width / 2, 225);

        // Jarak kosong sengaja dikosongkan di y=245-275 karena diisi oleh tombol melayang GitHub HTML

        drawButton(buttons.backOnly);
    }

    else if (gameState === "PLAYING") {
        if (!isGameOver && !isGameWon) {
            ctx.beginPath();
            ctx.moveTo(cannonX, cannonY);
            ctx.lineTo(mouseX, mouseY);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                let bubble = grid[r][c];
                let isRowOdd = (r % 2 === 1);
                if (isCeilingShifted) isRowOdd = !isRowOdd;
                if (isRowOdd && c === COLS - 1) continue;

                if (bubble.active) {
                    ctx.beginPath();
                    ctx.arc(bubble.x, bubble.y, bubbleRadius - 1, 0, Math.PI * 2);
                    ctx.fillStyle = bubble.color;
                    ctx.fill();
                    ctx.closePath();
                }
            }
        }

        for (let eb of explodingBubbles) {
            if (eb.currentRadius > 0) {
                ctx.beginPath();
                ctx.arc(eb.x, eb.y, eb.currentRadius, 0, Math.PI * 2);
                ctx.fillStyle = eb.color;
                ctx.fill();
                ctx.closePath();
            }
        }

        for (let p of popParticles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.alpha);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            ctx.restore();
        }

        if (!isGameOver && !isGameWon) {
            ctx.beginPath();
            ctx.arc(playerBubble.x, playerBubble.y, bubbleRadius, 0, Math.PI * 2);
            ctx.fillStyle = playerBubble.color;
            ctx.fill();
            ctx.closePath();

            ctx.beginPath();
            ctx.arc(cannonX - 50, cannonY + 10, bubbleRadius * 0.7, 0, Math.PI * 2);
            ctx.fillStyle = playerBubble.nextColor;
            ctx.fill();
            ctx.closePath();
        }

        if (isGameOver) {
            drawMenuOverlay("GAME OVER", "#ff4757");
        } else if (isGameWon) {
            drawMenuOverlay("YOU WIN!", "#2ed573");
        }
    }
}

update();