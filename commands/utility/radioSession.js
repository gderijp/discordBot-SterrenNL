const { Readable } = require("node:stream");
const cheerio = require("cheerio");
const iconv = require("iconv-lite");
const {
    createAudioPlayer,
    createAudioResource,
    StreamType,
} = require("@discordjs/voice");
const CONFIG = {
    RADIO_URL: 'https://icecast.omroep.nl/radio2-sterrennl-mp3',
    INFO_ENDPOINT: 'http://live.dabmonitor.nl:8692/data/8001/8212',
    FETCH_TIMEOUT: 5000,
    MAX_INACTIVITY_SECONDS: 300,
    INFO_UPDATE_INTERVAL: 1000,
    CONNECTION_TIMEOUT: 30_000,
};

const MESSAGES = {
    NOT_IN_VC: 'Moet je wel in een channel zitten mongool',
    JOINING: 'Ik join hoor wacht effe',
    CONNECTION_FAILED: 'Kon niet verbinden met de voice channel :(',
    FETCHING_INFO: 'Info ophalen...',
    BOT_LEAVING: 'Zomaar laat je me alleen :(',
};

class RadioSession {
    constructor(connection, channel, voiceChannel, client) {
        this.connection = connection;
        this.channel = channel;
        this.voiceChannel = voiceChannel;
        this.client = client;
        this.player = createAudioPlayer();
        this.infoMessage = null;
        this.updateInterval = null;
        this.inactivityCount = 0;
        this.prevTitle = '';
        this.isActive = true;

        this.setupPlayerErrorHandler();
    }

    setupPlayerErrorHandler() {
        this.player.on('error', error => {
            console.error('Audio player error:', error.message);
        });
    }

    async start() {
        try {
            // Fetch the stream in Node and pipe it into ffmpeg's stdin. The
            // ffmpeg-static Linux build is statically linked and cannot resolve
            // hostnames itself, so ffmpeg must never be given the URL directly.
            const response = await fetch(CONFIG.RADIO_URL);
            if (!response.ok || !response.body) {
                throw new Error(`Radio stream returned HTTP ${response.status}`);
            }

            const resource = createAudioResource(Readable.fromWeb(response.body), {
                inputType: StreamType.Arbitrary,
            });

            this.connection.subscribe(this.player);
            this.player.play(resource);
            console.log('Jan paparazzi is erbij hoor!')

            // info msg
            this.infoMessage = await this.channel.send(MESSAGES.FETCHING_INFO);

            await this.updateInfo();

            this.startUpdateLoop();
        } catch (err) {
            console.error('Failed to start radio:', err);
            throw err;
        }
    }

    /**
     * Update radio info every interval
     */
    startUpdateLoop() {
        if (this.updateInterval) clearInterval(this.updateInterval);

        this.updateInterval = setInterval(async () => {
            await this.updateInfo();
            await this.checkInactivity();
        }, CONFIG.INFO_UPDATE_INTERVAL);
    }

    /**
     * Fetch and display current song info
     */
    async updateInfo() {
        if (!this.infoMessage || !this.isActive) return;

        try {
            const radioInfo = await this.fetchRadioInfo();

            if (radioInfo && radioInfo.title !== this.prevTitle) {
                this.prevTitle = radioInfo.title;

                const content = `Nu op **SterrenNL**:\n**${radioInfo.artist}** - *${radioInfo.title}*`;
                // TODO: fix image file
                // const files = radioInfo.imageUrl ? [radioInfo.imageUrl] : [];

                await this.infoMessage.edit({ content });
            }
        } catch (err) {
            if (err.name !== 'TimeoutError' && err.cause?.code !== 'ETIMEDOUT') {
                console.error('Info update failed:', err);
            }
        }
    }

    /**
     * Fetch radio info from endpoint
     */
    async fetchRadioInfo() {
        const response = await fetch(CONFIG.INFO_ENDPOINT, {
            signal: AbortSignal.timeout(CONFIG.FETCH_TIMEOUT),
        });

        const buffer = await response.arrayBuffer();
        const html = iconv.decode(Buffer.from(buffer), 'latin1');
        const $ = cheerio.load(html);

        const artistEl = $('b[title="ITEM.ARTIST"]').first();
        const titleEl = $('b[title="ITEM.TITLE"]').first();
        const imageEl = $('img').first();

        if (!artistEl.length || !titleEl.length) return null;

        const artist = artistEl.text().trim();
        const title = titleEl.text().trim();

        let imageUrl = null;
        if (imageEl.length) {
            const rawUrl = imageEl.attr('src').replace(/%2E/, '.');
            imageUrl = `${CONFIG.INFO_ENDPOINT}${rawUrl}`;
        }

        return { artist, title, imageUrl };
    }

    /**
     * Check if call is inactive for too long and if bot should disconnect
     */
    async checkInactivity() {
        const activeMembers = this.voiceChannel.members.filter(m => !m.user.bot);

        if (activeMembers.size > 0) {
            this.inactivityCount = 0;
            return;
        }

        this.inactivityCount++;

        if (this.inactivityCount >= CONFIG.MAX_INACTIVITY_SECONDS) {
            await this.disconnect();
        }
    }

    async disconnect() {
        if (!this.isActive) return;
        this.isActive = false;

        try {
            if (this.updateInterval) {
                clearInterval(this.updateInterval);
            }

            if (this.infoMessage) {
                await this.infoMessage.edit({ content: MESSAGES.BOT_LEAVING });
            }

            this.connection.disconnect();
            await this.channel.send(MESSAGES.BOT_LEAVING);
            console.log('Jan paparazzi left the building');

            // reload play command
            await this.reloadCommand();
        } catch (err) {
            console.error('Disconnect error:', err);
        }
    }

    async reloadCommand() {
        try {
            const command = this.client.commands.get('play');
            if (!command) return;

            delete require.cache[require.resolve('./play.js')];
            const newCommand = require(`./play.js`);
            this.client.commands.set(newCommand.data.name, newCommand);
            console.log(`Command \`${newCommand.data.name}\` is gereload!`);
        } catch (err) {
            console.error('Reload command error:', err);
        }
    }
}

module.exports = RadioSession;