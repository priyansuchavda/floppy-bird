const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const img = new Image();
img.src = "https://i.ibb.co/Q9yv5Jk/flappy-bird-set.png";

// Original canvas dimensions
const originalWidth = 431;
const originalHeight = 768;
const aspectRatio = originalWidth / originalHeight;

// Flutter integration variables
var poolId = null;
var sessionId = null;
var authToken = null;
var apiServerUrl = 'https://api.metaninza.net'; // Default API server URL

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

// Timer settings - configurable from Flutter
let gameDuration = 5; // Default 5 seconds, can be overridden by Flutter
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

// Get URL parameters for Flutter integration (fallback method)
function getUrlParameter(name) {
	name = name.replace(/[\[]/, '\\[').replace(/[\]]/, '\\]');
	var regex = new RegExp('[\\?&]' + name + '=([^&#]*)');
	var results = regex.exec(location.search);
	return results === null ? '' : decodeURIComponent(results[1].replace(/\+/g, ' '));
}

// Initialize Flutter parameters - priority: window.__GAME_SESSION__ > URL params > postMessage
function initFlutterParams() {
	// First, try to get from window.__GAME_SESSION__ (Flutter InAppWebView injection)
	if (window.__GAME_SESSION__) {
		sessionId = window.__GAME_SESSION__.sessionId;
		authToken = window.__GAME_SESSION__.token;
		
		// Check if session has expired
		if (window.__GAME_SESSION__.expiresAt && Date.now() > window.__GAME_SESSION__.expiresAt) {
			console.warn('Game session has expired');
			sessionId = null;
			authToken = null;
		}
		
		// poolId might be in the session object or URL
		if (window.__GAME_SESSION__.poolId) {
			poolId = window.__GAME_SESSION__.poolId;
		} else {
			poolId = getUrlParameter('poolId');
		}
		
		// Get timer duration from Flutter (in seconds)
		if (window.__GAME_SESSION__.timerDuration !== undefined) {
			gameDuration = parseInt(window.__GAME_SESSION__.timerDuration) || 5;
		} else if (window.__GAME_SESSION__.timer !== undefined) {
			gameDuration = parseInt(window.__GAME_SESSION__.timer) || 5;
		}
		
		// Get API server URL from Flutter
		if (window.__GAME_SESSION__.apiServerUrl) {
			apiServerUrl = window.__GAME_SESSION__.apiServerUrl;
		} else if (window.__GAME_SESSION__.apiServer) {
			apiServerUrl = window.__GAME_SESSION__.apiServer;
		}
	} else {
		// Fallback to URL parameters
		poolId = getUrlParameter('poolId');
		sessionId = getUrlParameter('sessionId');
		authToken = getUrlParameter('authToken');
		
		// Get timer from URL parameter if available
		var urlTimer = getUrlParameter('timer');
		if (urlTimer) {
			gameDuration = parseInt(urlTimer) || 5;
		}
		
		// Get API server URL from URL parameter if available
		var urlApiServer = getUrlParameter('apiServerUrl') || getUrlParameter('apiServer');
		if (urlApiServer) {
			apiServerUrl = urlApiServer;
		}
	}
	
	// Also listen for postMessage if embedded (additional fallback)
	if (window.parent && window.parent !== window) {
		window.addEventListener('message', function(event) {
			if (event.data && event.data.type === 'flutterParams') {
				poolId = event.data.poolId || poolId;
				sessionId = event.data.sessionId || sessionId;
				authToken = event.data.authToken || authToken;
				if (event.data.timerDuration) {
					gameDuration = parseInt(event.data.timerDuration) || 5;
				}
				if (event.data.apiServerUrl || event.data.apiServer) {
					apiServerUrl = event.data.apiServerUrl || event.data.apiServer;
				}
			}
		});
	}
	
	// Debug mode: Allow setting session via URL parameter for testing
	var debugMode = getUrlParameter('debug') === 'true';
	if (debugMode && !sessionId && !authToken) {
		// For testing: allow setting via URL parameters when debug=true
		poolId = getUrlParameter('poolId') || poolId || 'test-pool-123';
		sessionId = getUrlParameter('sessionId') || sessionId || 'test-session-456';
		authToken = getUrlParameter('authToken') || authToken || 'test-token-789';
		var debugApiServer = getUrlParameter('apiServerUrl') || getUrlParameter('apiServer');
		if (debugApiServer) {
			apiServerUrl = debugApiServer;
		}
		console.log('DEBUG MODE: Using test parameters');
	}
	
	// Update timeRemaining when gameDuration changes
	timeRemaining = gameDuration;
	
	// Log for debugging
	if (sessionId && authToken) {
		console.log('Flutter session initialized successfully', {
			poolId: poolId,
			sessionId: sessionId,
			timerDuration: gameDuration,
			apiServerUrl: apiServerUrl
		});
	} else {
		console.log('Flutter session parameters not found - game will run without score submission');
	}
}

