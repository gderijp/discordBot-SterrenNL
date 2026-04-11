const { SlashCommandBuilder } = require("discord.js");
const RadioSession = require("./radioSession");
const {
    VoiceConnectionStatus,
    entersState,
    joinVoiceChannel,
    getVoiceConnection,
} = require('@discordjs/voice');

const MESSAGES = {
    NOT_IN_VC: 'Moet je wel in een channel zitten mongool',
    JOINING: 'Ik join hoor wacht effe',
    CONNECTION_FAILED: 'Kon niet verbinden met de voice channel :(',
};

const CONFIG = {
    CONNECTION_TIMEOUT: 30_000,
};

function validateUserInVoiceChannel(interaction) {
    return interaction.member?.voice?.channel;
}

async function connectToVoiceChannel(voiceChannel) {
    // destroy existing
    const existing = getVoiceConnection(voiceChannel.guild.id);
    if (existing) existing.destroy();

    // create new
    const connection = joinVoiceChannel({
        channelId: voiceChannel.id,
        guildId: voiceChannel.guild.id,
        adapterCreator: voiceChannel.guild.voiceAdapterCreator,
    });

    await entersState(connection, VoiceConnectionStatus.Ready, CONFIG.CONNECTION_TIMEOUT);

    return connection;
}

async function deleteStartMessage(startMessage) {
    try {
        if (startMessage) {
            await startMessage.delete();
        }
    } catch (err) {
        console.error('Could not delete start message:', err);
    }
}

// command export
module.exports = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription(`Joins your voice channel for a little party!`),

    async execute(interaction) {
        // check if user is in channel
        const voiceChannel = validateUserInVoiceChannel(interaction);
        if (!voiceChannel) {
            return interaction.reply({
                content: MESSAGES.NOT_IN_VC,
                ephemeral: true,
            });
        }

        // show join msg
        const startMessage = await interaction.reply(MESSAGES.JOINING);

        try {
            // connect to voice
            const connection = await connectToVoiceChannel(voiceChannel);

            await deleteStartMessage(startMessage);

            // create and start radio
            const session = new RadioSession(
                connection,
                interaction.channel,
                voiceChannel,
                interaction.client
            );

            await session.start();
        } catch (err) {
            console.error('Play error:', err);
            await interaction.followUp(MESSAGES.CONNECTION_FAILED);
        }
    }
}