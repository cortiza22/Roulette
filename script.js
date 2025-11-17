// --- Elementos del DOM (HTML) ---
const canvas = document.getElementById('ruleta-canvas');
const ctx = canvas.getContext('2d');
const clueTitle = document.getElementById('clue-title');
const clueText = document.getElementById('clue-text');
const clueInstruction = document.getElementById('clue-instruction');
const clueBox = document.getElementById('clue-box'); // <--- NUEVO

// Ajustar para alta densidad de píxeles (mejor calidad en pantallas retina)
const dpr = window.devicePixelRatio || 1;
const rect = canvas.getBoundingClientRect();
canvas.width = rect.width * dpr;
canvas.height = rect.height * dpr;
ctx.scale(dpr, dpr);
const radius = canvas.width / (2 * dpr); 

// --- Datos del Juego ---
const dwarfsData = {
    "Doc": "Soy el líder del grupo, uso gafas y a veces me trabo al hablar.",
    "Grumpy": "Siempre estoy de mal humor y con los brazos cruzados, pero tengo buen corazón.",
    "Happy": "Soy el más alegre y gordito, siempre estoy riendo.",
    "Sleepy": "Paso el día bostezando y con ganas de dormir. Siempre busco un lugar para una siesta.",
    "Bashful": "Me da mucha vergüenza todo, me sonrojo fácilmente y escondo la cara.",
    "Sneezy": "Sufro de alergias muy fuertes y mis estornudos son... ¡explosivos!",
    "Dopey": "Soy el más joven, no hablo, soy un poco torpe y siempre estoy feliz.",
    "Gira Otra Vez": "¡Qué mala suerte! El puntero cayó aquí. Gira de nuevo."
};
const segments = Object.keys(dwarfsData);
const colors = ["#FF3A3A", "#3AFF4D", "#3A9DFF", "#FFDB3A", "#3AFFFF", "#FF3AFF", "#FF9D3A", "#8D3AFF"];
const numSegments = segments.length;
const segmentAngle = (2 * Math.PI) / numSegments;

// --- Sonido ---
const spinSound = new Audio('click.wav');
let playSound = true;

// --- Configuración de Animación (Giro) ---
let currentAngle = 0;
let spinSpeed = 0;
let friction = 0.985;
let isSpinning = false;

// --- Estados del Juego ---
const STATE_IDLE = "IDLE";
const STATE_SPINNING = "SPINNING";
const STATE_SHOW_CLUE = "SHOW_CLUE";
const STATE_REVEAL = "REVEAL";
let gameState = STATE_IDLE;
let currentAnswer = "";

// --- Función para Dibujar la Ruleta ---
function drawWheel() {
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    ctx.save(); 
    ctx.translate(radius, radius);
    ctx.rotate(currentAngle);
    ctx.translate(-radius, -radius);

    for (let i = 0; i < numSegments; i++) {
        const angle = i * segmentAngle;
        // 1. Dibujar el color del segmento
        ctx.beginPath();
        ctx.moveTo(radius, radius);
        ctx.arc(radius, radius, radius - 5, angle, angle + segmentAngle);
        ctx.closePath();
        ctx.fillStyle = colors[i];
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();

        // 2. Dibujar el texto ("????")
        ctx.save();
        ctx.fillStyle = "#000";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        
        const textAngle = angle + segmentAngle / 2;
        const textRadius = radius * 0.7;
        const x = radius + textRadius * Math.cos(textAngle);
        const y = radius + textRadius * Math.sin(textAngle);
        
        ctx.translate(x, y);
        ctx.rotate(textAngle + Math.PI / 2);
        ctx.fillText("Opción " + (i + 1), 0, 0);
        ctx.restore();
    }
    ctx.restore(); 
}

// --- Función Principal de Animación (Bucle del Juego) ---
function animate() {
    if (isSpinning) {
        spinSpeed *= friction;
        currentAngle += spinSpeed;
        
        if (spinSpeed > 0.1 && playSound) {
            spinSound.play().catch(e => {}); 
        }

        if (spinSpeed < 0.01) {
            spinSpeed = 0;
            isSpinning = false;
            handleStop(); // <--- LLAMA A LA LÓGICA DE PARADA
        }
    }
    
    drawWheel();
    requestAnimationFrame(animate); 
}

// --- Función para manejar cuando la ruleta para ---
function handleStop() {
    const finalAngle = (currentAngle - Math.PI / 2) % (2 * Math.PI);
    const winningIndex = Math.floor(numSegments - (finalAngle / (2 * Math.PI)) * numSegments) % numSegments;
    
    currentAnswer = segments[winningIndex];
    const currentClue = dwarfsData[currentAnswer];
    
    if (currentAnswer === "Gira Otra Vez") {
        updateUI(STATE_IDLE, "¡MALA SUERTE!", currentClue, "Toca aquí o presiona ESPACIO para girar");
    } else {
        updateUI(STATE_SHOW_CLUE, "¡ADIVINA!", `"${currentClue}"`, "Toca aquí o presiona 'R' para revelar");
    }
}

// --- Función para actualizar la interfaz (MODIFICADA) ---
function updateUI(state, title, text, instruction) {
    gameState = state;
    clueTitle.textContent = title;
    clueText.textContent = text;
    clueInstruction.textContent = instruction; // <-- Ahora usamos esta para las instrucciones
}

// --- Manejadores de Eventos (Teclado) ---
window.addEventListener('keydown', (e) => {
    // Presionar ESPACIO
    if (e.code === 'Space') {
        e.preventDefault(); 
        if (gameState === STATE_IDLE || gameState === STATE_REVEAL) {
            spinSpeed = Math.random() * 0.4 + 0.3; 
            isSpinning = true;
            updateUI(STATE_SPINNING, "¡GIRANDO!", "...", "");
        }
    }
    
    // Presionar 'R' para Revelar
    if (e.key === 'r' || e.key === 'R') {
        if (gameState === STATE_SHOW_CLUE) {
            // MODIFICADO: Actualiza el texto de instrucción
            updateUI(STATE_REVEAL, "RESPUESTA:", currentAnswer, "Toca aquí o presiona ESPACIO para girar");
        }
    }
});

// --- ¡NUEVO! Manejador de Eventos (Click/Touch) ---
clueBox.addEventListener('click', () => {
    // 1. Si está en reposo, un toque HACE GIRAR
    if (gameState === STATE_IDLE || gameState === STATE_REVEAL) {
        if (!isSpinning) {
            spinSpeed = Math.random() * 0.4 + 0.3;
            isSpinning = true;
            updateUI(STATE_SPINNING, "¡GIRANDO!", "...", "");
        }
    }
    // 2. Si está mostrando pista, un toque HACE REVELAR
    else if (gameState === STATE_SHOW_CLUE) {
        updateUI(STATE_REVEAL, "RESPUESTA:", currentAnswer, "Toca aquí o presiona ESPACIO para girar");
    }
});


// --- Inicio del juego ---
drawWheel(); 
animate(); 

// --- ¡NUEVO! Establecer estado inicial de la UI ---
updateUI(STATE_IDLE, "¡ADIVINA!", "", "Toca aquí o presiona ESPACIO para girar");