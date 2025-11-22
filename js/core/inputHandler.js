// js/core/inputHandler.js

export class InputHandler {
    constructor() {
        this.keys = {};
        this.mouse = {
            x: 0,
            y: 0,
            down: false
        };
    }
    
    // O método agora recebe o canvas do jogo
    setupEventListeners(canvas) {
        // Eventos de teclado são globais na página
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // Eventos do rato são específicos do canvas para termos as coordenadas corretas
        canvas.addEventListener('mousemove', (e) => {
            // A função getBoundingClientRect() agora é chamada no canvas, como esperado
            const rect = canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });
        
        canvas.addEventListener('mousedown', (e) => {
            if (e.button === 0) { // Botão esquerdo do rato
                this.mouse.down = true;
            }
        });
        
        canvas.addEventListener('mouseup', (e) => {
            if (e.button === 0) { // Botão esquerdo do rato
                this.mouse.down = false;
            }
        });
    }
};