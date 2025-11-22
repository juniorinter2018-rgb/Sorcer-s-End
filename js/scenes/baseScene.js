// A classe "Pai" de todas as cenas.
// Ela define os métodos que toda cena DEVE ter.
export class BaseScene {
    constructor(game) {
        this.game = game;
    }

    // Chamado quando a cena é iniciada.
    enter() {}

    // Chamado quando a cena é terminada.
    exit() {}

    // A lógica da cena, chamada a cada frame.
    update(deltaTime, unscaledDeltaTime) {}

    // Onde tudo é desenhado, chamado a cada frame.
    draw(ctx) {}
}