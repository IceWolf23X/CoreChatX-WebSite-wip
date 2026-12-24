/*
 * CoreX website theme — landing page content.
 * Reorder sections with `order`, replace text, links and icons here; no HTML edit is required.
 * Icons refer to SVG symbol ids declared by the theme shell (for example `message` -> #i-message).
 */
window.COREX_LANDING = {
  order: ['hero', 'compatibility', 'features', 'setup', 'bridges', 'docsPromo', 'faq', 'finalCta'],

  header: {
    nav: [
      { label: 'Features', href: 'features/', nav: 'features' },
      { label: 'Setup', href: '#/setup', nav: 'setup' },
      { label: 'Documentation', href: '#/docs/overview', nav: 'docs', docsLink: true },
      { label: 'FAQ', href: '#/faq', nav: 'faq' },
      { label: 'Releases', href: '#/releases', nav: 'releases' }
    ]
  },

  hero: {
    eyebrow: 'Made for Minecraft communities',
    title: [
      { text: 'One suite,' },
      { text: 'not ten plugins.', accent: true }
    ],
    description: 'CoreChatX connects Minecraft chat on Paper and Velocity. Mention a teammate, share an item across servers and bring the conversation into Discord.',
    actions: [
      { label: 'Get CoreChatX', linkKey: 'download', icon: 'arrow', style: 'primary' },
      { label: 'Explore the docs', href: '#/docs/overview', icon: 'book', docsLink: true }
    ],
    platforms: ['Standalone Paper', 'Velocity networks'],
    preview: {
      assetKey: 'heroPreview',
      ariaLabel: 'CoreChatX plugin preview',
      topLeft: 'CORECHATX / PLUGIN',
      placeholderLabel: 'CORECHATX',
      placeholderTitle: 'Player profiles in chat.',
      placeholderText: 'Hover over a name for details or click to start a private message.',
      dimensions: 'IN-GAME CAPTURE / 01',
      captionLeft: 'Chat, the way you make it.',
      captionRight: 'Paper + Velocity',
      tag: 'One connected experience.'
    }
  },

  compatibility: {
    labelLines: ['BUILT TO WORK', 'WITH YOUR SETUP'],
    items: [
      { label: 'Paper', icon: 'server' },
      { label: 'Velocity', icon: 'network' },
      { label: 'Adventure', icon: 'code' },
      { label: 'YAML / MySQL', icon: 'database' },
      { label: 'Discord', icon: 'discord' },
      { label: 'Telegram', icon: 'send' }
    ]
  },

  features: {
    id: 'features',
    number: '01 /',
    eyebrow: 'The communication suite',
    title: ['From one message', 'to the whole network.'],
    description: 'Share an item in a trade channel. A teammate on another server can inspect it, and your Discord community can see the same gear.',
    cards: [
      {
        icon: 'message',
        title: 'A conversation, not a config stack.',
        text: 'Public chat, private messages, replies and channels. One connected layer, from a local world to your whole network.',
        link: { label: 'Explore channels', href: 'features/channels/' }
      },
      {
        icon: 'cursor',
        title: 'More than plain text.',
        text: 'Rich formatting, clickable keywords and recipient-only PM mentions and pings. Public-chat name suggestions also work on standalone Paper.',
        link: { label: 'Explore rich interactions', href: 'features/custom-tokens/' }
      },
      {
        icon: 'box',
        title: 'Show it. Don’t describe it.',
        text: 'Clickable item, shulker, armor and inventory snapshots — in Minecraft, across backends and as rendered Discord previews.',
        link: { label: 'Explore ChatItems', href: 'features/chatitems/' }
      },
      {
        icon: 'shield',
        title: 'Control without the overlap.',
        text: 'Mutes, anti-repeat, anti-caps and word filtering. Moderation that already understands your channels and private messages.',
        link: { label: 'Explore moderation', href: 'features/moderation/' }
      },
      {
        icon: 'sliders',
        title: 'Let players make it theirs.',
        text: 'Persistent nicknames, privacy controls, hidden channels, locales and notification preferences. All in one settings flow.',
        link: { label: 'Explore player controls', href: '#/docs/overview/player-controls' }
      },
      {
        icon: 'message',
        title: 'Bring the chat into the world.',
        text: 'Optional overhead bubbles for public channels, with player toggles and automatic cleanup. Staff and receive-restricted channels never create bubbles.',
        link: { label: 'Explore chat bubbles', href: '#/docs/overview/chat-bubbles' }
      }
    ],
    bottom: {
      strong: 'One place for the whole experience.',
      text: 'Formatting, privacy, previews, bridges and more.',
      link: { label: 'See all features', href: 'features/' }
    }
  },

  setup: {
    id: 'setup',
    number: '02 /',
    eyebrow: 'Your server. Your scale.',
    title: ['One world or a whole network.', 'The same conversation.'],
    tabAriaLabel: 'Choose a deployment',
    modes: [
      {
        id: 'standalone',
        tabLabel: 'Standalone',
        tabIcon: 'server',
        title: 'Everything starts with Paper.',
        text: 'Run the communication suite on a single server. Keep configuration and runtime data in one place, with YAML by default and MySQL when you choose it.',
        steps: [
          'Install the Paper JAR on your server.',
          'Start once to generate the configuration.',
          'Choose your channels, formats and features.'
        ],
        link: { label: 'Follow the standalone guide', href: '#/docs/instructions/quick-install-patterns~standalone-paper' },
        topology: {
          labelLeft: 'DEPLOYMENT / STANDALONE',
          labelRight: '01 SERVER',
          nodes: [
            { icon: 'users', label: 'Your players' },
            { icon: 'server', label: 'Paper', small: 'CoreChatX Paper', primary: true },
            { icon: 'database', label: 'YAML / MySQL' }
          ],
          note: 'Paper owns configuration and runtime state. No proxy module is required.'
        }
      },
      {
        id: 'network',
        tabLabel: 'Velocity network',
        tabIcon: 'network',
        title: 'Different servers. Shared context.',
        text: 'Let network channels, private messages and player settings follow the same community. Velocity owns the shared state, isolated by your configured network groups.',
        steps: [
          'Install the Paper JAR on every backend.',
          'Install the Velocity JAR on your proxy.',
          'Match group channels and assign unique server IDs.'
        ],
        link: { label: 'Follow the network guide', href: '#/docs/instructions/quick-install-patterns~velocity-network' },
        topology: {
          labelLeft: 'DEPLOYMENT / PROXY',
          labelRight: 'GROUP-AWARE',
          nodes: [
            { icon: 'network', label: 'Velocity', small: 'Shared authority', primary: true },
            { group: [
              { icon: 'server', label: 'Lobby' },
              { icon: 'server', label: 'Survival' }
            ] },
            { icon: 'users', label: 'Your players' }
          ],
          note: 'Discord is proxy-owned. Telegram and chat bubbles remain on Paper backends.'
        }
      }
    ]
  },

  bridges: {
    number: '03 /',
    eyebrow: 'Beyond the game',
    title: ['Let the conversation', 'travel with your community.'],
    description: 'Bring selected channels into Discord or Telegram — and messages back into Minecraft. Routing follows your chat rules, not a second disconnected system.',
    disclosure: 'Bridges are optional. When enabled, selected messages and display information are shared with the services you configure.',
    cards: [
      {
        icon: 'discord', title: 'Discord',
        text: 'Two-way chat, account linking, optional role gates, event messages and rendered item previews.',
        link: { label: 'Discord reference', href: '#/docs/paper/discord-yml' }
      },
      {
        icon: 'send', title: 'Telegram',
        text: 'Two-way chat with per-channel targets, forum topic routing and Bot API long polling.',
        link: { label: 'Telegram reference', href: '#/docs/paper/telegram-yml' }
      }
    ]
  },

  docsPromo: {
    eyebrow: 'Everything, documented.',
    title: ['Understand the features.', 'Then make them yours.'],
    description: 'A full feature overview and a detailed configuration reference. From the first install to the last setting.',
    cards: [
      {
        icon: 'layers', title: 'Overview', href: '#/docs/overview',
        text: 'What each feature does, how it fits and where it can take your chat.'
      },
      {
        icon: 'code', title: 'Instructions', href: '#/docs/instructions',
        text: 'Files, defaults, permissions, operational notes and troubleshooting.'
      }
    ]
  },

  faq: {
    id: 'faq',
    number: '04 /',
    eyebrow: 'Good questions',
    title: 'Before you install.',
    description: 'The essentials, without a wall of configuration.',
    introLink: { label: 'Start with the requirements', href: '#/docs/instructions/before-you-configure' },
    items: [
      {
        question: 'Do I need a Velocity proxy?',
        answer: 'No. A standalone Paper server only needs the Paper JAR. Add the Velocity JAR on your proxy and the Paper JAR on every backend when you need cross-server routing and shared player state.',
        link: { label: 'Read the reference', href: '#/docs/instructions/quick-install-patterns' }
      },
      {
        question: 'Is MySQL required?',
        answer: 'No. YAML is the default. MySQL is an explicit option for standalone Paper or Velocity-owned groups. Existing data must be moved through the documented migration workflow; changing the backend setting alone is not a migration.',
        link: { label: 'Read the reference', href: '#/docs/paper/storage-yml' }
      },
      {
        question: 'Can I choose which features and bridges to use?',
        answer: 'Yes. Configuration includes feature switches, per-channel permissions and routing rules. Discord and Telegram bridges are optional and only run when enabled and configured. A Discord console-only bot has its own controls.',
        link: { label: 'Read the reference', href: '#/docs/paper/config-yml' }
      },
      {
        question: 'Will player preferences follow server switches?',
        answer: 'In proxy mode, Velocity owns shared player preferences, nicknames, hidden channels, ignore lists and moderation state within each configured group. Destination backends still apply their own permissions.',
        link: { label: 'Read the reference', href: '#/docs/overview/velocity-network-support' }
      },
      {
        question: 'Do configuration changes need a restart?',
        answer: 'Most Paper wording, formatting and feature settings can be applied with /corechatx reload. Deployment identity, storage identity and advancement endpoint settings need a restart. Every Velocity configuration change requires a proxy restart.',
        link: { label: 'Read the reference', href: '#/docs/instructions/reload-vs-restart' }
      }
    ]
  },

  finalCta: {
    title: ['Less plugin juggling.', 'More community.'],
    description: 'Start with the right JAR. Build the chat experience that fits your server.',
    actions: [
      { label: 'Get CoreChatX', linkKey: 'download', icon: 'arrow', style: 'primary' },
      { label: 'Read the setup guide', href: '#/docs/guides/installation' }
    ]
  },

  footer: {
    caption: 'One suite, not ten plugins.',
    nav: [
      { label: 'Overview', href: '#/docs/overview' },
      { label: 'Instructions', href: '#/docs/instructions' },
      { label: 'GitHub', linkKey: 'github', external: true },
      { label: 'Releases', linkKey: 'download' },
      { label: 'Changelog', href: '#/docs/reference/changelog' },
      { label: 'Modrinth', linkKey: 'modrinth', external: true }
    ],
    copyright: '© 2026 CoreChatX · A CoreX plugin by IceWolf23X.',
    scopeLink: { label: 'Documentation scope', href: '#/docs/reference/source-notes' }
  }
};

