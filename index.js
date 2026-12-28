
const {
    Client,
    GatewayIntentBits,
    SlashCommandBuilder,
    PermissionFlagsBits,
    REST,
    Routes
} = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// 固定投稿先のチャンネルID
const DEFAULT_CHANNEL_ID = 'ここにチャンネルID';

// コマンド設定
const commands = [
    new SlashCommandBuilder()
        .setName('announce')
        .setDescription('お知らせを投稿します')
        .addStringOption(option =>
            option
                .setName('message')
                .setDescription('投稿する文章')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option
                .setName('channel')
                .setDescription('投稿先（省略時は既定チャンネル）')
                .setRequired(false)
        )
        .setDefaultMemberPermissions(
            PermissionFlagsBits.Administrator
        )
        .toJSON()
];

// 起動
client.once('ready', async () => {
    console.log(`${client.user.tag} が起動しました！`);

    const rest = new REST({ version: '10' })
        .setToken(process.env.DISCORD_TOKEN);

    try {
        await rest.put(
            Routes.applicationCommands(client.user.id),
            { body: commands }
        );

        console.log('コマンド登録完了！');
    } catch (error) {
        console.error('コマンド登録エラー:', error);
    }
});

// コマンド処理
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== 'announce') return;

    if (!interaction.memberPermissions?.has(
        PermissionFlagsBits.Administrator
    )) {
        return interaction.reply({
            content: 'このコマンドを使用する権限がありません。',
            ephemeral: true
        });
    }

    const message = interaction.options.getString('message');
    const selectedChannel = interaction.options.getChannel('channel');

    const channelId = selectedChannel?.id || DEFAULT_CHANNEL_ID;

    try {
        const channel = await client.channels.fetch(channelId);

        if (!channel || !channel.isTextBased() || !channel.send) {
            return interaction.reply({
                content: '投稿先チャンネルが無効です。',
                ephemeral: true
            });
        }

        await channel.send({ content: message });

        await interaction.reply({
            content: 'お知らせを投稿しました！',
            ephemeral: true
        });

    } catch (error) {
        console.error(error);

        if (!interaction.replied) {
            await interaction.reply({
                content: '投稿に失敗しました。',
                ephemeral: true
            });
        }
    }
});

// Botログイン
client.login(process.env.DISCORD_TOKEN);
