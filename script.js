const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const img = new Image();
img.src = "https://i.ibb.co/Q9yv5Jk/flappy-bird-set.png";

// Original canvas dimensions
const originalWidth = 431;
const originalHeight = 768;
const aspectRatio = originalWidth / originalHeight;


// general settings
let gamePlaying = false;
const gravity = .5;
const speed = 3.0;
let size = [51, 36];
const jump = -7.5;
let cTenth;

let index = 0,
    flight, 
    flyHeight, 
    currentScore, 
    pipe;

// Timer settings
let gameDuration = 30; // 30 seconds timer
let timeRemaining = gameDuration;
let gameStartTime = null;

// pipe settings
const originalPipeWidth = 78;
let pipeWidth = 78;
let pipeGap = 350;

// Responsive canvas setup
function resizeCanvas() {
  const header = document.querySelector('header');
  const headerHeight = header ? header.offsetHeight : 120;
  const availableHeight = window.innerHeight - headerHeight;
  const availableWidth = window.innerWidth;
  
  let newWidth, newHeight;
  
  // On mobile, fill the screen
  if (window.innerWidth <= 480) {
    newWidth = availableWidth;
    newHeight = availableHeight;
    
    // Maintain aspect ratio but prioritize filling height
    if (newHeight * aspectRatio > newWidth) {
      newHeight = newWidth / aspectRatio;
    } else {
      newWidth = newHeight * aspectRatio;
    }
  } else {
    // On desktop, maintain original size or scale proportionally
    const scale = Math.min(availableWidth / originalWidth, availableHeight / originalHeight);
    newWidth = originalWidth * Math.min(scale, 1);
    newHeight = originalHeight * Math.min(scale, 1);
  }
  
  canvas.width = newWidth;
  canvas.height = newHeight;
  
  // Update cTenth after resize
  cTenth = (canvas.width / 10);
  
  // Recalculate pipe gap, pipe width, and size based on new canvas dimensions
  pipeGap = (270 / originalHeight) * canvas.height;
  pipeWidth = (originalPipeWidth / originalWidth) * canvas.width;
  size[0] = (51 / originalWidth) * canvas.width;
  size[1] = (36 / originalHeight) * canvas.height;
  
  // Reset game if playing
  if (gamePlaying) {
    setup();
  }
}

// Initial resize
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => {
  setTimeout(resizeCanvas, 100);
});
const pipeLoc = () => (Math.random() * ((canvas.height - (pipeGap + pipeWidth)) - pipeWidth)) + pipeWidth;

const setup = () => {
  currentScore = 0;
  flight = jump;
  timeRemaining = gameDuration; // Use configurable gameDuration
  gameStartTime = null;

  // set initial flyHeight (middle of screen - size of the bird)
  flyHeight = (canvas.height / 2) - (size[1] / 2);

  // setup first 3 pipes
  pipes = Array(3).fill().map((a, i) => [canvas.width + (i * (pipeGap + pipeWidth)), pipeLoc()]);
}

