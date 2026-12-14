// Domain-wide AI Catalog at /.well-known/ai-catalog.json pointing to the MCP Server Card.

export default async function handler(req: Request): Promise<Response> {
  const origin = new URL(req.url).origin;

  const catalog = {
    entries: [
      {
        type: 'application/mcp-server-card+json',
        url: `${origin}/mcp/server-card`,
      },
    ],
  };

  return new Response(JSON.stringify(catalog, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
