#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { UnsplashClient, UnsplashError } from "./unsplash.js";

const accessKey = process.env.UNSPLASH_ACCESS_KEY;
if (!accessKey) {
  console.error(
    "[unsplash-mcp] Missing UNSPLASH_ACCESS_KEY env var. Set it before starting the server.",
  );
  process.exit(1);
}

const unsplash = new UnsplashClient(accessKey);

const server = new McpServer({
  name: "unsplash-mcp",
  version: "0.1.0",
});

type ToolResult = {
  content: Array<{ type: "text"; text: string }>;
  isError?: boolean;
};

function ok(data: unknown): ToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

function fail(err: unknown): ToolResult {
  const message =
    err instanceof UnsplashError
      ? `Unsplash API error ${err.status}: ${err.message}\n${JSON.stringify(err.body, null, 2)}`
      : err instanceof Error
        ? err.message
        : String(err);
  return {
    content: [{ type: "text", text: message }],
    isError: true,
  };
}

const orientation = z.enum(["landscape", "portrait", "squarish"]);
const contentFilter = z.enum(["low", "high"]);

server.tool(
  "search_photos",
  "Search Unsplash photos by keyword. Returns a paginated list of photos.",
  {
    query: z.string().min(1).describe("Search terms."),
    page: z
      .number()
      .int()
      .positive()
      .optional()
      .describe("Page number (default 1)."),
    per_page: z
      .number()
      .int()
      .min(1)
      .max(30)
      .optional()
      .describe("Results per page (1-30, default 10)."),
    order_by: z.enum(["relevant", "latest"]).optional(),
    collections: z
      .string()
      .optional()
      .describe("Comma-separated collection IDs to narrow search."),
    content_filter: contentFilter.optional(),
    color: z
      .enum([
        "black_and_white",
        "black",
        "white",
        "yellow",
        "orange",
        "red",
        "purple",
        "magenta",
        "green",
        "teal",
        "blue",
      ])
      .optional(),
    orientation: orientation.optional(),
    lang: z.string().optional().describe("ISO 639-1 language code (beta)."),
  },
  async (args) => {
    try {
      return ok(await unsplash.searchPhotos(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "search_collections",
  "Search Unsplash collections by keyword.",
  {
    query: z.string().min(1),
    page: z.number().int().positive().optional(),
    per_page: z.number().int().min(1).max(30).optional(),
  },
  async (args) => {
    try {
      return ok(await unsplash.searchCollections(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "search_users",
  "Search Unsplash users by keyword.",
  {
    query: z.string().min(1),
    page: z.number().int().positive().optional(),
    per_page: z.number().int().min(1).max(30).optional(),
  },
  async (args) => {
    try {
      return ok(await unsplash.searchUsers(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "get_random_photo",
  "Retrieve a single (or a batch of) random photo(s) with optional filters.",
  {
    collections: z
      .string()
      .optional()
      .describe("Comma-separated collection IDs."),
    topics: z
      .string()
      .optional()
      .describe("Comma-separated topic IDs. Cannot be combined with query."),
    username: z.string().optional(),
    query: z
      .string()
      .optional()
      .describe("Filter by keyword. Cannot combine with collections/topics."),
    orientation: orientation.optional(),
    content_filter: contentFilter.optional(),
    count: z
      .number()
      .int()
      .min(1)
      .max(30)
      .optional()
      .describe("Return an array of N photos (1-30)."),
  },
  async (args) => {
    try {
      return ok(await unsplash.getRandomPhoto(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "get_photo",
  "Retrieve a single photo by its id.",
  { id: z.string().min(1) },
  async ({ id }) => {
    try {
      return ok(await unsplash.getPhoto(id));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "list_photos",
  "List the Unsplash editorial photo feed.",
  {
    page: z.number().int().positive().optional(),
    per_page: z.number().int().min(1).max(30).optional(),
    order_by: z.enum(["latest", "oldest", "popular"]).optional(),
  },
  async (args) => {
    try {
      return ok(await unsplash.listPhotos(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "track_photo_download",
  "Trigger Unsplash download tracking for a photo (required by API guidelines when a user downloads).",
  { id: z.string().min(1) },
  async ({ id }) => {
    try {
      return ok(await unsplash.trackDownload(id));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "get_user",
  "Get a user's public profile by username.",
  { username: z.string().min(1) },
  async ({ username }) => {
    try {
      return ok(await unsplash.getUser(username));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "list_user_photos",
  "List photos uploaded by a given user.",
  {
    username: z.string().min(1),
    page: z.number().int().positive().optional(),
    per_page: z.number().int().min(1).max(30).optional(),
    order_by: z
      .enum(["latest", "oldest", "popular", "views", "downloads"])
      .optional(),
    orientation: orientation.optional(),
  },
  async ({ username, ...rest }) => {
    try {
      return ok(await unsplash.listUserPhotos(username, rest));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "list_topics",
  "List Unsplash topics.",
  {
    ids: z
      .string()
      .optional()
      .describe("Comma-separated topic ids or slugs to filter."),
    page: z.number().int().positive().optional(),
    per_page: z.number().int().min(1).max(30).optional(),
    order_by: z.enum(["featured", "latest", "oldest", "position"]).optional(),
  },
  async (args) => {
    try {
      return ok(await unsplash.listTopics(args));
    } catch (e) {
      return fail(e);
    }
  },
);

server.tool(
  "get_topic",
  "Get an Unsplash topic by id or slug.",
  { id_or_slug: z.string().min(1) },
  async ({ id_or_slug }) => {
    try {
      return ok(await unsplash.getTopic(id_or_slug));
    } catch (e) {
      return fail(e);
    }
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[unsplash-mcp] server connected on stdio");
}

main().catch((err) => {
  console.error("[unsplash-mcp] fatal:", err);
  process.exit(1);
});
