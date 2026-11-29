# Edit site content from ChatGPT

The content API searches and edits selected fields on existing events, compositions, and texts, plus the About profile and Contact channels. Exact reads return the editable fields and a revision. Writes validate the revision and fields, save to the existing content repository, and invalidate the public cache. Use the admin panel to edit article bodies, manage media, or create and publish new entries.

## Connect a private plugin on ChatGPT Plus

Use ChatGPT Sites to host a private MCP plugin that calls the Vercel API. Sites is available on Plus, and access to the Site and its plugin can stay private. [Sites availability](https://help.openai.com/en/articles/20001339-creating-and-using-chatgpt-sites) · [Hosting a plugin with Sites](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites)

1. Generate a dedicated key with `openssl rand -hex 32`. Set it as `CHATGPT_CONTENT_API_KEY` in the Vercel Production environment before deploying. The API returns `401` when the key is missing or invalid.
2. Deploy the API. Its OpenAPI contract will be available at `https://www.parhambehzad.com/api/chatgpt/openapi`.
3. Build the connector with the prompt below. Set the same value as a server-side secret named `CHATGPT_CONTENT_API_KEY` in the private Site's settings. The MCP server uses it as a bearer token when calling Vercel.
4. Publish the Site with private access, install the plugin from its card, and select it in regular ChatGPT on the web to test the tools.

### Prompt for Sites

> Build a private Site that hosts an MCP plugin for editing my portfolio, parhambehzad.com. Use `https://www.parhambehzad.com/api/chatgpt/openapi` as the API contract and call that API from the server. Load the bearer token from the server-side secret `CHATGPT_CONTENT_API_KEY`.
>
> Expose tools to search and read events, compositions, and text details and to read the About profile and Contact information. Mark those tools read-only. Expose update tools for the fields allowed by the API and mark them as writes. Before a write, identify the exact record, show the current and proposed values, and wait for my confirmation. Send only the changed fields and the revision from the exact read. If the API reports a conflict, read the record again and show a fresh proposal. Report success after the API accepts the write.
>
> Keep Site access and the plugin private. Give me a preview before publishing. Once installed, verify that I can select the plugin in a regular ChatGPT conversation on the web.

## Test

Run `CONTENT_STORAGE=local npm run build` and `node --test scripts/test-chatgpt-actions.mjs` from the repository root. The HTTP test server uses a temporary copy of the tracked fixtures and the built app.

In a regular ChatGPT conversation on the web, select the installed plugin and test a read by looking up an event. For the first write, choose a specific change to publish and confirm it in ChatGPT. Reload the corresponding public page to verify the result.
