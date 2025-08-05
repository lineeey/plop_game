// game.js
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const slackImage = new Image();
slackImage.src = 'slack.png';

const plopImage = new Image();
plopImage.src = 'plop.png';

const plopSliceImage = new Image();
plopSliceImage.src = 'plop_slice.png';

const slashSound = new Audio('slash.mp3');
const levelUpSound = new Audio('levelup.mp3');
levelUpSound.preload = 'auto';
levelUpSound.load();
const errorSound = new Audio('error.mp3');
errorSound.preload = 'auto';
errorSound.load();
slashSound.preload = 'auto';
slashSound.load();

let items = [];
let score = 0;
let missedCount = 0;
let gameOver = false;
let lives = 3;
let level = 1;
let levelProgress = 0;
let levelTarget = 10;
let mouse = { x: 0, y: 0, down: true };
let facingLeft = false;
let slashes = [];

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const newX = e.clientX - rect.left;
  const dx = newX - mouse.x;
  if (Math.abs(dx) > 2) {
    facingLeft = dx < 0;
  }
  mouse.x = newX;
  mouse.y = e.clientY - rect.top;
});

class SlackItem {
  constructor(x, y, value) {
    this.x = x;
    this.y = y;
    this.vy = Math.random() * 2 + 1 + level * 0.3;
    this.value = value;
    this.badgeColor = value === 100 ? '#2eb67d' : value === 200 ? '#ecb22e' : '#e01e5a';
    this.slashed = false;
  }

  draw() {
    if (!this.slashed) {
      ctx.drawImage(slackImage, this.x, this.y, 64, 64);
      // prepare Slack badge
      ctx.fillStyle = 'white';
      ctx.font = '20px Arial';
      // Draw red circular badge (inward offset to avoid edge clipping)
      const badgeX = Math.min(this.x + 48, canvas.width - 10);
      const badgeY = this.y + 12;
      ctx.beginPath();
      ctx.fillStyle = this.badgeColor;
      ctx.arc(badgeX, badgeY, 14, 0, 2 * Math.PI);
      ctx.fill();

      // Draw white number text in the badge
      ctx.fillStyle = 'white';
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(this.value), badgeX, badgeY);
    }
  }

  update() {
    this.y += this.vy;
    if (mouse.down && !this.slashed && this.x < mouse.x && mouse.x < this.x + 64 && this.y < mouse.y && mouse.y < this.y + 64) {
      this.slashed = true;
      score += this.value;
      levelProgress++;
      if (levelProgress >= levelTarget) {
        levelUpSound.volume = audioVolume;
        levelUpSound.currentTime = 0;
        levelUpSound.play();
        level++;
        levelProgress = 0;
        lives = 3;
        levelNotificationTimer = 180; // show for 3 seconds at 60fps
        createConfettiBurst();
      }
      slashSound.currentTime = 0;
      slashSound.play();
      slashes.push({ x: this.x + 32, y: this.y + 32, time: Date.now() });
    }
  }
}

function spawnItem() {
  if (gameOver) return;
  const x = Math.max(0, Math.min(Math.random() * (canvas.width - 64), canvas.width - 64));
  const value = [100, 200, 300][Math.floor(Math.random() * 3)];
  items.push(new SlackItem(x, -64, value));
  if (spawnRate > 300) {
    clearInterval(spawnInterval);
    spawnRate = Math.max(300, 1000 - (level - 1) * 50);
    spawnInterval = setInterval(spawnItem, spawnRate);
  }
}

function drawPlop() {
  const plopSize = 80;
  ctx.save();
  ctx.translate(mouse.x, mouse.y);
  if (facingLeft) ctx.scale(-1, 1);
  ctx.drawImage(plopSliceImage, -plopSize / 2, -plopSize / 2, plopSize, plopSize);
  ctx.restore();
}

function drawSlashes() {
  const now = Date.now();
  slashes = slashes.filter(s => now - s.time < 200);
  slashes.forEach(s => {
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 20, 0, 2 * Math.PI);
    ctx.stroke();
  });
}

function drawProgressBar() {
  const barWidth = 200;
  const barHeight = 10;
  const barX = 20;
  const barY = 90;
  const progress = Math.min(levelProgress / levelTarget, 1);
  ctx.strokeStyle = 'white';
  ctx.strokeRect(barX, barY, barWidth, barHeight);
  ctx.fillStyle = 'white';
  ctx.fillRect(barX, barY, barWidth * progress, barHeight);
}

