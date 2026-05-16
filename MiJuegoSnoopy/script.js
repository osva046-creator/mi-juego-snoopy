// --- CONFIGURACIÓN ---
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const btnStart = document.getElementById("btnStart");
const introScreen = document.getElementById("intro-screen");

// --- RECURSOS ---
// Imagen de Snoopy desde la web
const snoopyIMG = new Image();
snoopyIMG.crossOrigin = "Anonymous";
snoopyIMG.src = 'https://upload.wikimedia.org/wikipedia/en/5/53/Snoopy_Peanuts.png';

// Sonidos desde la librería gratuita de Google
const soundCatch = new Audio('https://actions.google.com/sounds/v1/cartoon/cartoon_boing.ogg');
const soundGameOver = new Audio('https://actions.google.com/sounds/v1/cartoon/cartoon_cowbell_decline.ogg');
const soundMusic = new Audio('https://actions.google.com/sounds/v1/cartoon/quirky_background_music.ogg');

soundMusic.loop = true;
soundMusic.volume = 0.3; // Volumen más bajo para la música

// --- VARIABLES ---
let player, foods, keysPressed, score, misses, lastSpawn, highScore;
let gameStarted = false;
const maxVidas = 5;

// Variables de dificultad
const foodSpeedBase = 3;
let foodSpeedMax = 8;
const spawnIntervalBase = 1000;
let spawnIntervalMin = 400;

let foodSpeed = foodSpeedBase;
let spawnInterval = spawnIntervalBase;

// Cargar puntuación alta
highScore = localStorage.getItem('highScore') || 0;

// --- INICIALIZACIÓN ---
function resetGame() {
    player = {
        width: 140,  // Snoopy más grande
        height: 140, // Snoopy más grande
        speed: 10,
        x: canvas.width / 2 - 70,
        y: canvas.height - 140
    };

    foods = [];
    keysPressed = { left: false, right: false };
    score = 0;
    misses = 0;
    lastSpawn = 0;
    foodSpeed = foodSpeedBase;
    spawnInterval = spawnIntervalBase;
}

// --- EVENTOS (Controles) ---
document.addEventListener("keydown", e => {
    if (e.code === "ArrowLeft") keysPressed.left = true;
    if (e.code === "ArrowRight") keysPressed.right = true;
});

document.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft") keysPressed.left = false;
    if (e.code === "ArrowRight") keysPressed.right = false;
});

// --- LÓGICA DEL JUEGO ---
// Detección de colisiones (adaptada para emojis de texto de aprox 40x40px)
function collide(a, f) {
    return (a.x < f.x + 40 && a.x + a.width > f.x &&
            a.y < f.y + 10 && a.y + a.height > f.y - 30);
}

// Actualizar dificultad
function updateDifficulty() {
    foodSpeed = Math.min(foodSpeedBase + score * 0.1, foodSpeedMax);
    spawnInterval = Math.max(spawnIntervalMin, spawnIntervalBase - score * 10);
}

// Bucle principal
function gameLoop(timestamp) {
    // Movimiento
    if (keysPressed.left && player.x > 0) player.x -= player.speed;
    if (keysPressed.right && player.x + player.width < canvas.width) player.x += player.speed;

    updateDifficulty();

    // Aparición de comida
    if (!lastSpawn) lastSpawn = timestamp;
    if (timestamp - lastSpawn > spawnInterval && foods.length < 5) {
        const isCherry = Math.random() < 0.1;
        const newFood = {
            x: Math.random() * (canvas.width - 40),
            y: 0,
            type: isCherry ? 'cherry' : 'strawberry'
        };
        foods.push(newFood);
        lastSpawn = timestamp;
    }

    // Movimiento de comida
    foods.forEach(f => f.y += foodSpeed);

    foods = foods.filter(f => {
        // Snoopy atrapa la comida
        if (collide(player, f)) {
            soundCatch.currentTime = 0;
            soundCatch.play().catch(e => console.log("Sonido bloqueado temporalmente por el navegador")); 
            
            if (f.type === 'cherry') {
                misses = Math.max(0, misses - 1);
            } else {
                score++;
            }
            return false;
        }
        // La comida cae al suelo
        if (f.y > canvas.height) {
            if (f.type === 'strawberry') {
                misses++; // Solo quita vidas si se cae una fresa, no una cereza
            }
            return false;
        }
        return true;
    });

    // Game Over
    if (misses >= maxVidas) {
        soundGameOver.play().catch(e => {});
        soundMusic.pause();
        
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('highScore', highScore);
        }
        
        alert("¡Game Over! Puntos: " + score);
        resetGame();
        
        canvas.style.display = "none";
        introScreen.style.display = "flex";
        gameStarted = false;
        return;
    }

    // --- DIBUJO ---
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar a Snoopy
    ctx.drawImage(snoopyIMG, player.x, player.y, player.width, player.height);

    // Dibujar Comida (Emojis)
    ctx.font = "40px Arial";
    foods.forEach(f => {
        if (f.type === 'cherry') {
            ctx.fillText("🍒", f.x, f.y);
        } else {
            ctx.fillText("🍓", f.x, f.y);
        }
    });

    // HUD - Puntos
    ctx.fillStyle = "#fff";
    ctx.font = "bold 24px Arial";
    ctx.fillText("Puntos: " + score, 10, 30);
    ctx.fillText("Mejor: " + highScore, 10, 60); 
    
    // HUD - Vidas (Emojis de Cerezas)
    ctx.font = "bold 20px Arial";
    ctx.fillText("Vidas: ", canvas.width - 160, 30);
    const vidasRestantes = maxVidas - misses;
    for (let i = 0; i < vidasRestantes; i++) {
        ctx.fillText("🍒", canvas.width - 90 + (i * 25), 32);
    }

    requestAnimationFrame(gameLoop);
}

// --- INICIO ---
btnStart.addEventListener("click", () => {
    introScreen.style.display = "none";
    canvas.style.display = "block";
    resetGame();
    
    soundMusic.currentTime = 0;
    soundMusic.play().catch(e => console.log("Música bloqueada. El usuario debe interactuar más con la página."));
    
    gameStarted = true;
    requestAnimationFrame(gameLoop);
});