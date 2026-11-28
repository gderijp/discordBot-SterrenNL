# SterrenNL Discord Bot!

## Introduction
SterrenNL Discord Bot is a perfect bot for your dutch weekend parties!
Once added to a voice channel you've joined, SterrenNL-Bot will stream the radio station SterrenNL live!

## Features
This bot has multiple features commands:
1. `/play`: If the user is connected to a voice channel, run this command and the bot will join your party and instantly stream the radio live!
2. `/leave`: Make the bot stop playing, and disconnect completely from the call
3. `/reload`: If you as a developer have made changes in the code (e.g. editing command functionality) while having the bot running, run this command with the command string as argument to update a command without having to stop the music
4. `/info`: Display information about the current song playing, including artist name.

## Requirements
- Docker or Node.js 22.12 or newer to run it directly

## Installation
1. Clone the repository:
    ```
    git clone https://github.com/gderijp/discordBot-SterrenNL.git
    cd discordBot-SterrenNL
    ```

## Usage
### Out of the box:
1. [Invite the bot to your server](https://discord.com/oauth2/authorize?client_id=1370424211725615134&permissions=8&integration_type=0&scope=bot+applications.commands)
(Currently not 24/7 live, might be added later)

### Create your own bot:
1. Create a new bot [here](discord.com/developers/applications).
    1. After creation, insert your bot's token and client id in the right fields in `.env.example`
    2. Rename `.env.example` to `.env`

2. Run with Docker (recommended):
    ```
    make up
    ```
    Builds and starts the bot in the foreground; slash commands are registered automatically on startup.

3. Or run with Node.js:
    ```
    npm install
    node .
    ```
    Then register the slash commands once:
    ```
    node deploy-commands.js
    ```

### Note
- If you want to edit or add a command to your bot (while it's not running), run `deploy-commands.js` so the commands get updated in discord:
```
node deploy-commands.js
```
When running with Docker this happens automatically on every container start.
- If you wish to change the radio station, I advise you to visit [this site](https://www.webradiostreams.nl/) or other sites with a mp3-link to listen to the radio live. After finding your favorite station, change `RADIO_URL` in `commands/utility/radioSession.js` to your preferred station.
- When running with Docker, code changes only take effect after rebuilding:
```
make up
```

## Notes
Contributions are welcome! If you find any bugs, feel free to let me know (or pretend they don't exist :p).