let levelNotificationTimer = 0;
let confettiParticles = [];
function createConfettiBurst() {
  for (let i = 0; i < 100; i++) {
    confettiParticles.push({
      x: canvas.width / 2,
      y: canvas.height / 2,
      dx: (Math.random() - 0.5) * 10,
      dy: Math.random() * -10 - 2,
      radius: Math.random() * 4 + 2,
      color: `hsl(${Math.random() * 360}, 100%, 60%)`,
      life: 60 + Math.random() * 40
    });
  }
}

function drawStartScreen() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'black';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'white';
  ctx.font = 'bold 36px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('Click to Start', canvas.width / 2, canvas.height / 2);
}

function startGame() {
  gameStarted = true;
  spawnInterval = setInterval(spawnItem, spawnRate);
  gameLoop();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    audioVolume = audioVolume > 0 ? 0 : 1;
    slashSound.volume = audioVolume;
  }
  if (e.key === 'p' || e.key === 'P') {
    gamePaused = !gamePaused;
  } else if (e.key === '-') {
    audioVolume = Math.max(0, audioVolume - 0.1);
    slashSound.volume = audioVolume;
  } else if (e.key === '+') {
    audioVolume = Math.min(1, audioVolume + 0.1);
    slashSound.volume = audioVolume;
  }
});

function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'white';
  ctx.font = '30px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Score: ' + score, 20, 20);
  ctx.font = '20px Arial';
  const iconSize = 30;
  const padding = 10;
  for (let i = 0; i < lives; i++) {
    ctx.drawImage(plopImage, canvas.width - ((i + 1) * (iconSize + padding)), 10, iconSize, iconSize);
  }
  ctx.fillStyle = 'white';
  ctx.font = '20px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Level: ' + level, 20, 60);
  
  ctx.fillText('[P]ause  [-]  [+]  [M]ute | Volume: ' + Math.round(audioVolume * 100) + '%', 20, canvas.height - 30);
  drawProgressBar();

  if (gameOver) {
    ctx.fillStyle = 'red';
    ctx.font = '48px Arial';
    ctx.fillText('Game Over!', canvas.width / 2 - 140, canvas.height / 2);
    return;
  }

  if (levelNotificationTimer === 0) {
    items.forEach(item => {
      item.update();
        item.draw();
    });
  } else {
    items.forEach(item => item.draw());
  }

  drawPlop();
  drawSlashes();

  if (levelNotificationTimer > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, canvas.height / 2 - 40, canvas.width, 80);
    ctx.fillStyle = 'white';
    ctx.font = 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('Level ' + level, canvas.width / 2, canvas.height / 2);
    confettiParticles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, 2 * Math.PI);
      ctx.fillStyle = p.color;
      ctx.fill();
    });
    confettiParticles.forEach(p => {
      p.x += p.dx;
      p.y += p.dy;
      p.dy += 0.2; // gravity
      p.life--;
    });
    confettiParticles = confettiParticles.filter(p => p.life > 0);
    levelNotificationTimer--;
  }

  items = items.filter(item => {
    if (item.y >= canvas.height && !item.slashed) {
      lives--;
      errorSound.volume = audioVolume;
      errorSound.currentTime = 0;
      errorSound.play();
      if (lives <= 0) gameOver = true;
      return false;
    }
    return !item.slashed && item.y < canvas.height;
  });

  if (gameStarted && !gamePaused) requestAnimationFrame(gameLoop);
}

let spawnRate = 1000;
let spawnInterval;

let assetsLoaded = 0;
let gameStarted = false;
let gamePaused = false;
let audioVolume = 1.0;
function tryStartGame() {
  assetsLoaded++;
  if (assetsLoaded === 3) {
    drawStartScreen();
    canvas.addEventListener('click', startGame, { once: true });
  }
}

slackImage.onload = tryStartGame;
plopImage.onload = tryStartGame;
plopSliceImage.onload = tryStartGame;
slackImage.onerror = () => {
  console.error('Failed to load Slack image!');
};
plopImage.onerror = () => {
  console.error('Failed to load PLOP (life) image!');
};
plopSliceImage.onerror = () => {
  console.error('Failed to load PLOP (slice) image!');
};
