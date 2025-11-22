// js/core/eventEmitter.js

export class EventEmitter {
    constructor() {
        this.listeners = {};
    }

    // Adiciona um "ouvinte" para um evento específico
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    // "Emite" um evento, chamando todos os seus ouvintes
    emit(event, data) {
        if (this.listeners[event]) {
            this.listeners[event].forEach(callback => {
                callback(data);
            });
        }
    }
}