// Product-specific demonstrations. The theme can omit this block entirely.
window.COREX_LANDING.showcase = {
  source: 'https://raw.githubusercontent.com/IceWolf23X/CoreX-Badges/main/gifs/CoreChatX/Loops/1x/',
  charts: 'https://icewolf23x.github.io/CoreX-Badges/corechatx/',
  features: [
    {
      slug: 'customization', title: 'Extreme Chat Customization', demo: '01-customization', height: 704,
      alt: 'Minecraft chat with distinct rank prefixes, name colors and message styles',
      summary: 'Give each rank a recognizable voice with MiniMessage formatting, group overrides and live placeholders.',
      example: 'Give builders a teal prefix and moderators a gold one. Add a LuckPerms rank beside the name and show extra information on hover instead of adding another line to every message.',
      integration: 'Style the sender separately from the player they mention. A highlighted name can still trigger a personal ping, and a shared item can still open a preview.',
      docs: ['overview/kyori-adventure-and-minimessage','paper/chat-yml','overview/placeholderapi-powered-interactions'], related: 'mentions'
    },
    {
      slug: 'chatitems', title: 'Interactive ChatItems', demo: '02-chatitems', height: 812,
      alt: 'A shared Minecraft item opens a detailed preview with its tooltip',
      summary: 'Share held items, armor and inventories in chat with clickable previews that travel across Velocity.',
      example: 'Hold a shulker box and type “Selling the contents of [item]”. With the default aliases, CoreChatX recognizes the box and lets buyers inspect its contents before they trade.',
      integration: 'A player on another Paper server can request the snapshot through Velocity. Discord can show an image when rendering is enabled. Snapshots expire, so previews are a record of what was shared at that moment.',
      docs: ['overview/chat-item-previews','paper/chatitems-yml','paper/discord-yml'], related: 'discord'
    },
    {
      slug: 'channels', title: 'Chat Channels', demo: '03-channels', height: 592,
      alt: 'Players switching between conversations with channel-specific labels',
      summary: 'Separate local conversations, staff coordination and network chat with configurable audiences and permissions.',
      example: 'Keep build plans in a server channel and announce the finished arena in a network channel. Give staff a separate space with its own access rules.',
      integration: 'Route the public channel to Discord while keeping staff messages in Minecraft. Check network membership and permissions before enabling cross-server delivery.',
      docs: ['overview/channels','paper/channels-yml','reference/per-player-channel-persistence'], related: 'velocity'
    },
    {
      slug: 'mentions', title: 'Mentions & Custom Pings', demo: '04-mentions', height: 592,
      alt: 'A highlighted player mention and an in-game ping notification',
      summary: 'Turn player names and custom triggers into targeted notifications with sounds, actionbar messages and player controls.',
      example: 'Write “@Alex, the arena is ready” in a shared channel. Alex can receive a sound and an actionbar alert while the rest of the group reads the conversation.',
      integration: 'Velocity makes mentions aware of players on other servers. Personal notification settings let Alex quiet pings without leaving the channel.',
      docs: ['overview/mentions-and-pings','paper/pings-yml','overview/player-controls'], related: 'channels'
    },
    {
      slug: 'velocity', title: 'Cross-Server Communication & Velocity', demo: '05-private-chat', height: 704,
      alt: 'A private conversation and reply between players on different Minecraft servers',
      summary: 'Connect Paper servers through Velocity so players can exchange private messages, replies and rich chat across the network.',
      example: 'A player in the lobby sends a private message to a friend on Survival. The friend can reply without changing servers or posting the conversation in public chat.',
      integration: 'Use the proxy for network delivery and Paper for the in-game experience. Shared item previews and mentions stay interactive across participating backends.',
      docs: ['overview/velocity-network-support','overview/private-messages','velocity/velocity-config-properties'], related: 'chatitems'
    },
    {
      slug: 'custom-tokens', title: 'Interactive Keywords & Custom Tokens', demo: '06-custom-tokens', height: 592,
      alt: 'Short chat tokens expanding into interactive text with hover hints',
      summary: 'Turn recurring answers into clickable Minecraft chat components with hover text, links and suggested commands.',
      example: 'Configure [rules] to show a short explanation on hover and open your rules page on click. Helpers can type “Read [rules] before joining” without pasting a long URL.',
      integration: 'Limit a token to the right channels or permissions. PlaceholderAPI can add live context to the response while MiniMessage keeps it consistent with your chat format.',
      docs: ['overview/interactive-keywords','paper/keywords-yml','overview/placeholderapi-powered-interactions'], related: 'customization'
    },
    {
      slug: 'discord', title: 'Discord Integration', demo: '07-discord', height: 812,
      alt: 'Minecraft messages and rendered item previews appearing in Discord',
      summary: 'Bridge selected Minecraft channels to Discord, link accounts and bring item previews into community conversations.',
      example: 'Connect the public Minecraft channel to a Discord discussion. When a player shares gear, enable Discord image rendering so people away from the game can see the item too.',
      integration: 'Choose where the bridge runs before connecting a Velocity network. A single bridge owner avoids duplicate relays. Keep account linking and staff tools behind the appropriate permissions.',
      docs: ['overview/discord-and-telegram-bridges','paper/discord-yml','velocity/velocity-discord-yml'], related: 'channels'
    },
    {
      slug: 'moderation', title: 'Moderation & Privacy', demo: '09-moderation', height: 592,
      alt: 'In-game moderation controls and feedback when a chat rule applies',
      summary: 'Combine chat filters, mute controls and personal privacy settings for players and staff on Paper and Velocity.',
      example: 'During an event, use repeat checks to catch spam and mute a disruptive sender. A player who wants fewer interruptions can adjust private message preferences separately.',
      integration: 'Review bypass permissions alongside channel access. On a network, coordinate moderation state through Velocity so a server switch does not undo a staff decision.',
      docs: ['overview/moderation-tools','paper/moderation-yml','paper/privacy-yml'], related: 'mentions'
    }
  ],
  groups: [
    ['Player experience & identity', ['Chat bubbles','overview/chat-bubbles'], ['Nicknames','overview/persistent-nicknames'], ['Preferences & player controls','overview/player-controls']],
    ['Network features', ['Advancement synchronization','guides/advancement-sync'], ['Network announcements','velocity/velocity-messages-yml'], ['YAML & MySQL storage','paper/storage-yml']],
    ['Administration & integrations', ['Telegram','paper/telegram-yml'], ['Discord account linking & tools','paper/discord-yml'], ['Item rendering','paper/chatitems-yml'], ['Staff commands','reference/command-reference'], ['Server configuration','paper/files'], ['PlaceholderAPI & LuckPerms','overview/placeholderapi-powered-interactions'], ['MiniMessage','overview/kyori-adventure-and-minimessage']]
  ]
};
