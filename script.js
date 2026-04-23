const gameArea = document.getElementById("gameArea");
const playerElement = document.getElementById("player");
const scoreElement = document.getElementById("score");
const overlay = document.getElementById("overlay");
const overlayKicker = document.getElementById("overlayKicker");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const restartHint = document.getElementById("restartHint");

const INPUT = {
  left: false,
  right: false
};

const state = {
  running: false,
  gameOver: false,
  lastFrameTime: 0,
  spawnTimer: 0,
  elapsed: 0,
  difficulty: 0,
  score: 0,
  scoreTimer: 0,
  obstacles: [],
  player: {
    x: 0,
    y: 0,
    size: 58,
    speed: 560
  },
  bounds: {
    width: 0,
    height: 0
  }
};

function setBounds() {
  state.bounds.width = gameArea.clientWidth;
  state.bounds.height = gameArea.clientHeight;
  state.player.y = state.bounds.height - state.player.size - 36;

  if (!state.running && !state.gameOver) {
    state.player.x = (state.bounds.width - state.player.size) / 2;
  }

  state.player.x = Math.max(0, Math.min(state.player.x, state.bounds.width - state.player.size));
  renderPlayer();
}

function showOverlay(mode) {
  overlay.classList.remove("hidden");

  if (mode === "start") {
    overlayKicker.textContent = "Arcade Survival";
    overlayTitle.textContent = "Neon Drift";
    overlayText.textContent = "Dodge the falling blocks. Move with the arrow keys or A and D.";
    restartHint.textContent = "Press Enter or Space to begin.";
    return;
  }

  overlayKicker.textContent = "Run Ended";
  overlayTitle.textContent = "System Failure";
  overlayText.textContent = `Final score: ${state.score}. Press R to restart and try to survive longer.`;
  restartHint.textContent = "Press R to restart.";
}

function hideOverlay() {
  overlay.classList.add("hidden");
}

function renderPlayer() {
  playerElement.style.transform = `translate(${state.player.x}px, ${state.player.y}px)`;
}

function createObstacle() {
  const difficultyFactor = Math.min(state.difficulty, 1);
  const size = 38 + Math.random() * 36;
  const maxX = Math.max(0, state.bounds.width - size);
  const x = Math.random() * maxX;
  const speed = 260 + difficultyFactor * 240 + Math.random() * 70;

  const obstacle = {
    x,
    y: -size - 10,
    size,
    speed,
    element: document.createElement("div")
  };

  obstacle.element.className = "obstacle";
  obstacle.element.style.width = `${size}px`;
  obstacle.element.style.height = `${size}px`;
  obstacle.element.style.transform = `translate(${x}px, ${obstacle.y}px)`;

  gameArea.appendChild(obstacle.element);
  state.obstacles.push(obstacle);
}

function removeObstacle(index) {
  const [obstacle] = state.obstacles.splice(index, 1);
  if (obstacle) {
    obstacle.element.remove();
  }
}

function resetGame() {
  state.running = false;
  state.gameOver = false;
  state.lastFrameTime = 0;
  state.spawnTimer = 0;
  state.elapsed = 0;
  state.difficulty = 0;
  state.score = 0;
  state.scoreTimer = 0;

  for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
    removeObstacle(i);
  }

  state.player.x = (state.bounds.width - state.player.size) / 2;
  scoreElement.textContent = "0";
  playerElement.classList.remove("hit");
  renderPlayer();
}

function startGame() {
  resetGame();
  state.running = true;
  hideOverlay();
  window.requestAnimationFrame(gameLoop);
}

function endGame() {
  state.running = false;
  state.gameOver = true;
  playerElement.classList.add("hit");
  showOverlay("gameOver");
}

function movePlayer(deltaSeconds) {
  let direction = 0;

  if (INPUT.left) {
    direction -= 1;
  }
  if (INPUT.right) {
    direction += 1;
  }

  if (direction === 0) {
    return;
  }

  state.player.x += direction * state.player.speed * deltaSeconds;
  state.player.x = Math.max(0, Math.min(state.player.x, state.bounds.width - state.player.size));
  renderPlayer();
}

function updateDifficulty() {
  state.difficulty = Math.min(state.elapsed / 45, 1.8);
}

function updateScore(deltaSeconds) {
  state.scoreTimer += deltaSeconds;

  while (state.scoreTimer >= 1) {
    state.score += 1;
    state.scoreTimer -= 1;
    scoreElement.textContent = String(state.score);
  }
}

function updateObstacles(deltaSeconds) {
  const spawnInterval = Math.max(0.26, 0.78 - state.difficulty * 0.24);
  state.spawnTimer += deltaSeconds;

  while (state.spawnTimer >= spawnInterval) {
    state.spawnTimer -= spawnInterval;
    createObstacle();
  }

  for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
    const obstacle = state.obstacles[i];
    obstacle.y += obstacle.speed * deltaSeconds;
    obstacle.element.style.transform = `translate(${obstacle.x}px, ${obstacle.y}px)`;

    if (obstacle.y > state.bounds.height + obstacle.size) {
      removeObstacle(i);
    }
  }
}

function intersects(a, b) {
  return (
    a.x < b.x + b.size &&
    a.x + a.size > b.x &&
    a.y < b.y + b.size &&
    a.y + a.size > b.y
  );
}

function checkCollisions() {
  const playerHitbox = {
    x: state.player.x + 5,
    y: state.player.y + 5,
    size: state.player.size - 10
  };

  for (const obstacle of state.obstacles) {
    const obstacleHitbox = {
      x: obstacle.x + 4,
      y: obstacle.y + 4,
      size: obstacle.size - 8
    };

    if (intersects(playerHitbox, obstacleHitbox)) {
      endGame();
      break;
    }
  }
}

function gameLoop(timestamp) {
  if (!state.running) {
    return;
  }

  if (!state.lastFrameTime) {
    state.lastFrameTime = timestamp;
  }

  // Clamp delta so tab switching does not create unfair jumps.
  const deltaSeconds = Math.min((timestamp - state.lastFrameTime) / 1000, 0.033);
  state.lastFrameTime = timestamp;
  state.elapsed += deltaSeconds;

  updateDifficulty();
  movePlayer(deltaSeconds);
  updateObstacles(deltaSeconds);
  updateScore(deltaSeconds);
  checkCollisions();

  if (state.running) {
    window.requestAnimationFrame(gameLoop);
  }
}

function handleKeyChange(event, isDown) {
  const key = event.key.toLowerCase();

  if (key === "arrowleft" || key === "a") {
    INPUT.left = isDown;
    event.preventDefault();
  }

  if (key === "arrowright" || key === "d") {
    INPUT.right = isDown;
    event.preventDefault();
  }
}

window.addEventListener("keydown", (event) => {
  handleKeyChange(event, true);

  const key = event.key.toLowerCase();

  if (!state.running && !state.gameOver && (key === " " || key === "enter")) {
    event.preventDefault();
    startGame();
  }

  if (state.gameOver && key === "r") {
    event.preventDefault();
    startGame();
  }
});

window.addEventListener("keyup", (event) => {
  handleKeyChange(event, false);
});

window.addEventListener("resize", () => {
  setBounds();
});

setBounds();
showOverlay("start");