// Send message to Flutter app (for API responses, errors, etc.)
function sendMessageToFlutter(type, data) {
	var message = {
		type: type,
		data: data
	};
	
	if (window.parent && window.parent !== window) {
		// If in iframe, send message to parent
		window.parent.postMessage(message, '*');
	} else if (window.flutter_inappwebview) {
		// If using Flutter InAppWebView
		window.flutter_inappwebview.callHandler('onMessage', message);
	} else {
		console.log('Flutter message:', message);
	}
}

// Send message to Flutter app to close window
function closeFlutterWindow() {
	if (window.parent && window.parent !== window) {
		// If in iframe, send message to parent
		window.parent.postMessage({ type: 'closeGame' }, '*');
	} else if (window.flutter_inappwebview) {
		// If using Flutter InAppWebView
		window.flutter_inappwebview.callHandler('closeGame');
	} else {
		// Fallback: try to close window
		window.close();
	}
}

// Submit score to Flutter backend
function submitScoreToFlutter() {
	// Check if required parameters are available
	if (!poolId || !sessionId || !authToken) {
		console.log('Flutter parameters not available. Score not submitted.');
		return;
	}
	
	// Calculate time taken in seconds
	// If timer reached 0, time is full timer duration
	// Otherwise, if game ended early, time is timerDuration - remaining timer
	var timeTaken = gameDuration; // Default to full timer duration
	
	if (timeRemaining !== undefined && timeRemaining > 0) {
		// Game ended early (before timer), calculate time taken
		timeTaken = gameDuration - timeRemaining;
		timeTaken = Math.ceil(timeTaken);
	} else if (timeRemaining !== undefined && timeRemaining <= 0) {
		// Timer reached 0, full timer duration
		timeTaken = gameDuration;
	}
	
	// Ensure time is at least 1 second and at most timer duration
	timeTaken = Math.max(1, Math.min(gameDuration, timeTaken));
	
	// Use injected API server URL or default
	var baseUrl = apiServerUrl || 'https://api.metaninza.net';
	// Remove trailing slash if present
	baseUrl = baseUrl.replace(/\/$/, '');
	var url = baseUrl + '/api/v1/game-pools/' + poolId + '/sessions/' + sessionId + '/submit-score';
	var data = {
		score: currentScore, // Your game's score variable
		time: timeTaken
	};
	
	// Make API request
	fetch(url, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'Authorization': 'Bearer ' + authToken
		},
		body: JSON.stringify(data)
	})
	.then(async response => {
		// Try to parse response as JSON (works for both success and error)
		var responseData;
		try {
			responseData = await response.json();
		} catch (e) {
			// If JSON parsing fails, create error object
			responseData = {
				error: 'Failed to parse response',
				message: response.statusText || 'Unknown error',
				status: response.status
			};
		}
		
		if (!response.ok) {
			// Non-200 status code - send error JSON to Flutter
			console.error('Error submitting score:', responseData);
			sendMessageToFlutter('scoreSubmitError', {
				status: response.status,
				error: responseData
			});
			return;
		}
		
		// Success - send success response to Flutter
		console.log('Score submitted successfully:', responseData);
		sendMessageToFlutter('scoreSubmitSuccess', {
			status: response.status,
			data: responseData
		});
	})
	.catch(error => {
		// Network error or other fetch error
		console.error('Error submitting score:', error);
		var errorData = {
			error: 'Network error',
			message: error.message || 'Failed to submit score',
			status: 0
		};
		sendMessageToFlutter('scoreSubmitError', {
			status: 0,
			error: errorData
		});
	});
}

// Initialize Flutter params on page load
initFlutterParams();

// Re-initialize on visibility change (in case Flutter injects params later)
document.addEventListener('visibilitychange', function() {
	if (!document.hidden) {
		initFlutterParams();
	}
});

// Also listen for focus events
window.addEventListener('focus', function() {
	initFlutterParams();
});

// launch setup
setup();
img.onload = render;

// Game over screen functions
function showGameOver() {
  const gameOverScreen = document.getElementById('gameOverScreen');
  const finalScore = document.getElementById('finalScore');
  finalScore.textContent = `Score: ${currentScore}`;
  gameOverScreen.classList.remove('hidden');
  
  // Submit score to Flutter backend
  submitScoreToFlutter();
}

function hideGameOver() {
  const gameOverScreen = document.getElementById('gameOverScreen');
  gameOverScreen.classList.add('hidden');
  setup();
}

// Back button handler
document.getElementById('backButton').addEventListener('click', () => {
  closeFlutterWindow();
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

