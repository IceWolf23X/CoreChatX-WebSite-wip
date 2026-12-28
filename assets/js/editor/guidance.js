/* English help for the published 2026.3.7 defaults. Content is separate from all editable values.
 * Sources: synced-configs, the corresponding Paper/Velocity articles, quick install and reload guidance.
 * Only exact catalog paths receive this guidance. Imported extensions never inherit rules by suffix.
 */
(function (root) {
  'use strict';
  const files = {
    'paper/config.yml': ['Server setup', 'Choose where player data lives, then set the server identity and optional integrations.'],
    'paper/chat.yml': ['Chat appearance', 'Write the public chat line, format mentions and set delays between messages. Try a sample in Chat preview.'],
    'paper/channels.yml': ['Chat channels', 'Choose who can speak and listen, how far messages travel and which channels can reach external bridges.'],
    'paper/messages.yml': ['Player messages', 'Edit the feedback players see. Keep the placeholders you want CoreChatX to fill in. Changing a message does not enable its feature.'],
    'paper/pings.yml': ['Mentions & pings', 'Choose how alerts reach players. Define group triggers and who may use or receive them.'],
    'paper/filter.yml': ['Word filter', 'Choose words to censor before delivery and decide whether hovering reveals the original.'],
    'paper/chatitems.yml': ['Item & image previews', 'Set sharing shortcuts, the lifetime of in-game previews and how items look on Discord. Incoming Discord media has separate controls.'],
    'paper/keywords.yml': ['Interactive keywords', 'Turn literal chat shortcuts into formatted text with optional hover or click behavior. The editor never runs actions.'],
    'paper/chatbubbles.yml': ['Chat bubbles', 'Control floating messages above players. Check channel visibility before enabling bubbles in a private conversation.'],
    'paper/privacy.yml': ['Player privacy', 'Set private message defaults and what happens when one player ignores another.'],
    'paper/moderation.yml': ['Chat moderation', 'Configure mutes, repeated messages and excessive capitals. Public and private messages have separate repeat histories.'],
    'paper/storage.yml': ['Paper storage', 'In standalone mode, Paper owns player data. On a network, configure shared storage on Velocity. Selecting MySQL does not move existing data.'],
    'paper/discord.yml': ['Discord on Paper', 'Use for standalone chat and account links. With Velocity, configure those on the proxy. A backend can still run its own console bot.'],
    'paper/telegram.yml': ['Telegram bridge', 'Paper handles Telegram even on a network. Choose outbound chats and explicitly map each incoming chat or topic.'],
    'paper/locales/en_us.yml': ['English translations', 'Customize US English wording. Keep command names and the placeholders your translation needs.'],
    'velocity/velocity-config.properties': ['Network setup', 'Match each Paper network group to Velocity. When using multiple groups, map each backend to its authorized group.'],
    'velocity/velocity-discord.yml': ['Discord on Velocity', 'Configure the network bot, account linking and routes for proxy groups. Paper still checks channel permissions.'],
    'velocity/velocity-messages.yml': ['Network announcements', 'Control joins and departures announced by Velocity. Choose Network in the Paper announcement settings for proxy-wide messages.'],
    'velocity/velocity-storage.yml': ['Network storage', 'Velocity owns shared player data in proxy mode. Keep the storage identity stable across restarts. Changing backend does not migrate data.'],
    'generated/velocity-advancements.properties': ['Advancement service', 'Velocity generates this disabled template. Match each backend to its group and distinct credential before enabling progress sync.']
  };
  const registry = new Map();
  const paper = 'paper/config.yml', proxy = 'velocity/velocity-config.properties';
  const discord = ['paper/discord.yml', 'velocity/velocity-discord.yml'];
  const storage = ['paper/storage.yml', 'velocity/velocity-storage.yml'];
  const messages = ['paper/messages.yml', 'paper/locales/en_us.yml'];
  const announcements = [paper, 'velocity/velocity-messages.yml'];

  /** Share editorial rules only between explicitly named files or repeated sections. */
  function section(ids, prefix, entries) {
    for (const id of [ids].flat()) {
      if (!registry.has(id)) registry.set(id, new Map());
      for (const [key, [title, description]] of Object.entries(entries)) {
        const path = prefix && key ? prefix + '.' + key : prefix || key;
        registry.get(id).set(path, { title, description });
      }
    }
  }

  section(paper, '', {
    deployment: ['Server connection', 'These settings determine how this server connects and where player data lives.'],
    'deployment.mode': ['How do players connect?', 'Choose Standalone for one server or Velocity for a group of connected servers.'],
    'deployment.require-full-restart-on-mode-change': ['Restart after changing mode', 'Keep this setting on. A reload keeps the current server identity. Changing this flag alone does not switch a running server to another mode.'],
    'deployment.server-id': ['Server name on the network', 'Paper uses this name for routing and bridge labels. On a network, enter the unique name registered for this backend in Velocity, such as survival-a.'],
    'deployment.network-channel': ['Network group', 'Choose which servers share chat and player settings. In proxy mode this must match the group assigned to this server in Velocity. This is separate from a chat channel.'],
    'deployment.bridges-allowed': ['Allow chat bridges', 'Let configured Discord and Telegram bridges exchange chat. Each bridge has its own switch. A Discord console bot runs separately.'],
    'deployment.network-features-allowed': ['Enable communication with Velocity', 'Turn this on for cross-server chat, private messages, player lists and proxy data. With it off, a proxy-mode backend can start without exchanging data.'],
    'deployment.proxy-peer-allowlist': ['Allowed proxy addresses', 'Optional in proxy mode. List exact numeric addresses of the connecting proxy, without hostnames or ports. An empty list adds no address filter. Any invalid entry blocks incoming proxy messages.'],
    'deployment.pending-pm-timeout-seconds': ['Remote message timeout', 'How long to wait for a private message delivery result from another server. This is separate from the delay between messages. Minimum 5 seconds.'],
    debug: ['Diagnostic logging', 'Use extra diagnostic output when investigating unexpected behavior. Keep the normal logging level for everyday operation.'],
    hooks: ['Plugin integrations', 'These switches let CoreChatX use plugins already installed on Paper. They do not install them.'],
    'hooks.placeholderapi': ['Resolve PlaceholderAPI values', 'Fill placeholders in configured formats when PlaceholderAPI and the relevant expansion are installed.'],
    'hooks.luckperms': ['Use LuckPerms groups', 'Read the primary group and rank prefix from LuckPerms when present. Chat appearance defines group formats and a fallback prefix.'],
    'hooks.premiumvanish': ['Respect PremiumVanish', 'Suppress join, first-join and leave announcements for players hidden by PremiumVanish when it is installed.'],
    logging: ['Activity logs', 'Choose which events appear in server logs. Consider who can read logged conversations.'],
    'player-data': ['Saving player preferences', 'Paper manages these saves for standalone servers. Velocity manages shared data on a network.'],
    'player-data.auto-save-on-disable': ['Save again on shutdown', 'Allow a fallback save when Paper disables the plugin in standalone mode. Player toggles still save immediately.'],
    'nicknames.change-only-colors': ['Keep the account name', 'When on, players can restyle their name but the visible letters must match their Minecraft username. Off allows a different nickname.'],
    'nicknames.allow-special-characters': ['Allow extra characters', 'Off limits the unformatted name to letters A–Z, digits and underscores. Turn on for other characters if your naming policy permits them.'],
    'join-quit.mode': ['Who announces joins and departures?', 'Local announcements belong to this Paper server. Network announcements use Velocity and its message file when Paper is in proxy mode.'],
    'advancement-sync': ['Shared advancement progress', 'Optional for a Velocity group. Use matching builds and one sync provider. Existing progress merges as players visit each backend. Restart after changing these settings.'],
    'advancement-sync.enabled': ['Sync progress and announcements', 'Enable on every participating Paper backend only after setting up the Velocity advancement service. Keep off for independent worlds.'],
    'advancement-sync.endpoint': ['Velocity service address', 'Point Paper to its advancement service. The default loopback URL is for the same network namespace. Remote services require HTTPS.'],
    'advancement-sync.token': ['Backend credential reference', 'Use a distinct credential for this backend matching its Velocity entry. Keep the environment placeholder here and configure its value outside the editor.'],
    'death-messages': ['Death announcements', 'Local announcements stay on Paper. Sharing between servers is optional.'],
    'death-messages.network-enabled': ['Share public deaths with the group', 'Send and receive unrestricted death messages in the same Velocity group. Requires proxy mode, network communication and matching builds. Hidden and team-only messages stay local.'],
    reload: ['Reload feedback', 'Choose what the administrator sees after reloading Paper settings.'],
    'reload.show-summary': ['Show a reload summary', 'Show which modules reloaded successfully to the command sender. Edit its wording in Player messages.']
  });
  for (const [key, label] of Object.entries({ 'public-chat':'Public chat', 'private-messages':'Private messages', broadcasts:'Broadcasts', reload:'Configuration reloads', errors:'Plugin errors' })) {
    section(paper, 'logging', { [key]: ['Log ' + label.toLowerCase(), 'Include ' + label.toLowerCase() + ' in the server log for later review. This controls logging, not delivery.'] });
  }
  section([paper, proxy], '', {
    'update-check': ['Update notices', 'Check for releases in the background. CoreChatX does not install updates.'],
    'update-check.enabled': ['Check for updates', 'Announce published builds at startup and on a schedule. Paper notifies operators and the console. Velocity uses its console.'],
    'update-check.interval-hours': ['Time between checks', 'Set how often to look again while update checks are enabled. The interval is limited to 1–168 hours.']
  });
  section(announcements, '', {
    nicknames: ['Player nicknames', 'Choose how a custom display name differs from the real account name.'],
    'nicknames.prefix': ['Mark custom nicknames', 'Add a marker such as ~ before custom nicknames. Leave blank for no marker. Keep it consistent across Paper and Velocity.'],
    'first-join': ['First visit', 'Give new players a separate welcome and optionally include their arrival number.'],
    'first-join.enabled': ['Use a first-visit welcome', 'Use the first-join message for new players instead of the usual join line. Edit the wording in the matching messages file.'],
    'first-join.counter-enabled': ['Count first visits', 'Track the first-join number for the {count} placeholder. Keep it on if you show that number in the welcome.'],
    'join-quit': ['Joins and departures', 'Decide which player arrivals and departures are announced.'],
    'join-quit.join-enabled': ['Announce arrivals', 'Show the join message when a player enters. The first-visit setting controls the welcome for new players.'],
    'join-quit.quit-enabled': ['Announce departures', 'Show a quit message when a player leaves. Switch off for a quieter chat.']
  });
  section(proxy, '', {
    'network-channel': ['Network groups', 'List comma-separated groups. Paper must use one matching group. For multiple groups, add backend-groups.<server> entries in Text for every participating backend.'],
    'player-directory.chat-completions': ['Suggest player names in chat', 'Offer names and @mentions for players in the same proxy group. Change this to control network suggestions.'],
    'player-directory.tab-entries': ['Show group players in TAB', 'Include group members in the player list where Velocity exposes them. Chat suggestions are independent.'],
    'hooks.premiumvanish': ['Respect PremiumVanish on Velocity', 'Use the installed Velocity plugin to hide vanished players from announcements, directories, TAB and completions.']
  });
  section('generated/velocity-advancements.properties', '', {
    enabled: ['Start the advancement service', 'Keep off until each backend has a group pin and its own matching token reference. Add backend.<name>.group and backend.<name>.token in Text.'],
    port: ['Local service port', 'Velocity listens on loopback. Match the Paper endpoint or the local port used by your HTTPS proxy.']
  });
  section('paper/chat.yml', '', {
    'public-chat': ['Public chat', 'Choose how a player’s name, channel and message appear together. The preview shows which format wins.'],
    'public-chat.enabled': ['Enable public chat', 'Use CoreChatX public chat formatting for player messages. Private messages have separate settings.'],
    'public-chat.format': ['Default chat line', 'Used when the channel and primary group have no format. Keep {message} for the text and {player_nickname} for the display name.'],
    'public-chat.group-formats': ['Formats by LuckPerms group', 'Group names must match the lowercase primary group. A nonblank channel format takes priority.'],
    'public-chat.plugin-prefix': ['Chat label', 'Set the text inserted by {plugin_prefix}. Leave blank for no plugin label.'],
    'public-chat.channel-prefix-format': ['Channel label', 'Style {channel_name} in non-global channels. Include {channel_prefix} in your chat line to display it.'],
    'public-chat.fallback-rank-prefix': ['Rank without LuckPerms', 'Supply a label for {rank_prefix} when LuckPerms is unavailable. Blank leaves the rank out.'],
    mentions: ['Player mentions', 'Control how names are recognized and highlighted. Configure notification delivery under Mentions & pings.'],
    'mentions.enabled': ['Recognize player names', 'Match a player’s name or @name in chat. Turning this off leaves ordinary names as text. Custom pings have their own rules.'],
    'mentions.token-format': ['Mention appearance', 'Style a matched name. Use {player_name} for the account or {player_nickname} for the displayed name.'],
    cooldowns: ['Sending delays', 'Public and private chat can use different wait times.']
  });
  for (const name of ['owner','admin','mod','vip','default']) {
    section('paper/chat.yml', 'public-chat.group-formats', { [name]: [name === 'vip' ? 'VIP chat line' : name[0].toUpperCase()+name.slice(1)+' group chat line', 'Applies to the “'+name+'” primary group when the channel format is blank. Leave empty to use the default chat line. Keep {message} for the chat text.'] });
  }
  for (const [name, label] of [['public','Public chat'],['private-messages','Private messages']]) {
    section('paper/chat.yml', 'cooldowns.'+name, {
      '': [label, 'Control how quickly players can send consecutive messages here.'],
      enabled: ['Require a pause', 'Apply a delay after sending. Switch off to skip this cooldown.'],
      seconds: ['Wait between messages', 'How many seconds players must wait when this delay is enabled. Negative values count as zero.']
    });
  }
  section('paper/channels.yml','', { channels: ['Available channels','Each channel has its own audience, formats and bridge settings. Keep an accessible default channel.'] });
  for (const [name, purpose] of [['global','The starting channel for general conversation.'],['local','By default, players nearby on this server can hear each other.'],['staff','The bundled send and receive permissions limit staff conversations. Review bridge audiences too.']]) {
    section('paper/channels.yml','channels.'+name,{
      '': [name[0].toUpperCase()+name.slice(1)+' channel',purpose],
      enabled: ['Make this channel available', 'Only enabled channels can carry chat. Other backends must also have this channel enabled for network delivery.'],
      default: ['Use as the starting channel', 'Select this when players should start here without a saved channel choice. Check they have access.'],
      shortcut: ['Command shortcut', 'Enter a command name without the slash, such as g for /g. Blank registers no shortcut.'],
      scope: ['Who can hear this channel?', 'Choose whether messages stay nearby, stay on this server or travel to the Velocity group.'],
      radius: ['Hearing distance', 'Set the distance in blocks for nearby chat on this backend. Applies only to the local radius option.'],
      'permission-send': ['Permission to speak', 'Enter the permission a sender must have. Blank adds no send permission for this channel.'],
      'permission-receive': ['Permission to listen', 'Restrict who receives messages. A nonempty receive permission also prevents public chat bubbles here.'],
      'allow-mentions': ['Mentions by source', 'Choose which incoming messages can activate player mentions and custom pings.'],
      'allow-chatitems': ['Allow item previews', 'Let eligible item shortcuts open a snapshot. When off, the shortcuts remain plain text.'],
      'allow-chat-bubbles': ['Allow overhead bubbles', 'Let eligible messages appear above players when bubbles are enabled. Keep private conversations out of view.'],
      'export-to-bridges': ['Share with chat bridges', 'Allow locally sent messages to reach configured Discord or Telegram targets. Check the external audience before sharing.'],
      ignore: ['Ignored players', 'Override the public ignore setting for this channel. Private messages are unaffected.'],
      'ignore.public-chat-mode': ['What happens to ignored messages?', 'Inherit the privacy setting or choose how to handle public messages and their notifications here.'],
      format: ['Channel chat line', 'A nonblank line overrides both the group and default chat formats. Leave blank to use Chat appearance. Include {message} when overriding.'],
      discord: ['Discord routing', 'These format and linking overrides apply only to this channel.'],
      'discord.require-linked-inbound': ['Require a linked sender', 'Use the bridge rule or choose a specific linking requirement for Discord messages entering this channel.'],
      telegram: ['Telegram routing', 'Customize how messages look when moving between Telegram and this channel.']
    });
    for (const source of ['Minecraft','Discord','Telegram']) {
      section('paper/channels.yml','channels.'+name+'.allow-mentions',{ ['from-'+source.toLowerCase()]: ['From '+source, 'Allow mentions and custom pings from '+source+' when their other requirements are met.'] });
    }
    for (const service of ['Discord','Telegram']) {
      section('paper/channels.yml','channels.'+name+'.'+service.toLowerCase(),{
        'outbound-format':['Minecraft to '+service,'Write a custom outgoing line. Blank uses the main '+service+' bridge format.'],
        'inbound-format':[service+' to Minecraft','Customize how incoming messages look. Blank uses '+(service==='Discord'?'the Discord inbound format.':'the regular chat format for this channel.')]
      });
    }
  }

  section('paper/pings.yml','',{
    mentions:['Notification delivery','These switches control how a selected player is alerted. Mention recognition belongs to Chat appearance.'],
    'mentions.notify-sound':['Play a sound','Play the configured mention sound when the recipient allows it. Change sound and volume in Player messages.'],
    'mentions.notify-actionbar':['Show an action bar alert','Show a short notice above the hotbar. Edit the notification text in Player messages.'],
    'custom-pings':['Group pings','Add a trigger for a group of recipients. Sender and recipient permissions are separate.']
  });
  for (const id of ['all','help','staff']) {
    section('paper/pings.yml','custom-pings.'+id,{
      '':['@'+id+' ping','Control who may trigger this ping and which online players it can notify.'],
      trigger:['Trigger word','Players type this exact token in a channel that permits mentions. Keep it distinct from other shortcuts.'],
      'use-permission':['Who can send it','Minecraft senders need this permission. Keep a permission on broad pings to limit who can activate them.'],
      'receive-permission':['Who receives it','Only players with this permission are targets. Blank includes all eligible online players.'],
      'discord-roles':['Allowed Discord roles','Only listed Discord role IDs may activate this ping from Discord. An empty list blocks Discord activation.'],
      'bypass-toggle':['Override personal alert settings','When on, this ping can alert players who turned off sound or action bar notifications. Off respects their choices.'],
      'token-format':['Ping appearance','Style the visible trigger in chat. Keep {trigger} where the matched word should appear.']
    });
  }
  section('paper/filter.yml','',{
    enabled:['Censor blocked words','Replace matching terms and deliver the remaining message. Turn on when you want to mask terms in chat.'],
    'blocked-words':['Words to censor','Review the example list and replace the entries with the words covered by your chat policy.'],
    'replacement-character':['Mask character','Choose the character that appears in place of censored text.'],
    'hover-original':['Original text on hover','Choose whether a reader can reveal a censored term.'],
    'hover-original.enabled':['Reveal the original','When off, hovering does not reveal the original word. Keep off to leave censored words hidden.'],
    'hover-original.text':['Hover label','Format the hint shown when revealing is enabled. The {word} placeholder contains the original term.']
  });
  section('paper/keywords.yml','',{keywords:['Chat shortcuts','Use one or more aliases for each interactive keyword. Channel filters also recognize private-messages.']});
  for (const name of ['discord','rules']) {
    section('paper/keywords.yml','keywords.'+name,{
      '':[name==='rules'?'Server rules':'Discord invitation',name==='rules'?'The sample opens the rules command in game. Check that the command exists on your server.':'Replace the example invitation with your own destination before using it.'],
      enabled:['Recognize this keyword','Turn matching on for eligible senders and channels. Off leaves the shortcut as ordinary text.'],
      tokens:['Words players type','List literal aliases for the same action, including brackets if you want players to type them.'],
      renderer:['Replacement text and action','Set the visible label, hover hint and in-game action with MiniMessage. Review the destination before use.'],
      'allow-placeholderapi':['Resolve placeholders','Allow PlaceholderAPI in this template when the plugin and required expansions are installed.'],
      permission:['Who may use it','Require this permission to trigger the keyword. Blank adds no keyword permission.'],
      'enabled-channels':['Only in these channels','A nonempty list restricts the keyword to these channel IDs. Include private-messages for /msg and /reply.'],
      'disabled-channels':['Excluded channels','List channels where players should see the literal shortcut instead. An empty list excludes none.']
    });
  }
  section('paper/chatbubbles.yml','',{
    enabled:['Show overhead chat','Allow eligible messages to appear over players. Bubbles do not follow per-viewer ignore rules or a smaller chat radius.'],
    'default-enabled':['Start with bubbles on','Choose the initial preference for players who have not set their own bubble preference.'],
    permission:['Bubble permission','Choose which permission players need for bubbles. Review your permission setup before changing it.'],
    'enabled-channels':['Included channels','List channel IDs for bubbles. An empty list adds no inclusion filter. Receive-restricted channels never create bubbles.'],
    'disabled-channels':['Excluded channels','Prevent bubbles for these channel IDs. The default excludes staff chat.'],
    'max-active-bubbles':['Bubbles in a stack','Limit how many messages can appear at once. Use at least one.'],
    'base-height':['Height above the player','Adjust the starting height of the bubble stack if it overlaps names. Use a nonnegative offset.'],
    'stack-offset':['Space between bubbles','Increase the vertical spacing if stacked lines overlap. Use a nonnegative offset.'],
    'max-visible-distance':['Viewing distance','Limit how far away other players can see a bubble. Check this against local chat distance.'],
    'base-duration-ticks':['Starting duration','Choose how many game ticks a short message stays visible before length adds extra time.'],
    'ticks-per-character':['Reading time per character','Add game ticks for each character. Zero adds no extra time.'],
    'max-duration-ticks':['Longest display time','Cap the total display time in game ticks so long messages do not linger.'],
    'max-plain-length':['Message length','Limit the number of unformatted characters in a bubble. Use at least one character.'],
    'max-line-length':['Line width','Set how many characters fit on a line before wrapping. Use at least one.'],
    shadow:['Text shadow','Add a shadow to improve contrast against the world behind the text.'],
    'see-through':['See through blocks','Choose whether bubbles can be seen through obstructions. Consider who should be able to read them.'],
    'text-color':['Text color','Enter a six-digit hex color such as #FFFFFF. Choose a color that contrasts with the background.'],
    'background-color':['Background color','Use the eight-digit hex background value. The leading pair controls opacity.'],
    'hide-while-sneaking':['Hide while sneaking','Hide overhead chat when the speaker is sneaking.'],
    'hide-if-invisible':['Hide invisible speakers','Suppress bubbles for invisible players so a message does not reveal their position.'],
    'world-filter':['World exclusions','Choose worlds where floating chat should not appear.'],
    'world-filter.enabled':['Apply world exclusions','Turn this on to use the excluded world names below.'],
    'world-filter.disabled-worlds':['Excluded worlds','Enter world names to omit when world exclusions are enabled. Empty excludes none.'],
    renderer:['Bubble content','Control the text players see above the speaker.'],
    'renderer.format':['Bubble layout','Place {message} where the chat text should appear. The default shows the message alone.']
  });
  section('paper/privacy.yml','',{
    'private-messages':['Private messages','Set the initial messaging preference and the permission for staff exceptions.'],
    'private-messages.enabled-by-default':['Accept private messages initially','Choose the preference used before a player changes their own private message setting.'],
    'private-messages.allow-staff-bypass':['Allow a staff exception','Permit authorized staff to bypass the private message restriction. Check the permission below before enabling.'],
    'private-messages.staff-bypass-permission':['Staff permission','Choose the permission required for the exception. Assign it only to the intended staff group.'],
    ignore:['Ignoring players','Ignore blocks private messages. Decide separately what it does in public channels.'],
    'ignore.enabled':['Enable ignore commands','Let players manage who they ignore. Use the settings below to control limits and public chat.'],
    'ignore.max-ignored-players':['Ignore list size','Set how many players a person can ignore. Adjust the limit to suit your community size.'],
    'ignore.public-chat-mode':['Ignored messages in public chat','Set the server policy. A channel can override it without changing private messages.'],
    'ignore.block-mentions-from-ignored':['Legacy mention blocking','Keep on for the notifications-only policy. Turning it off disables that policy but does not override hidden messages.']
  });
  section('paper/moderation.yml','',{
    mute:['Individual mutes','Choose how staff mutes affect a specific player.'],
    'mute.enabled':['Allow player mutes','Enable staff mute commands for individual players. Global chat mute has its own switch.'],
    'mute.block-private-messages':['Include private messages','Apply a player’s mute to /msg and /reply as well as public chat.'],
    'mute.default-reason':['Fallback reason','Show this wording when a staff member does not provide a mute reason.'],
    mutechat:['Server-wide mute','Pause conversation across public chat.'],
    'mutechat.enabled':['Allow a global chat mute','Make the staff chat-mute command available. This switch does not itself mute chat.'],
    'anti-repeat':['Repeated messages','Check accepted messages separately for public chat and private conversations.'],
    'anti-repeat.enabled':['Check for repeats','Use recent message history to limit repeated messages. Rejected private messages do not enter history.'],
    'anti-repeat.history-window':['Messages to remember','Set the number of recent messages to check. The minimum is one.'],
    'anti-repeat.block-identical':['Block exact repeats','Reject identical messages found in recent history when repeat checks are enabled.'],
    'anti-caps':['Excessive capitals','Set the length and proportion of uppercase text that trigger the rule.'],
    'anti-caps.enabled':['Check capital letters','Apply the uppercase rule to public and private messages. Adjust the two thresholds below first.'],
    'anti-caps.min-length':['Minimum length to check','Skip messages shorter than this many characters. The minimum is one.'],
    'anti-caps.max-uppercase-ratio':['Allowed uppercase share','Use a fraction from 0 to 1. For example, 0.7 represents 70% uppercase.']
  });
  section(storage,'',{
    storage:['Player data storage','Keep YAML for file storage. Existing data needs a verified migration and backup before any backend change.'],
    'storage.backend':['Where should player data live?', 'YAML uses files. MySQL requires a working database and matching schema. Selecting it does not copy data or fall back to YAML on failure.'],
    'storage.namespace':['Dataset namespace','Identifies the data set across restarts. Keep the existing name when reconnecting to the same data.'],
    'storage.scope':['Standalone dataset','Identifies this Paper data set inside its namespace. Keep the same scope when moving storage.'],
    'storage.operation-timeout-ms':['Proxy storage deadline','Time allowed for proxy data and Discord operations, from 1,000 to 60,000 milliseconds. This does not change the network reply timeout.'],
    'storage.mysql':['MySQL connection and capacity','Only used with MySQL. Check the final JDBC driver, TLS configuration and a restorable backup before switching.'],
    'storage.mysql.host':['Database host','Use the hostname supplied by the database host. The default loopback address works only for a locally reachable database.'],
    'storage.mysql.port':['Database port','Match the port your database listens on. This is separate from the Minecraft server port.'],
    'storage.mysql.database':['Database name','Enter the database provisioned for CoreChatX. Use a separate database for rehearsal.'],
    'storage.mysql.username':['Database user','Use the database account assigned to CoreChatX. It needs access to the selected schema.'],
    'storage.mysql.password':['Inline password fallback','Keep this empty in shared files. Supply the actual password through the configured server environment variable.'],
    'storage.mysql.password-env':['Password variable name','Enter the variable name only. Its nonblank value takes precedence over the inline password at startup.'],
    'storage.mysql.ssl-mode':['Database TLS mode','VERIFY_IDENTITY checks the certificate and host identity. Confirm the final driver and certificate setup with your host.'],
    'storage.mysql.connect-timeout-ms':['Connection wait','Limit the wait for a database connection in milliseconds. Review when diagnosing connection delays.'],
    'storage.mysql.validation-timeout-ms':['Connection check timeout','Limit how long the pool can spend validating a connection, in milliseconds.'],
    'storage.mysql.query-timeout-seconds':['Query timeout','Set the time limit in seconds for database queries. Review slow queries before adjusting.'],
    'storage.mysql.maximum-pool-size':['Connection limit','Cap simultaneous database connections for this instance. Check the limit with your host.'],
    'storage.mysql.minimum-idle':['Idle connections','Set how many connections the pool aims to keep ready between requests.'],
    'storage.mysql.max-lifetime-ms':['Connection lifetime','Set how long a pooled connection can live in milliseconds. Match your database host’s connection policy.'],
    'storage.mysql.keepalive-time-ms':['Keepalive interval','Set the interval for keeping idle connections alive, in milliseconds. Check idle timeouts with your host.'],
    'storage.mysql.executor-threads':['Database workers','Choose how many workers process database tasks. Use at least one and no more than the connection limit.'],
    'storage.mysql.executor-queue-capacity':['Waiting task limit','Limit queued database tasks. Additional work can be rejected when the queue is full.'],
    'storage.mysql.login-hydration-timeout-ms':['Login data deadline','Limit how long Paper waits for a player’s stored settings during login.'],
    'storage.mysql.operation-timeout-ms':['Storage operation deadline','Limit how long Paper waits for a MySQL operation to finish.'],
    'storage.mysql.unavailable-message':['Storage outage message','Tell players what to do when their data cannot be loaded. Keep the message free of database details.'],
    'storage.mysql.shutdown-timeout-ms':['Shutdown wait','Set the time allowed for storage work to finish during shutdown, in milliseconds.'],
    'storage.mysql.lease-duration-ms':['Ownership lease duration','How long the storage owner holds its lease in milliseconds. Review together with the renewal interval.'],
    'storage.mysql.lease-renew-interval-ms':['Lease renewal interval','How often the active storage owner renews its lease, in milliseconds. Review with the lease duration.'],
    'storage.mysql.schema-auto-migrate':['Manage database tables at startup','Allow CoreChatX to install required schema versions. If managed externally, versions V1 through V4 must already be present. This does not import YAML.']
  });
  section('paper/telegram.yml','telegram',{
    '':['Telegram bot','Configure bot delivery on Paper. Keep it off until the bot and destinations are ready.'],
    enabled:['Enable the Telegram bridge','Allow the Paper bridge to use the Bot API. Also requires chat bridges in Server setup.'],
    'bot-token':['Bot credential','Keep this blank here. Configure the bot privately on the server before activation.'],
    'default-chat-id':['Fallback chat','Use a Telegram chat ID or supported @username when no channel target is configured.'],
    format:['Outgoing chat line','Choose how Telegram displays the Minecraft source, channel, sender and plain message.'],
    outbound:['Minecraft to Telegram','Direct each Minecraft channel to a Telegram chat or forum topic.'],
    'outbound.channel-targets':['Channel destinations','Identify each destination by the matching CoreChatX channel name.'],
    inbound:['Telegram to Minecraft','Route messages only from chats and topics intended for the server.'],
    'inbound.enabled':['Receive Telegram messages','Start long polling for incoming messages. Configure allowed routes first.'],
    'inbound.timeout-seconds':['Polling timeout','How long a Telegram update request can wait in seconds.'],
    'inbound.retry-delay-seconds':['Pause between polls','Wait this many seconds between normal polling cycles.'],
    'inbound.error-backoff-seconds':['Retry after errors','Wait this many seconds after a failed request or unreadable response.'],
    'inbound.skip-pending-on-start':['Skip queued messages','Leave on to avoid replaying pending Telegram messages when the bridge starts.'],
    'inbound.max-length':['Incoming length limit','Limit how many characters a Telegram message can contribute to Minecraft chat.'],
    'inbound.allow-unmapped-chats':['Legacy fallback for unmapped chats','The default drops unknown chats and topics. Keep it off and map approved sources explicitly.'],
    'inbound.default-channel':['Fallback Minecraft channel','Used only for the legacy unmapped chat fallback. Explicit routes select their own destination.'],
    'inbound.display-name-format':['Incoming sender label','Use {sender_name} for the Telegram sender and {source} to identify the bridge.'],
    'inbound.debug-route-detection':['Log detected routes','Use route diagnostics while identifying the chat and topic keys for your mappings.'],
    'inbound.routes':['Approved incoming routes','Map chatId or chatId:messageThreadId to a CoreChatX channel. No route is configured initially.']
  });
  for (const id of ['global','staff']) {
    section('paper/telegram.yml','telegram.outbound.channel-targets.'+id,{
      '':[id==='global'?'Global chat':'Staff chat','Set the destination for this channel. Check the Telegram audience before sharing.'],
      'chat-id':['Target chat','Choose the Telegram destination for this channel. A blank entry leaves no specific chat ID here.'],
      'message-thread-id':['Forum topic','Use a positive ID for a Telegram forum topic. Zero selects no specific topic.']
    });
  }

  const items = 'paper/chatitems.yml';
  section(items,'',{
    tokens:['Sharing shortcuts','Players type these aliases to share snapshots. Without the matching permission, the token stays plain text.'],
    'tokens.item.map-token-format':['Filled map label','Shown for a held filled map. Sharing also requires corechatx.chatitem.map.'],
    'tokens.item.shulker-token-format':['Shulker label','A held shulker uses this label when the sender has corechatx.chatitem.shulker.'],
    previews:['In-game previews','Configure how long saved items and temporary offhand displays remain available. Reload clears snapshots.'],
    'previews.expire-after-minutes':['Snapshot lifetime','Set the lifetime of clickable item snapshots in minutes. Old previews can expire earlier after reload or under load.'],
    'previews.map':['Filled maps','Show shared maps temporarily in the viewer’s offhand.'],
    'previews.map.enabled':['Display held maps','Use the map preview for eligible filled maps. Off uses the legacy item preview.'],
    'previews.map.duration-seconds':['Map display time','Show the map for 1–60 seconds at most. Snapshot expiry can end the display earlier.'],
    'previews.discord-images':['Discord media in Minecraft','Add a clickable eye beside eligible incoming attachments. Downloads start only after a click in game.'],
    'previews.discord-images.enabled':['Show the preview eye','Let players open eligible Discord media in their offhand. Turning this off leaves original attachment links.'],
    'previews.discord-images.ttl-seconds':['Eye lifetime','Keep a link usable for 5–600 seconds. The Discord signature may expire first.'],
    'previews.discord-images.duration-seconds':['Media display time','Use 1–60 seconds, limited by the remaining link lifetime.'],
    'previews.discord-images.max-per-message':['Eyes per message','Choose how many distinct eligible attachments get a preview eye, from 1 to 10.'],
    'previews.titles':['In-game window titles','Use {player_name} for the owner’s username or {player_nickname} for their visible name.'],
    'discord-images':['Minecraft images on Discord','These settings affect outgoing PNGs. Incoming previews are configured separately above.'],
    'discord-images.enabled':['Attach item images','Add images to exported messages when Discord and channel export are enabled. Off keeps in-game item previews available.'],
    'discord-images.max-images-per-message':['Attachments per message','Set the number of unique item images. The protocol allows at most three.'],
    'discord-images.embed':['Discord presentation','Set titles and detail lines separately for each item type.'],
    'discord-images.embed.title':['Image titles','Blank hides a title. The held item title is drawn in the image itself.'],
    'discord-images.embed.description':['Image details','Each entry adds a line. Empty lists omit details. Editing the stock item template selects the placeholder layout.'],
    'discord-images.item-menu':['Item inspection menu','Let a Discord viewer inspect a slot in a shared container. The result is visible only to that viewer.'],
    'discord-images.item-menu.enabled':['Offer inspection menus','Add dropdowns below eligible images other than the single held item. They expire with the preview.'],
    'discord-images.item-menu.placeholder':['Menu prompt','Tell the viewer what to choose before they pick a slot.'],
    'discord-images.item-menu.label-format':['Slot label','Show the slot number and item name in each option. Discord limits labels to 100 characters.'],
    'discord-images.item-menu.description-format':['Slot details','Show details such as {amount} and {material} under each option. Leave blank to omit.'],
    'discord-images.item-menu.expired-message':['Expired menu reply','Explain that a selection arrived after the preview expired.'],
    'discord-images.item-menu.unavailable-message':['Missing item reply','Explain that the selected item can no longer be displayed.'],
    'discord-images.item-menu.busy-message':['Busy menu reply','Ask the viewer to retry when another inspection is in progress or the renderer is busy.'],
    'discord-images.render':['Image appearance','Adjust scaling and the item tooltip layout for outgoing images.'],
    'discord-images.render.scale':['Inventory image scale','Raise the pixel scale for larger inventory images. Larger PNGs take more space.'],
    'discord-images.render.native-tooltip':['Use the visible Paper tooltip','Applies to the stock title and item details. A custom template uses placeholders. Both layouts exclude hidden data.'],
    'discord-images.render.single-item-details-scale':['Item details scale','Scale text, spacing and the base icon together. Zero or less reuses the inventory scale.'],
    'discord-images.render.single-item-details-icon-multiplier':['Icon multiplier','Resize just the item icon while keeping the detail text at its current scale.'],
    'discord-images.assets':['Rendering resources','Manage the assets the server uses to draw Discord previews. The editor downloads nothing.'],
    'discord-images.assets.minecraft-version':['Asset version','Use auto for the running Minecraft version. A fixed version or latest-release selects other assets.'],
    'discord-images.assets.download-vanilla-assets':['Cache vanilla resources','Allow the plugin to obtain client assets for its local rendering cache. Vanilla assets are not in the plugin JAR.'],
    'discord-images.assets.resource-packs':['Custom resource packs','Add resource pack ZIP or folder paths. Relative paths start in the CoreChatX plugin folder.'],
    network:['Remote item requests','A network message carries references. The source backend supplies full snapshots when another server requests them.'],
    'network.request-timeout-seconds':['Remote request timeout','Set how long to wait for the source server in seconds. Minimum one second.'],
    'network.max-snapshots-per-message':['Snapshot references','Limit the number of unique snapshot bundles in a message. The protocol allows at most three.'],
    'network.max-compressed-bytes':['Compressed size limit','Cap the transferred bundle before decompression. Minimum 1,024 bytes.'],
    'network.max-uncompressed-bytes':['Expanded size limit','Limit the unpacked snapshot bundle. Minimum 1,024 bytes.'],
    'network.max-item-bytes':['Individual item size limit','Limit the data for one shared item. Minimum 1,024 bytes.']
  });
  const kinds = {item:'Held item', armor:'Armor and offhand', hotbar:'Hotbar', inventory:'Inventory', enderchest:'Ender chest',map:'Map',shulker:'Shulker box'};
  for (const [id,label] of Object.entries(kinds)) {
    if (!['map','shulker'].includes(id)) section(items,'tokens.'+id,{
      '':[label,'Set the shortcut and access rule for sharing a snapshot of the player’s '+label.toLowerCase()+'.'],
      aliases:['Chat aliases','Each entry is a literal shortcut. Keep brackets if players should type them.'],
      permission:['Sharing permission','Players need this permission to share the '+label.toLowerCase()+' preview.'],
      'token-format':['Clickable label','Choose what players see in chat when a '+label.toLowerCase()+' shortcut becomes a preview.']
    });
    section(items,'previews.titles',{[id]:[label+' title','Name the in-game '+label.toLowerCase()+' preview. Use the owner placeholder to identify who shared it.']});
    section(items,'discord-images.embed.title',{[id]:[label+' title','Label the '+label.toLowerCase()+' image on Discord. Leave blank to omit the title.']});
    if (id!=='map') section(items,'discord-images.embed.description',{[id]:[label+' details','Add ordered detail lines for the '+label.toLowerCase()+' image. Empty lines are omitted.']});
  }

  section(discord,'',{
    'account-linking':['Account linking','Associate Minecraft players with Discord members. Set up the bot before requiring links or roles for entry.'],
    'account-linking.enabled':['Allow account linking','Let players connect their accounts. Setting a login requirement is a separate choice.'],
    'account-linking.sync-mc-name':['Sync Discord nicknames','Set a linked member’s server nickname from Minecraft, using their account name when they have no custom nickname.'],
    'account-linking.require-linked':['Require links for inbound chat','Block unlinked Discord senders from routed Minecraft chat. Channel and route policies can override this.'],
    'account-linking.require-linked-to-play':['Require links to join','Unlinked players receive a link code instead of entry. They cannot join if link verification is unavailable. Test linking first.'],
    'account-linking.required-play-roles':['Roles required to play','Require a linked player to keep an eligible role. Removing the last permitted role can disconnect a player.'],
    'account-linking.required-play-roles.enabled':['Check roles for entry','Requires linking for play, eligible roles and the Discord Server Members Intent. Test before using with players.'],
    'account-linking.required-play-roles.guild-id':['Discord server ID','Select the Discord community where roles are checked. A bot in only one server can use that server automatically.'],
    'account-linking.required-play-roles.role-ids':['Eligible role IDs','Members need at least one listed role. An empty list does not enforce a role requirement.'],
    'account-linking.required-play-roles.deny-if-unverifiable':['Deny unverified roles','When on, players cannot enter if the bot cannot verify their required role. Review availability before requiring roles.'],
    'account-linking.required-play-roles.groups':['Network role overrides','Use Velocity network group IDs for exceptions. Unspecified fields inherit the global policy.'],
    'account-linking.delete-unlinked-messages':['Remove blocked messages','Delete blocked unlinked posts when the bot has Manage Messages in that channel.'],
    'account-linking.dm-unlinked-users':['Explain a blocked post','Send an unlinked Discord user a private explanation when their message is blocked.'],
    'account-linking.code-expire-minutes':['Link code lifetime','Set the number of minutes a player has to finish linking.'],
    'account-linking.allow-offline-linked-players':['Offline Minecraft senders','Allow linked Discord chat while the Minecraft account is offline, subject to resolving stored data and applicable permissions.'],
    'account-linking.enforce-minecraft-mutes':['Honor Minecraft mutes','Apply the linked player’s Minecraft mute to incoming Discord messages.'],
    'account-linking.enforce-channel-send-permission':['Check channel permissions','Require the linked player to have send permission on the target Minecraft channel. Paper performs the permission check.'],
    'account-linking.missing-manage-messages-warning-seconds':['Missing permission warning interval','Limit repeated log warnings in seconds if the bot cannot remove a blocked post.'],
    'account-linking.link-command-name':['Link command name','Pick the Discord slash command name for submitting a link code. Check for conflicts with other bots.'],
    'account-linking.unlink-command-name':['Unlink command name','Pick the Discord slash command name for disconnecting accounts. Keep it distinct from the link command.'],
    'account-linking.messages':['Linking replies','Customize notices for account linking and login checks. Wording does not change the checks.'],
    discord:['Discord bot','Configure the bot connection before enabling a feature. Each mirror and console has its own switch.'],
    'discord.enabled':['Run the chat bot','Use the bot for this platform’s Discord bridge. Leave it off until the account and channel routes are ready.'],
    'discord.bot-token':['Bot credential','Keep credentials out of the editor and shared exports. Configure the bot privately on the server before activation.'],
    'discord.default-channel-id':['Default Discord destination','Use the Discord channel ID for outgoing chat when no specific destination is configured.'],
    'discord.format':['Minecraft to Discord format','Choose how Discord shows Minecraft messages. Channel-specific templates take precedence.'],
    'discord.prevent-mentions-from-minecraft':['Prevent Discord pings','Neutralize Discord mention syntax sent from Minecraft so players cannot ping users or roles through chat.'],
    'discord.channel-overrides':['Outgoing destinations','Map individual CoreChatX channel IDs to Discord channel IDs when they need separate destinations.'],
    'discord.inbound':['Discord to Minecraft','Choose which Discord channels can feed Minecraft and how their messages look.'],
    'discord.inbound.enabled':['Receive Discord chat','Allow messages from configured Discord channels into Minecraft. Review routes and linking rules first.'],
    'discord.inbound.default-channel':['Default Minecraft destination','Select the CoreChatX channel used for default inbound delivery. It must exist on the receiving server.'],
    'discord.inbound.max-length':['Incoming character limit','Limit sanitized incoming text before it reaches Minecraft chat.'],
    'discord.inbound.format':['Incoming chat line','Style the Discord sender and message for Minecraft. Linked users can display their Minecraft name and rank.'],
    'discord.inbound.route-overrides':['Route linking policies','Provide route-specific account linking requirements where the global policy is insufficient.'],
    'discord.inbound.channel-routes':['Incoming destinations','Map Discord channel IDs to CoreChatX channels. On a multi-group network identify the target network group too.'],
    'discord.console':['Remote console','Administrative controls for a separate, restricted channel. Leave this off unless you have deliberately configured access.'],
    'discord.console.enabled':['Enable console access','Allows Discord users to issue server commands. Keep off unless both the destination and authorized audience have been reviewed.'],
    'discord.console.channel-id':['Private console channel','Reserve a dedicated restricted Discord channel. Do not use a public chat destination.'],
    'discord.console.command-prefix':['Command marker','Marks console requests in the console channel. Keep a distinct nonempty marker.'],
    'discord.console.live-log':['Mirror console output','Send live server output to the restricted console channel while the console feature is active. Logs can contain private information.'],
    'discord.console.live-log-format':['Console log appearance','Set how the bot groups and timestamps live output.'],
    'discord.console.live-log-format.max-message-chars':['Log characters per post','Start another Discord post after this many characters of rendered output.'],
    'discord.console.live-log-format.monospace':['Fixed-width logs','Use code blocks to keep columns aligned in log messages.'],
    'discord.console.live-log-format.line-prefix':['Log line label','Add local time to each mirrored line with {date} and {hour}.'],
    'discord.console.live-log-format.date-format':['Date pattern','Set the server’s local date format used by {date} in the line label.'],
    'discord.console.live-log-format.hour-format':['Time pattern','Set the server’s local time format used by {hour} in the line label.'],
    'discord.console.send-command-feedback':['Dispatch confirmation','Send a short acknowledgement after the server receives a console request.'],
    'discord.console.allowed-user-ids':['Authorized users','List only approved administrators. Empty user and role lists do not restrict access to channel writers.'],
    'discord.console.allowed-role-ids':['Authorized roles','Limit console use to explicitly approved roles. Keep the console disabled while access rules are incomplete.'],
    'discord.console.max-response-chars':['Response length','Limit the characters returned in a proxy console response.'],
    'discord.player-list':['Online player list','Show online players on request. On Velocity, the Discord route determines which group to list.'],
    'discord.player-list.enabled':['Answer player list requests','Enable the bot’s online list command. Check where its response will appear.'],
    'discord.player-list.command':['Text command','Set what users type in Discord to request the list. Blank disables text requests.'],
    'discord.player-list.register-slash-command':['Offer a slash command','Register a Discord slash command as another way to request the online list.'],
    'discord.player-list.slash-command-name':['Slash command name','Set the name users select in Discord when registration is enabled.'],
    'discord.player-list.response-visibility':['Who sees the response?', 'Choose a public channel reply, a direct message or a private slash reply. Text requests use a DM for private slash replies.'],
    'discord.player-list.max-players':['Players to show','Limit the length of the list. The overflow line can show how many players were left out.'],
    'discord.player-list.embed':['List appearance','Format the response card and its player rows.'],
    'discord.player-list.embed.color':['List accent color','Use a hex color for the side of the player list card.'],
    'discord.player-list.embed.title':['List title','Add {count} to show the number of online players.'],
    'discord.player-list.embed.empty-description':['Empty list message','Tell the requester when there are no visible online players.'],
    'discord.player-list.embed.line-format':['Player row','Use {player_nickname} to show one player’s display name per row.'],
    'discord.player-list.embed.more-format':['Overflow line','Use {hidden_count} for players left out by the display limit.'],
    'discord.channel-description':['Channel topics','Refresh selected Discord text channel descriptions on a schedule or after player activity.'],
    'discord.channel-description.enabled':['Update topics','Allow the bot to edit the configured topics. Add destinations and descriptions before enabling.'],
    'discord.channel-description.interval-seconds':['Topic refresh interval','Wait between scheduled updates. The minimum is 60 seconds.'],
    'discord.channel-description.triggers':['Refresh after activity','Choose which events request a topic refresh between scheduled updates.'],
    'discord.channel-description.triggers.on-connection':['Refresh after a join','Queue a topic update when a player enters the server or group.'],
    'discord.channel-description.triggers.on-disconnection':['Refresh after a departure','Queue an update when a player disconnects.'],
    'discord.channel-description.triggers.on-group-change':['Refresh after a group change','Update the topics when a player moves between network groups.'],
    'discord.channel-description.triggers.event-debounce-seconds':['Wait after the latest event','Combine rapid changes by waiting this many seconds after the last event.'],
    'discord.channel-description.entries':['Topic destinations','Add one entry per Discord channel with its channel ID and topic text. Use {online} for online counts.'],
    'discord.server-status':['Availability notices','Post separate messages for online and offline states. Review the destinations before enabling them.'],
    'discord.server-status.enabled':['Send status notices','Announce availability changes using the templates below. This includes clean starts and stops.'],
    'discord.server-status.interval-seconds':['Backend check interval','Set how often Velocity checks the registered backends in seconds.'],
    'discord.server-status.offline-threshold':['Failed checks before offline','Choose how many failed checks are needed before announcing an outage.'],
    'discord.server-status.online-threshold':['Successful checks before online','Choose how many successful checks are needed before announcing recovery.'],
    'discord.server-status.proxy.id':['Proxy display name','Supply the label that replaces {server} in the proxy status message.'],
    'discord.server-status.servers':['Status per server','Override the defaults by server ID. Use the registered backend name for network servers.']
  });
  for (const key of ['proxy','default']) {
    const who = key === 'proxy' ? 'proxy' : 'server';
    const prefix = 'discord.server-status.'+key;
    section(discord,prefix,{
      '':[key==='proxy'?'Proxy status':'Default server status','Set the destinations and appearance for '+who+' changes.'],
      enabled:['Include '+who+' notices','Publish '+who+' changes when availability notices are enabled.'],
      channels:['Destination channels',key==='proxy'?'Use Discord channel IDs. Empty uses the default server destinations, then the main Discord destination.':'Use Discord channel IDs. Empty falls back to the main Discord destination.'],
      embed:['Status cards','Customize the online and offline cards separately.']
    });
    for (const state of ['online','offline']) section(discord,prefix+'.embed.'+state,{
      '':[state==='online'?'Online notice':'Offline notice','Configure the card shown when the '+who+' goes '+state+'.'],
      enabled:['Use this card','Control the '+state+' card for this '+who+' when status notices are active.'],
      color:['Status accent color','Choose a hex color to distinguish the '+state+' state.'],
      title:['Status headline','Give the '+state+' notice a short heading.'],
      description:['Status details','Describe the change. Use {server} to include the name of the '+who+'.']
    });
  }
  section(discord,'discord.event-messages',{ events:['Individual event types','Override shared formats for deaths and advancements independently.'] });
  for (const [key,label] of [['connection-messages','Join and leave'],['event-messages','Server event'],['event-messages.events.death','Death'],['event-messages.events.advancement','Advancement']]) {
    const override=key.includes('events.');
    const join=key==='connection-messages';
    const prefix='discord.'+key;
    section(discord,prefix,{
      '':[label+' notices',join?'Mirror accepted Minecraft join, first-join and leave announcements on Discord.':override?'Override the shared event settings for this event.':'Send supported events to Discord. Each event also has its own switch.'],
      enabled:['Mirror '+label.toLowerCase()+' notices',override?'Include this event when the main server event switch is on.':'Allow the bot to post these notices to configured destinations.'],
      channels:['Destinations',join?'List Discord channel IDs. Blank uses the default Discord destination.':override?'An empty list inherits the shared event destinations.':'Select the channels used for these notices.'],
      format:['Plain message','Set the '+label.toLowerCase()+' message outside an embed. '+(override?'Blank inherits the main event format.':'Keep {plain_text} to include the original wording.')],
      embed:['Discord card','Style these notices as a Discord embed.'],
      'embed.enabled':['Use a card','Show '+label.toLowerCase()+' notices in an embed instead of plain text.'],
      'embed.color':['Card accent','Pick the hex color of the stripe along the '+label.toLowerCase()+' card.'],
      'embed.title':['Card heading','Add a heading to the '+label.toLowerCase()+' card. Leave blank for a compact layout.'],
      'embed.description':['Card body','Format the '+label.toLowerCase()+' details. '+(override?'Blank inherits the main event description.':'Use {plain_text} for the original content.')]
    });
  }
  section('paper/discord.yml','discord.event-messages',{channels:['Event channels','List CoreChatX channel IDs. Empty uses enabled channels with bridge export and a Discord target.']});
  section('velocity/velocity-discord.yml','discord.event-messages',{channels:['Event channels','Choose the Discord channel IDs that should receive network events. Check bot access to each destination.']});
  for (const [key,label] of [['join','Join'],['first-join','First visit'],['quit','Departure']]) {
    section(discord,'discord.connection-messages',{
      [key+'-format']:[label+' text','Override the shared connection message for this event. Blank inherits the main format.'],
      ['embed.'+key+'-color']:[label+' color','Set a hex color specific to this event. Blank inherits the card accent.'],
      ['embed.'+key+'-description']:[label+' card body','Customize this event’s card text. Blank uses the shared connection description.']
    });
  }

  // Context-specific captions identify the event, even when two defaults happen to use the same text.
  section(messages,'',{
    prefix:['Shared message label','Choose the prefix inserted wherever a message uses {prefix}. This is separate from the public chat label.'],
    errors:['Command errors','Help players correct a command or understand why it failed.'],
    reload:['Reload results','Feedback for the administrator who reloads Paper.'],
    commands:['Command help','Change the help text without renaming any commands.'],
    'commands.corechatx-help':['CoreChatX help menu','Edit the heading and usage examples in the command list.'],
    locale:['Language choices','Feedback when a player checks or changes their language.'],
    channels:['Channel feedback','Explain switching, visibility and channel access.'],
    privacy:['Player privacy','Tell players how ignore actions and private message settings changed.'],
    'privacy.ignore':['Ignore command','Explain how to select a player to ignore and report the result.'],
    moderation:['Moderation notices','Set player and staff feedback for mutes, filters and chat clearing.'],
    cooldown:['Sending delays','Display the remaining wait after messages sent too quickly.'],
    ping:['Mention alerts','Choose feedback and sounds for players who receive mentions.'],
    'ping.toggles':['Notification preferences','Report the current or newly chosen delivery preference.'],
    'private-messages':['Private conversations','Use distinct formats for each participant and for staff monitoring.'],
    broadcast:['Broadcasts','Style server-wide announcements.'],
    nickname:['Nickname feedback','Explain nickname restrictions and confirm name changes.'],
    discord:['Discord account feedback','Customize the Minecraft messages used during account linking and login checks.'],
    chat:['Chat feedback','Explain why a message could not be delivered.'],
    'join-quit':['Local announcements','Set the welcome and farewell lines used by Paper. Network-wide wording belongs in Velocity messages.'],
    chatitems:['Item and media feedback','Help players open a preview or recover when it cannot be displayed.'],
    updates:['Version notices','Distinguish stable updates from optional test builds.'],
    general:['General feedback','Translate common notices for players using this locale.']
  });

  /** Attach event explanations and reuse them only for the corresponding localized or network notice. */
  function notices(ids, group, events) {
    for (const [key, event] of Object.entries(events)) {
      section(ids,group,{[key]:[event[0],event[1]]});
    }
  }
  notices(messages,'errors',{
    'no-permission':['Permission denied','Explain that the command requires a permission the sender does not have.'],
    'players-only':['Player required','Tell console users that the action must be performed in game.'],
    'player-not-found':['Player offline','Explain why the selected online player could not be found.'],
    'cannot-message-self':['Message to yourself','Explain why players cannot send themselves private messages.'],
    'empty-message':['No readable text','Ask for a message that still has content after filtering.'],
    'no-reply-target':['Nobody to reply to','Tell players to start a conversation before replying.'],
    'invalid-chatitem-id':['Unknown preview','Explain that a requested item preview is no longer available.'],
    'invalid-usage':['Incorrect syntax','Use {usage} to show the expected arguments for a command.'],
    'runtime-storage-unavailable':['Data temporarily unavailable','Ask the player to retry when stored information cannot be accessed.']
  });
  notices(messages,'commands.corechatx-help',{
    header:['Help heading','Introduce the commands listed below.'],
    reload:['Reload example','Show how an administrator reloads Paper settings.'],
    settings:['Settings example','Point players to their personal settings.'],
    locale:['Language example','Show where to put the language tag in the command.'],
    itemcache:['Item cache example','Show the available cache actions in the help menu.']
  });
  notices(messages,'channels',{
    list:['Available channels','Display the list of channels the player can use.'],
    switched:['Channel selected','Confirm which channel will receive the player’s next message.'],
    'not-found':['Unknown channel','Explain that the requested channel name does not exist.'],
    disabled:['Channel unavailable','Tell the player the selected channel is turned off.'],
    'no-send-permission':['Cannot speak here','Explain that sending to this channel requires permission.'],
    'hidden-no-send':['Sending to a hidden channel','Tell players how to make a hidden channel visible before sending.'],
    'hide-success-permanent':['Hidden until restored','Confirm the channel stays hidden until the player unhides it.'],
    'hide-success-temporary':['Hidden for a time','Show which channel was hidden and for how many minutes.'],
    'unhide-success':['Channel restored','Confirm that messages from this channel are visible again.'],
    'not-hidden':['Already visible','Explain that the requested channel was not hidden.']
  });
  notices(messages,'privacy',{
    'ignore-disabled':['Ignore unavailable','Explain that ignore commands are disabled.'],
    'ignore-self':['Ignoring yourself','Tell players they cannot add themselves to their ignore list.'],
    'ignore-limit':['Ignore list full','Show how many players the list can hold.'],
    'already-ignoring':['Already ignored','Explain that the selected player is already on the list.'],
    'not-ignoring':['Player absent from list','Explain that there is no ignore entry to remove.'],
    'ignore-added':['Player ignored','Confirm who the player has just ignored.'],
    'ignore-removed':['Player restored','Confirm removal from the ignore list.'],
    'ignore-list':['Ignored players','Show the current list of ignored names.'],
    'pm-toggled':['Private message preference','Show whether the player now accepts private messages.'],
    'ignore.usage':['Ignore example','Show how to supply a player name to /ignore.'],
    'ignore.self':['Ignoring yourself','Explain why a player cannot ignore themselves.'],
    'ignore.already':['Already ignored','Explain that the player is already on the list.'],
    'ignore.success':['Ignore confirmed','Identify who was added to the ignore list.']
  });
  notices(messages,'moderation',{
    'mute-disabled':['Mute commands unavailable','Explain that individual mutes are disabled.'],
    'mutechat-disabled':['Chat mute unavailable','Explain that staff cannot toggle the global mute.'],
    'muted-public':['Public message blocked','Tell a muted player why public chat is unavailable.'],
    'muted-private':['Private message blocked','Tell a muted player why their private message was refused.'],
    'chat-muted':['Public chat paused','Explain that public chat is temporarily muted for the server.'],
    'chat-muted-toggled':['Global mute changed','Confirm the new chat mute state.'],
    'anti-repeat':['Repeated message','Tell a player why a repeated message was blocked.'],
    'anti-caps':['Too many capitals','Ask the player to reduce uppercase text.'],
    'mute-success':['Mute applied','Confirm who was muted and why.'],
    'unmute-success':['Mute removed','Confirm which player can talk again.'],
    'clear-chat-notice':['Chat cleared','Announce who cleared chat to the affected audience.'],
    'clear-chat-sender':['Clear result','Tell the command sender how many players had their chat cleared.']
  });
  notices(messages,'private-messages',{
    'to-sender':['Sent message','Format the copy the sender sees with the recipient and text.'],
    'to-target':['Received message','Format the copy delivered to the recipient with the sender and text.'],
    spy:['Staff monitor line','Identify both parties in the authorized staff view.'],
    'disabled-target':['Recipient has messages off','Explain that the recipient disabled private messages.'],
    'blocked-by-target':['Contact unavailable','Tell the sender this recipient is not accepting their messages.'],
    'remote-unavailable':['Delivery unavailable','Explain that the proxy could not forward a private message.'],
    'remote-pending':['Waiting for the proxy','Ask the sender to wait while another message is pending.'],
    'received-sound':['Incoming sound','Choose a Minecraft sound name for incoming private messages. This is separate from mention alerts.'],
    'received-volume':['Incoming volume','Adjust how loud the private message sound is.'],
    'received-pitch':['Incoming pitch','Adjust the tone of the private message sound.'],
    'socialspy-on':['Monitoring started','Confirm staff message monitoring is enabled.'],
    'socialspy-off':['Monitoring stopped','Confirm staff message monitoring is disabled.']
  });
  notices(messages,'nickname',{
    changed:['New nickname','Confirm the player’s new visible name.'],
    cleared:['Nickname removed','Tell the player their custom name was cleared.'],
    'changed-other':['Nickname assigned by staff','Confirm which player was given a new nickname.'],
    'cleared-other':['Nickname removed by staff','Confirm whose nickname was cleared.'],
    invalid:['Invalid nickname','Explain the visible name requirements after formatting is removed.'],
    duplicate:['Name taken','Explain a conflict with another nickname or account name.'],
    'name-change-disabled':['Styling only','Explain that the real username must stay visible when only colors may change.'],
    'too-long':['Name too long','Display the limit for visible nickname characters.'],
    realname:['Account lookup','Identify the account behind a custom name.'],
    'realname-not-found':['No matching nickname','Tell the requester no account matches that nickname.']
  });
  notices(messages,'chatitems',{
    'click-to-open':['Open a preview','Explain the click action for a saved snapshot.'],
    expired:['Expired preview','Explain why an old preview link cannot open.'],
    'discord-image-eye':['Preview icon','Choose the symbol players click beside an eligible Discord attachment.'],
    'discord-image-hover':['Preview hint','Explain the temporary offhand display when hovering over the eye.'],
    'discord-image-expired':['Expired image link','Point the viewer back to the original attachment.'],
    'discord-image-too-large':['Image over the limit','Explain that the viewer can still use the original link.'],
    'discord-image-unavailable':['Image unavailable','Explain what to do when an attachment cannot be shown.'],
    'discord-image-busy':['Preview busy','Ask the viewer to wait for the current image to finish.'],
    'map-unsupported-mode':['Map in another game mode','Explain that map previews require Survival or Adventure.'],
    'map-unavailable':['Map unavailable','Suggest closing any open inventory before retrying.']
  });
  const gates = {
    'link-check-unavailable-kick':['Link check unavailable','Explain why a player cannot join while account verification is unavailable.'],
    'link-required-kick':['Link required to join','Tell a player how to finish linking before joining. Keep the command and expiry information.'],
    'missing-required-role-kick':['Discord role required','Explain why a linked player still needs an eligible role to join.'],
    'role-check-unavailable-kick':['Role check unavailable','Ask the player to retry when role verification is unavailable.']
  };
  notices(messages,'discord',{
    ...gates,
    'link-code':['Link instructions','Show the Discord command, link code and time available to complete linking.'],
    'already-linked':['Account already linked','Explain what to do when a Minecraft account is already connected.'],
    'linking-disabled':['Linking turned off','Tell players that linking is disabled on this server.'],
    'link-unavailable':['Link data unavailable','Ask players to retry when their link cannot be read.'],
    'linked-status':['Current Discord account','Show the Discord account connected to this player.'],
    'not-linked':['No Discord link','Tell a player their Minecraft account has no existing link.'],
    unlinked:['Link removed','Confirm the two accounts have been disconnected.'],
    'admin-linked':['Link assigned by staff','Confirm the player and Discord ID paired by the administrator.'],
    'invalid-discord-id':['Invalid Discord ID','Ask for a valid Discord user ID when linking fails.']
  });
  notices(discord,'account-linking.messages',{
    ...gates,
    'unlinked-dm':['Message to unlinked users','Tell users how to link before posting to a restricted channel.'],
    linked:['Link confirmed','Identify the Minecraft player now associated with the Discord account.'],
    unlinked:['Link removed','Confirm the Discord account was disconnected.'],
    unavailable:['Linking unavailable','Ask users to retry when the bot cannot process a link.'],
    'not-linked':['No existing link','Explain that the Discord account has no connected Minecraft player.'],
    'already-linked':['Link conflict','Tell users that one of these accounts already has a link.'],
    'code-not-found':['Invalid link code','Explain that a code has expired or could not be found.'],
    'minecraft-denied':['Cannot post to Minecraft','Explain that the linked player cannot speak in that channel.'],
    disabled:['Linking disabled','Explain that account linking is switched off.']
  });
  notices([...messages,'velocity/velocity-messages.yml'],'join-quit',{
    join:['Join line','Welcome a returning player by name when joins are announced.'],
    quit:['Departure line','Let players know who left when departures are announced.'],
    'first-join':['First welcome','Greet a first-time player. Use {count} when first-visit counting is enabled.']
  });
  notices(messages,'',{
    'general.player_not_found':['No matching player','Show the translated message for a failed player lookup.'],
    'reload.success':['Reload complete','Confirm the configuration reloaded successfully.'],
    'reload.summary':['Modules reloaded','List the settings that were refreshed when reload summaries are enabled.'],
    'locale.current':['Active language','Display the player’s current locale.'],
    'locale.changed':['Language changed','Confirm the newly selected locale.'],
    'locale.invalid':['Unknown language','Tell the player their chosen locale is unavailable.'],
    'cooldown.public':['Public chat wait','Show how long the player must wait before sending another public message.'],
    'cooldown.pm':['Private message wait','Show how long the sender must wait before the next private message.'],
    'ping.toggles.status':['Current preference','Show the current notification type and its state.'],
    'ping.toggles.sound-changed':['Sound preference','Confirm whether sound alerts are now enabled.'],
    'ping.toggles.actionbar-changed':['Action bar preference','Confirm whether notices above the hotbar are now enabled.'],
    'ping.state-on':['Enabled wording','Replace the word used when alerts are on.'],
    'ping.state-off':['Disabled wording','Replace the word used when alerts are off.'],
    'ping.notification-actionbar':['Mention notice','Identify who mentioned the player above the hotbar.'],
    'ping.notification-sound':['Mention sound','Choose a Minecraft sound name for mention alerts. Enable sound delivery under Mentions & pings.'],
    'ping.notification-volume':['Mention volume','Adjust how loud a mention alert sounds.'],
    'ping.notification-pitch':['Mention pitch','Adjust the tone of the mention alert.'],
    'broadcast.format':['Broadcast line','Choose how server announcements show the sender and message.'],
    'chat.no-message-sent':['Empty chat notice','Explain that no text remained to send after sanitization.'],
    'updates.stable':['Stable release notice','Announce a stable build and where to review its release notes.'],
    'updates.preview':['Test build notice','Keep the distinction between experimental and production releases clear.']
  });

  const ignore = {
    off:['Show messages and alerts','Public ignore is off. Private message blocking is unchanged.'],
    'notifications-only':['Silence alerts','Keep the text visible but silence mention and custom ping alerts from ignored players.'],
    'hide-message':['Hide messages','Hide both the public text and its notifications from ignored players.']
  };
  /** Label only choices supported by the exact file and documented setting. */
  function options(id, key) {
    if (id===paper && key==='deployment.mode') return {
      STANDALONE:['Standalone Paper','One server manages its own data. No proxy is required.'],
      PROXY:['Velocity network','Velocity manages shared data. Each backend needs its assigned network group.']
    };
    if (id===paper && key==='join-quit.mode') return { LOCAL:['Local','Paper announces arrivals on this server.'], NETWORK:['Network','Velocity handles network arrivals and departures in proxy mode.'] };
    if (storage.includes(id) && key==='storage.backend') return { YAML:['YAML files','Keep player data in files on the server that owns it.'], MYSQL:['MySQL database','Requires a configured database and a migration for existing data.'] };
    if (id==='paper/channels.yml') {
      if (key.endsWith('.scope')) return {NETWORK:['Network','Forward to matching network channels with Velocity. Stays local in standalone mode.'],SERVER:['This server','Keep all messages on this Paper server.'],LOCAL_RADIUS:['Nearby players','Only reach players within the configured radius on this server.']};
      if (key.endsWith('.ignore.public-chat-mode')) return {inherit:['Use server policy','Use the public setting from Player privacy.'],...ignore};
      if (key.endsWith('.discord.require-linked-inbound')) return {inherit:['Use bridge policy','Follow the shared linking requirement.'],true:['Require a link','Only linked Discord members can post here.'],false:['No channel link requirement','Overrides the link requirement. Check access before changing this policy.']};
    }
    if (id==='paper/privacy.yml' && key==='ignore.public-chat-mode') return ignore;
    if (discord.includes(id) && key==='discord.player-list.response-visibility') return {CHANNEL:['Public channel','Post in the requesting channel.'],DM:['Direct message','Send the result privately.'],EPHEMERAL:['Private slash reply','Only the requester sees the slash reply. Text requests receive a direct message.']};
  }

  /** Source-backed lifecycle guidance follows the reload and restart article. */
  function lifecycle(id,key) {
    if (id===paper && ['deployment.mode','deployment.server-id','deployment.network-channel'].includes(key)) return 'Restart Paper after changes.';
    if (id===paper && key==='advancement-sync') return 'Restart Paper after changes.';
    if (id===paper && key==='deployment.proxy-peer-allowlist') return 'Apply with /corechatx reload.';
    return '';
  }

  /** Match only the dynamic Velocity keys documented in the properties templates. */
  function mapping(id,node) {
    if (node.path.length!==1 || node.type!=='string') return;
    const key=node.key;
    const pin=id===proxy && /^backend-groups\.([^\s]+)$/.exec(key);
    const service=id==='generated/velocity-advancements.properties' && /^backend\.([^\s]+)\.(group|token)$/.exec(key);
    if (!pin && !service) return;
    const name=(pin||service)[1];
    const common={source:'mapping',key,lifecycle:'Restart Velocity after changes.'};
    if (pin) return {...common,title:'Network group for '+name,
      description:'Use the backend name registered in Velocity. Choose one group from Network groups and match it in Paper → Server setup → Network group. Every backend needs an explicit mapping with multiple groups or advancement sync.'};
    if (service[2]==='group') return {...common,title:'Advancement group for '+name,
      description:'Match backend-groups.'+name+' in velocity-config.properties. Advancement sync requires an explicit mapping even with a single network group.'};
    return {...common,title:'Advancement credential reference for '+name,
      description:'Use a unique reference for this backend. The server-side value must match the corresponding Paper advancement credential. Keep the actual credential out of the editor.'};
  }

  /** Provide a traceable explanation tied to the immutable catalog, never to imported comment text. */
  function describe(id,node,defaults) {
    const original=defaults.index.get(node.id);
    const key=node.path.join('.');
    const rules=registry.get(id);
    let known=original && rules?.get(key);
    let source='field';
    if (original && typeof node.key==='number') {
      const parent=rules?.get(node.path.slice(0,-1).join('.'));
      if (parent) {
        source='list';
        const number=node.key+1;
        const line=key.startsWith('discord-images.embed.description.item.');
        known={ title:line?'Item detail line '+number:parent.title+' · '+number, description:line?'Choose the detail shown on this line of the held item image. A missing value leaves no blank line.':parent.description };
      }
    }
    if (!known) {
      const dynamic=mapping(id,node);
      if (dynamic) return dynamic;
      const parent=node.path.slice(0,-1);
      const sectionName=rules?.get(parent.join('.'))?.title || files[id][0];
      const title=typeof node.key==='number'?sectionName+' · '+(node.key+1):String(node.key).replace(/[-_]/g,' ');
      return { title, source:'extension', description:'Custom entry in '+sectionName+'. The bundled '+id.split('/').at(-1)+' has no default for this path. Check its meaning with the provider before changing it.', key };
    }
    const tokens = typeof original.value==='string' && !root.CCX_Model.sensitive(node.path)
      ? [...new Set(original.value.match(/\{[a-z_]+\}/gi) || [])] : [];
    return { ...known, key, source, tokens, options:options(id,key), lifecycle:lifecycle(id,key) };
  }

  /** Explain how to apply the selected file without guessing restart requirements. */
  function applyNote(id) {
    if (!id.startsWith('paper/')) return 'Restart Velocity after changing this file. There is no proxy reload command.';
    if (id===paper) return 'Restart Paper for mode, server name, network group or advancement changes. Use /corechatx reload for runtime toggles.';
    if (id==='paper/storage.yml') return 'Restart Paper for backend, data identity or MySQL changes. Back up before any migration.';
    return 'Apply on Paper with /corechatx reload.'+(id===items?' Reload clears existing item previews.':'');
  }
  root.CCX_Guide={files,describe,applyNote};
})(globalThis);