const render = () => {
  // make the pipe and bird moving 
  index++;

  // ctx.clearRect(0, 0, canvas.width, canvas.height);

  // background first part 
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height, -((index * (speed / 2)) % canvas.width) + canvas.width, 0, canvas.width, canvas.height);
  // background second part
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height, -(index * (speed / 2)) % canvas.width, 0, canvas.width, canvas.height);
  
  // Timer logic
  if (gamePlaying) {
    if (gameStartTime === null) {
      gameStartTime = Date.now();
    }
    
    const elapsed = (Date.now() - gameStartTime) / 1000; // elapsed time in seconds
    timeRemaining = Math.max(0, gameDuration - elapsed);
    
    // Check if timer reached 0
    if (timeRemaining <= 0) {
      gamePlaying = false;
      showGameOver();
    }
  }

  // pipe display
  if (gamePlaying){
    pipes.map(pipe => {
      // pipe moving
      pipe[0] -= speed;

      // top pipe (source dimensions are original, destination dimensions are scaled)
      const sourcePipeHeight = pipe[1] * (originalHeight / canvas.height);
      ctx.drawImage(img, 432, 588 - sourcePipeHeight, originalPipeWidth, sourcePipeHeight, pipe[0], 0, pipeWidth, pipe[1]);
      // bottom pipe
      const sourceBottomHeight = (canvas.height - pipe[1] + pipeGap) * (originalHeight / canvas.height);
      ctx.drawImage(img, 432 + originalPipeWidth, 108, originalPipeWidth, sourceBottomHeight, pipe[0], pipe[1] + pipeGap, pipeWidth, canvas.height - pipe[1] + pipeGap);

      // give 1 point & create new pipe
      if(pipe[0] <= -pipeWidth){
        currentScore++;
        
        // remove & create new pipe
        pipes = [...pipes.slice(1), [pipes[pipes.length-1][0] + pipeGap + pipeWidth, pipeLoc()]];
        console.log(pipes);
      }
    
      // if hit the pipe, end
      if ([
        pipe[0] <= cTenth + size[0], 
        pipe[0] + pipeWidth >= cTenth, 
        pipe[1] > flyHeight || pipe[1] + pipeGap < flyHeight + size[1]
      ].every(elem => elem)) {
        gamePlaying = false;
        showGameOver();
      }
    })
  }
  // draw bird (source dimensions are original, destination dimensions are scaled)
  const originalBirdSize = [51, 36];
  const sourceBirdY = Math.floor((index % 9) / 3) * originalBirdSize[1];
  if (gamePlaying) {
    ctx.drawImage(img, 432, sourceBirdY, originalBirdSize[0], originalBirdSize[1], cTenth, flyHeight, size[0], size[1]);
    flight += gravity;
    flyHeight = Math.min(flyHeight + flight, canvas.height - size[1]);
    
    // Display timer
    ctx.font = `bold ${canvas.width * 0.06}px courier`;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const timerText = Math.ceil(timeRemaining);
    const timerX = canvas.width / 2;
    const timerY = canvas.height * 0.1;
    ctx.strokeText(timerText, timerX, timerY);
    ctx.fillText(timerText, timerX, timerY);
    ctx.fillStyle = '#000';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    
    // Check if bird hits top or bottom of canvas
    if (flyHeight <= 0 || flyHeight >= canvas.height - size[1]) {
      gamePlaying = false;
      showGameOver();
    }
  } else {
    ctx.drawImage(img, 432, sourceBirdY, originalBirdSize[0], originalBirdSize[1], ((canvas.width / 2) - size[0] / 2), flyHeight, size[0], size[1]);
    flyHeight = (canvas.height / 2) - (size[1] / 2);
      // text accueil
    ctx.font = `bold ${canvas.width * 0.07}px courier`;
    ctx.fillText('Click to play', canvas.width * 0.21, canvas.height * 0.7);
  }

  document.getElementById('currentScore').innerHTML = `Current : ${currentScore}`;

  // tell the browser to perform anim
  window.requestAnimationFrame(render);
}


// launch setup
setup();
img.onload = render;

// Game over screen functions
function showGameOver() {
  const gameOverScreen = document.getElementById('gameOverScreen');
  const finalScore = document.getElementById('finalScore');
  finalScore.textContent = `Score: ${currentScore}`;
  gameOverScreen.classList.remove('hidden');
}

function hideGameOver() {
  const gameOverScreen = document.getElementById('gameOverScreen');
  gameOverScreen.classList.add('hidden');
  setup();
}

// Restart button handler
document.getElementById('restartButton').addEventListener('click', () => {
  hideGameOver();
});

// start game
document.addEventListener('click', () => {
  if (!document.getElementById('gameOverScreen').classList.contains('hidden')) {
    return; // Don't start game if game over screen is visible
  }
  if (!gamePlaying) {
    gamePlaying = true;
    gameStartTime = Date.now();
  }
});
window.onclick = () => {
  if (!document.getElementById('gameOverScreen').classList.contains('hidden')) {
    return; // Don't jump if game over screen is visible
  }
  flight = jump;
};

