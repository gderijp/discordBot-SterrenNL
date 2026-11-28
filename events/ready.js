const { Events } = require('discord.js');

// When the client is ready, run this code (only once).
// The distinction between `client: Client<boolean>` and `readyClient: Client<true>` is important for TypeScript developers.
// It makes some properties non-nullable.
module.exports = {
    name: Events.ClientReady,
    once: true,
    execute(client) {
        const rows = process.stdout.rows;
        process.stdout.write('\n'.repeat(rows) + '\x1b[H')

        // console.log(`KLAAR OM TE ZUIPHUHHHh!!! Ingelogd als ${client.user.displayName} jonguh!`);
        console.log('┌──────────────────────────────────────────────────────────────────────────────────────┐\n' +
            '│ ░█░█░█░░░█▀█░█▀█░█▀▄░░░█▀█░█▄█░░░▀█▀░█▀▀░░░▀▀█░█░█░▀█▀░█▀█░█░█░█░█░█░█░█░█░█░█░█░█░█ │\n' +
            '│ ░█▀▄░█░░░█▀█░█▀█░█▀▄░░░█░█░█░█░░░░█░░█▀▀░░░▄▀░░█░█░░█░░█▀▀░█░█░█▀█░█▀█░█▀█░█▀█░▀░▀░▀ │\n' +
            '│ ░▀░▀░▀▀▀░▀░▀░▀░▀░▀░▀░░░▀▀▀░▀░▀░░░░▀░░▀▀▀░░░▀▀▀░▀▀▀░▀▀▀░▀░░░▀▀▀░▀░▀░▀░▀░▀░▀░▀░▀░▀░▀░▀ │\n' +
            '└──────────────────────────────────────────────────────────────────────────────────────┘');
    },
};