// js/entities/floatingNumber.js

export class FloatingNumber {
    constructor(x, y, value, color = 'white') {
        this.x = x;
        this.y = y;
        this.value = Math.round(value); // Garante que o dano é um número inteiro
        this.color = color;
        this.vy = -100; // Velocidade a que sobe
        this.lifeSpan = 800; // Duração em milissegundos (0.8s)
        this.timer = 0;
        this.markedForDeletion = false;
        this.type = 'ui_element'; // Um tipo especial para não colidir com nada
    }

    update(deltaTime) {
        this.y += this.vy * deltaTime;
        this.timer += deltaTime * 1000;
        if (this.timer > this.lifeSpan) {
            this.markedForDeletion = true;
        }
    }

    draw(ctx) {
        ctx.save();
        // Define uma fonte mais impactante para o dano
        ctx.font = '22px "Cinzel Decorative", serif';
        ctx.fillStyle = this.color;
        ctx.textAlign = 'center';
        // Efeito de fade-out
        ctx.globalAlpha = 1 - (this.timer / this.lifeSpan);
        // Adiciona uma borda preta para legibilidade
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.strokeText(this.value, this.x, this.y);
        ctx.fillText(this.value, this.x, this.y);
        ctx.restore();
    }
}