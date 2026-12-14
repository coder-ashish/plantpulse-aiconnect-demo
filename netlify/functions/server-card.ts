// SEP-2127 MCP Server Card dynamically anchored to the current deployment origin.

export default async function handler(req: Request): Promise<Response> {
  const origin = new URL(req.url).origin;

  const card = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/server-card/v1.json',
    name: 'plantpulse-diagnostics',
    title: 'PlantPulse Industrial Diagnostics',
    description:
      'Live industrial telemetry inspection, fault-code diagnosis, and approval-gated maintenance work order scheduling.',
    version: '1.0.0',
    remotes: [
      {
        type: 'streamable-http',
        url: `${origin}/api/mcp`,
      },
    ],
  };

  return new Response(JSON.stringify(card, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/mcp-server-card+json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
