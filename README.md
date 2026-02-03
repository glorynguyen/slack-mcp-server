# Slack MCP Server

A Model Context Protocol (MCP) server for Slack integration. This server enables AI assistants like Claude to read channels, messages, threads, and search workspace data.

## Features

- **List Channels**: Retrieve all public and private channels the authenticated user belongs to
- **Read History**: Fetch message history from any accessible channel
- **Get Threads**: Retrieve complete thread conversations
- **Search Messages**: Search across all accessible workspace data with Slack's powerful search syntax

## Prerequisites

- Node.js 18.0.0 or higher
- A Slack User Token with appropriate scopes

## Installation

```bash
npm install
```

## Required Slack Scopes

Your Slack User Token (`xoxp-...`) must have the following OAuth scopes:

| Scope | Purpose |
|-------|---------|
| `channels:history` | Read message history from public channels |
| `groups:history` | Read message history from private channels |
| `im:history` | Read message history from direct messages |
| `mpim:history` | Read message history from group direct messages |
| `channels:read` | List and get info about public channels |
| `groups:read` | List and get info about private channels |
| `search:read` | Search messages across the workspace |

### Creating a Slack App with User Token

1. Go to [Slack API Apps](https://api.slack.com/apps)
2. Click **Create New App** → **From scratch**
3. Name your app and select your workspace
4. Navigate to **OAuth & Permissions**
5. Under **User Token Scopes**, add all the scopes listed above
6. Click **Install to Workspace** and authorize
7. Copy the **User OAuth Token** (starts with `xoxp-`)

## Configuration

Set the `SLACK_USER_TOKEN` environment variable:

```bash
export SLACK_USER_TOKEN="xoxp-your-token-here"
```

## Usage

### Running Standalone

```bash
npm start
```

### With Claude Desktop

Add the following to your Claude Desktop configuration file:

**macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

See `claude_desktop_config.json` in this repository for a sample configuration.

## Available Tools

### slack_list_channels

Lists all public and private channels the authenticated user belongs to.

**Parameters**: None

**Returns**: Array of objects with `id` and `name` properties

### slack_read_history

Retrieves message history from a specified channel.

**Parameters**:
- `channelId` (required): The ID of the channel
- `limit` (optional): Maximum messages to retrieve (1-1000, default: 100)

**Returns**: Array of messages with `timestamp`, `userId`, and `text`

### slack_get_thread

Retrieves all messages from a specific thread.

**Parameters**:
- `channelId` (required): The ID of the channel containing the thread
- `thread_ts` (required): The timestamp of the parent message

**Returns**: Array of thread messages with `timestamp`, `userId`, `text`, and `isParent` flag

### slack_search

Search messages across all accessible workspace data.

**Parameters**:
- `query` (required): Search query string (supports Slack search modifiers)
- `limit` (optional): Maximum results (1-100, default: 20)

**Search Modifiers**:
- `from:@username` - Messages from a specific user
- `in:#channel` - Messages in a specific channel
- `before:2024-01-01` - Messages before a date
- `after:2024-01-01` - Messages after a date
- `has:link` - Messages containing links
- `has:reaction` - Messages with reactions

**Returns**: Search results with `total` count and array of matching messages

## Error Handling

All API calls are wrapped in try-catch blocks. Errors are logged to stderr and returned with the `isError: true` flag for proper MCP error handling.

## License

MIT
