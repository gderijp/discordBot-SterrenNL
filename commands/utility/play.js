const { SlashCommandBuilder } = require("discord.js");
const { VoiceConnectionStatus, entersState, joinVoiceChannel, getVoiceConnection, createAudioPlayer, createAudioResource } = require('@discordjs/voice');
const cheerio = require("cheerio");
const iconv = require("iconv-lite");

const player = createAudioPlayer();
player.on('error', error => {
    console.error('Audio player error:', error.message);
});

let infoMessage = null;
let prevTitle = '';
let interval = null;

module.exports = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Joins your voice channel for a little party!'),
    async execute(interaction) {
        let startMessage = null;
        let inactivityCount = 0;
        let isDestroyed = false;

        // reset vars if bot is restarted
        if (interval) {
            clearInterval(interval);
            interval = null;
        }
        infoMessage = null;
        prevTitle = '';

        // throw error if user is not in voice channel
        if (!interaction.member.voice.channel) {
            return interaction.reply({
                content: 'Moet je wel in een channel zitten mongool',
                ephemeral: true,
            });
        }

        // delete message if info message was loaded
        startMessage = await interaction.reply('Ik join hoor wacht effe');

        // destroy any existing stale connection
        const voiceChannel = interaction.member.voice.channel;
        const existing = getVoiceConnection(voiceChannel.guild.id);
        if (existing) existing.destroy();

        // join vc
        const connection = joinVoiceChannel({
            channelId: voiceChannel.id,
            guildId: voiceChannel.guild.id,
            adapterCreator: voiceChannel.guild.voiceAdapterCreator,
        });

        // wait for connection to be ready
        try {
            await entersState(connection, VoiceConnectionStatus.Ready, 30_000);
        } catch (err) {
            connection.destroy();
            console.error('Voice connection failed:', err);
            return interaction.followUp('Kon niet verbinden met het voice channel :(');
        }

        // remove start message
        if (startMessage) {
            try {
                const fetchedMessage = await interaction.fetchReply();
                if (fetchedMessage) {
                    await startMessage.delete();
                }
            } catch (err) {
                console.error('Start message kon niet worden verwijderd:', err);
            }
        }

        // start the radio
        const resource = createAudioResource('https://icecast.omroep.nl/radio2-sterrennl-mp3');
        connection.subscribe(player);
        player.play(resource);

        console.log('Jan paparazzi is erbij hoor!');

        infoMessage = await interaction.channel.send('Info ophalen...');

        // send info message and delete starting message
        await displayInfo();

        // refresh info message every 5 seconds
        if (interval) clearInterval(interval);
        interval = setInterval(async () => {
            await displayInfo();

            // members var to check how many users are in vc
            let members = voiceChannel.members.map(member => member);
            if (members.length > 1) {
                inactivityCount = 0;
                return;
            }

            inactivityCount++;

            // leave vc if bot is longer alone than maxInactivitySeconds
            const maxInactivitySeconds = 300;
            if (inactivityCount >= maxInactivitySeconds && !isDestroyed) {
                isDestroyed = true;

                clearInterval(interval);

                await infoMessage.edit({
                    content: `Zomaar laat je me alleen :(`
                });

                connection.disconnect();

                await interaction.channel.send(`Zomaar laat je me alleen :(`);
                console.log('Jan paparazzi left the building');

                // reload play command (vanuit reload.js)
                const command = interaction.client.commands.get('play');

                if (command) {
                    delete require.cache[require.resolve(`./${command.data.name}.js`)];

                    try {
                        const newCommand = require(`./${command.data.name}.js`);
                        interaction.client.commands.set(newCommand.data.name, newCommand);
                        console.log(`Command \`${newCommand.data.name}\` is gereload!`);
                    } catch (error) {
                        console.error(error);
                        console.log(`Er ging iets mis met het reloaden van de \`${command.data.name}\` command:\n\`${error.message}\``);
                    }
                }
            }
        }, 1000);
    },
};

/**
 * fetches and updates radio info and image
 * @returns
 */
async function displayInfo() {
    if (!infoMessage) return;

    try {
        const response = await fetch("http://live.dabmonitor.nl:8692/data/8001/8212/", {
            signal: AbortSignal.timeout(5000),
        });
        const buffer = await response.arrayBuffer();
        const html = iconv.decode(Buffer.from(buffer), 'latin1');
        const $ = cheerio.load(html);

        const artistEl = $('b[title="ITEM.ARTIST"]').first();
        const titleEl = $('b[title="ITEM.TITLE"]').first();
        const imageEl = $('img').first();

        if (!artistEl.length || !titleEl.length) return;

        const artist = artistEl.text().trim();
        const title = titleEl.text().trim();

        // skip if title is the same
        if (title === prevTitle) return;
        prevTitle = title;

        let files = [];
        if (imageEl.length) {
            const rawUrl = imageEl.attr('src').replace(/%2E/, '.');
            const imageUrl = `http://live.dabmonitor.nl:8692/data/8001/8212/${rawUrl}`;
            files = [imageUrl];
        }

        if (infoMessage) {
            try {
                await infoMessage.edit({
                    content: `Nu op **SterrenNL**:\n**${artist}** - *${title}*`,
                    files
                });
            } catch (err) {
                console.error('Info message kon niet worden bijgewerkt:', err);
            }
        }
    } catch (err) {
        if (err.name !== 'TimeoutError' && err.cause?.code !== 'ETIMEDOUT') {
            console.error('Fout bij ophalen info:', err);
        }
    }
}