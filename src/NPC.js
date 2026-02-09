export class NPC {
    constructor(x, y, type, name, dialogues) {
        this.x = x;
        this.y = y;
        this.type = type; // 'lloyd', 'hallorann'
        this.name = name;
        this.dialogues = dialogues;
        this.dialogueIndex = 0;
    }

    getNextDialogue() {
        const msg = this.dialogues[this.dialogueIndex];
        this.dialogueIndex = (this.dialogueIndex + 1) % this.dialogues.length;
        return msg;
    }
}
