#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { WebClient } from "@slack/web-api";
import { z } from "zod";

// Initialize Slack client with user token from environment
const slackToken = process.env.SLACK_USER_TOKEN;

if (!slackToken) {
  console.error("Error: SLACK_USER_TOKEN environment variable is required");
  process.exit(1);
}

const slackClient = new WebClient(slackToken);

// Create MCP Server
const server = new McpServer({
  name: "CustomSlackReader",
  version: "1.0.0",
});

/**
 * Tool: slack_list_channels
 * Lists all public and private channels the user belongs to
 */
server.tool(
  "slack_list_channels",
  "Lists all public and private channels the authenticated user belongs to. Returns channel ID and name.",
  {},
  async () => {
    try {
      const channels = [];
      let cursor;

      // Paginate through all channels
      do {
        const response = await slackClient.conversations.list({
          types: "public_channel,private_channel",
          exclude_archived: true,
          limit: 200,
          cursor: cursor,
        });

        if (response.channels) {
          for (const channel of response.channels) {
            channels.push({
              id: channel.id,
              name: channel.name,
            });
          }
        }

        cursor = response.response_metadata?.next_cursor;
      } while (cursor);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(channels, null, 2),
          },
        ],
      };
    } catch (error) {
      console.error("Error listing channels:", error.message);
      return {
        content: [
          {
            type: "text",
            text: `Error listing channels: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

/**
 * Tool: slack_read_history
 * Reads message history from a channel
 */
server.tool(
  "slack_read_history",
  "Retrieves message history from a specified channel. Returns formatted messages with timestamp, user ID, and text.",
  {
    channelId: z.string().describe("The ID of the channel to read history from"),
    limit: z
      .number()
      .min(1)
      .max(1000)
      .default(100)
      .describe("Maximum number of messages to retrieve (1-1000, default: 100)"),
  },
  async ({ channelId, limit = 100 }) => {
    try {
      const response = await slackClient.conversations.history({
        channel: channelId,
        limit: limit,
      });

      if (!response.messages) {
        return {
          content: [
            {
              type: "text",
              text: "No messages found in this channel.",
            },
          ],
        };
      }

      const formattedMessages = response.messages.map((msg) => ({
        timestamp: msg.ts,
        userId: msg.user || msg.bot_id || "unknown",
        text: msg.text || "",
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(formattedMessages, null, 2),
          },
        ],
      };
    } catch (error) {
      console.error("Error reading channel history:", error.message);
      return {
        content: [
          {
            type: "text",
            text: `Error reading channel history: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

/**
 * Tool: slack_get_thread
 * Retrieves messages from a specific thread
 */
server.tool(
  "slack_get_thread",
  "Retrieves all messages from a specific thread in a channel.",
  {
    channelId: z.string().describe("The ID of the channel containing the thread"),
    thread_ts: z
      .string()
      .describe("The timestamp of the parent message that started the thread"),
  },
  async ({ channelId, thread_ts }) => {
    try {
      const response = await slackClient.conversations.replies({
        channel: channelId,
        ts: thread_ts,
      });

      if (!response.messages) {
        return {
          content: [
            {
              type: "text",
              text: "No messages found in this thread.",
            },
          ],
        };
      }

      const formattedMessages = response.messages.map((msg) => ({
        timestamp: msg.ts,
        userId: msg.user || msg.bot_id || "unknown",
        text: msg.text || "",
        isParent: msg.ts === thread_ts,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(formattedMessages, null, 2),
          },
        ],
      };
    } catch (error) {
      console.error("Error retrieving thread:", error.message);
      return {
        content: [
          {
            type: "text",
            text: `Error retrieving thread: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

/**
 * Tool: slack_search
 * Search messages across all accessible workspace data
 */
server.tool(
  "slack_search",
  "Search messages across all accessible workspace data using a query string. Supports Slack search modifiers.",
  {
    query: z
      .string()
      .describe(
        "The search query string. Supports Slack search modifiers like 'from:@user', 'in:#channel', 'before:2024-01-01', etc."
      ),
    limit: z
      .number()
      .min(1)
      .max(100)
      .default(20)
      .describe("Maximum number of results to return (1-100, default: 20)"),
  },
  async ({ query, limit = 20 }) => {
    try {
      const response = await slackClient.search.messages({
        query: query,
        count: limit,
        sort: "timestamp",
        sort_dir: "desc",
      });

      if (!response.messages?.matches || response.messages.matches.length === 0) {
        return {
          content: [
            {
              type: "text",
              text: "No messages found matching your search query.",
            },
          ],
        };
      }

      const formattedResults = response.messages.matches.map((match) => ({
        timestamp: match.ts,
        userId: match.user || match.bot_id || "unknown",
        text: match.text || "",
        channel: {
          id: match.channel?.id,
          name: match.channel?.name,
        },
        permalink: match.permalink,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                total: response.messages.total,
                results: formattedResults,
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      console.error("Error searching messages:", error.message);
      return {
        content: [
          {
            type: "text",
            text: `Error searching messages: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// Start the server
async function main() {
  const transport = new StdioServerTransport();

  try {
    await server.connect(transport);
    console.error("CustomSlackReader MCP Server started successfully");
  } catch (error) {
    console.error("Failed to start MCP server:", error.message);
    process.exit(1);
  }
}

main();
