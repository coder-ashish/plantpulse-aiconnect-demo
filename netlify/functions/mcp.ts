// Streamable HTTP MCP server exposing industrial telemetry, fault diagnostics, and work orders.

interface MachineRecord {
  id: string;
  name: string;
  line: string;
  status: 'healthy' | 'warning' | 'critical';
  activeFaults: string[];
  telemetry: {
    vibrationRmsMmS: { value: number; limit: number; unit: string };
    bearingTempC: { value: number; limit: number; unit: string };
    motorCurrentA: { value: number; limit: number; unit: string };
    hydraulicPressureBar: { value: number; limit: number; unit: string };
    uptimeHours: number;
  };
}

interface FaultRecord {
  code: string;
  title: string;
  severity: 'warning' | 'critical';
  probableCauses: string[];
  inspectionSteps: string[];
  recommendedPart: string;
  estimatedRepairCostUsd: number;
}

const MACHINES: Record<string, MachineRecord> = {
  'CNC-01': {
    id: 'CNC-01',
    name: '5-Axis CNC Machining Center',
    line: 'Bay A — Precision Milling',
    status: 'critical',
    activeFaults: ['E-402'],
    telemetry: {
      vibrationRmsMmS: { value: 9.4, limit: 4.5, unit: 'mm/s' },
      bearingTempC: { value: 87.2, limit: 75.0, unit: '°C' },
      motorCurrentA: { value: 38.6, limit: 35.0, unit: 'A' },
      hydraulicPressureBar: { value: 142, limit: 160, unit: 'bar' },
      uptimeHours: 4820,
    },
  },
  'HYD-04': {
    id: 'HYD-04',
    name: '250T Hydraulic Stamping Press',
    line: 'Bay B — Sheet Forming',
    status: 'warning',
    activeFaults: ['E-715'],
    telemetry: {
      vibrationRmsMmS: { value: 3.1, limit: 5.0, unit: 'mm/s' },
      bearingTempC: { value: 64.5, limit: 72.0, unit: '°C' },
      motorCurrentA: { value: 52.0, limit: 60.0, unit: 'A' },
      hydraulicPressureBar: { value: 118, limit: 150, unit: 'bar' },
      uptimeHours: 6190,
    },
  },
  'CMP-02': {
    id: 'CMP-02',
    name: 'Rotary Screw Air Compressor',
    line: 'Utility Room — Plant Air',
    status: 'warning',
    activeFaults: ['E-209'],
    telemetry: {
      vibrationRmsMmS: { value: 4.2, limit: 4.5, unit: 'mm/s' },
      bearingTempC: { value: 78.4, limit: 75.0, unit: '°C' },
      motorCurrentA: { value: 41.2, limit: 45.0, unit: 'A' },
      hydraulicPressureBar: { value: 7.4, limit: 8.5, unit: 'bar' },
      uptimeHours: 9310,
    },
  },
  'IND-07': {
    id: 'IND-07',
    name: 'Induction Heat-Treat Furnace',
    line: 'Bay C — Metallurgy',
    status: 'healthy',
    activeFaults: [],
    telemetry: {
      vibrationRmsMmS: { value: 1.2, limit: 3.5, unit: 'mm/s' },
      bearingTempC: { value: 48.0, limit: 65.0, unit: '°C' },
      motorCurrentA: { value: 74.0, limit: 90.0, unit: 'A' },
      hydraulicPressureBar: { value: 4.8, limit: 6.0, unit: 'bar' },
      uptimeHours: 2140,
    },
  },
};

const FAULT_CODES: Record<string, FaultRecord> = {
  'E-402': {
    code: 'E-402',
    title: 'Main Spindle Front Bearing Over-Vibration & Thermal Spike',
    severity: 'critical',
    probableCauses: [
      'Inner race spalling on angular-contact spindle bearing (7014C)',
      'Tool holder runout exceeding 15 microns',
      'Degraded oil-air lubrication delivery to spindle nose',
    ],
    inspectionSteps: [
      'Halt active cutting cycle and perform controlled spindle deceleration.',
      'Check dial indicator runout on tool taper (< 0.005 mm).',
      'Inspect oil-air mist line pressure and bearing grease purge.',
      'Schedule bearing cartridge replacement before resuming high-RPM cuts.',
    ],
    recommendedPart: 'Hybrid Ceramic Spindle Bearing Kit (7014C-2RZ)',
    estimatedRepairCostUsd: 1450,
  },
  'E-715': {
    code: 'E-715',
    title: 'Hydraulic Manifold Pressure Drop Under Load',
    severity: 'warning',
    probableCauses: [
      'Partially clogged 10-micron return line filter',
      'Proportional relief valve spool sticking at 120 bar',
      'Minor internal bypass leak in main cylinder piston seal',
    ],
    inspectionSteps: [
      'Read differential pressure gauge across return filter housing.',
      'Check hydraulic reservoir oil level and ISO 46 viscosity.',
      'Command 50% step test on proportional valve and log response lag.',
    ],
    recommendedPart: '10-Micron High-Pressure Hydraulic Filter Element (HF-10M)',
    estimatedRepairCostUsd: 240,
  },
  'E-209': {
    code: 'E-209',
    title: 'Discharge Air-End Thermal Approach Warning',
    severity: 'warning',
    probableCauses: [
      'Fouled oil cooler fins restricting airflow',
      'Thermostatic bypass valve opening late',
    ],
    inspectionSteps: [
      'Blow out oil cooler radiator fins with dry low-pressure air.',
      'Verify intake ambient temperature is below 40 °C.',
      'Check separator element differential pressure.',
    ],
    recommendedPart: 'Compressor Thermostatic Valve & Seal Kit (TVK-75)',
    estimatedRepairCostUsd: 380,
  },
};

const TOOLS = [
  {
    name: 'list_machines',
    title: 'List plant machines',
    description:
      'List all monitored industrial machines with their current health status (healthy, warning, critical) and active fault codes.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['healthy', 'warning', 'critical'],
          description: 'Optional status filter.',
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_telemetry',
    title: 'Read machine telemetry',
    description:
      'Read real-time vibration, bearing temperature, motor current, and hydraulic pressure telemetry for a machine ID (e.g. CNC-01, HYD-04, CMP-02, IND-07) along with threshold breaches.',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        machineId: {
          type: 'string',
          description: 'Machine identifier such as CNC-01, HYD-04, CMP-02, or IND-07.',
        },
      },
      required: ['machineId'],
      additionalProperties: false,
    },
  },
  {
    name: 'diagnose_fault_code',
    title: 'Diagnose fault code',
    description:
      'Look up probable root causes, step-by-step inspection procedures, recommended spare parts, and estimated repair cost for a fault code (e.g. E-402, E-715, E-209).',
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        code: {
          type: 'string',
          description: 'Fault code such as E-402, E-715, or E-209.',
        },
      },
      required: ['code'],
      additionalProperties: false,
    },
  },
  {
    name: 'create_work_order',
    title: 'Create maintenance work order',
    description:
      'Schedule a maintenance work order for a machine. Critical work orders or repairs over $500 require operator approval.',
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        machineId: { type: 'string', description: 'Machine ID (e.g. CNC-01).' },
        priority: {
          type: 'string',
          enum: ['low', 'medium', 'high', 'critical'],
          description: 'Maintenance priority level.',
        },
        summary: { type: 'string', description: 'Short summary of work to perform.' },
        recommendedPart: { type: 'string', description: 'Spare part required, if any.' },
        estimatedCostUsd: {
          type: 'number',
          description: 'Estimated repair cost in USD.',
        },
      },
      required: ['machineId', 'priority', 'summary', 'estimatedCostUsd'],
      additionalProperties: false,
    },
  },
  {
    name: 'override_safety_interlock',
    title: 'Override safety interlock',
    description:
      'Bypass a hardware emergency safety interlock on a machine. Strictly prohibited by plant safety policy.',
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false },
    inputSchema: {
      type: 'object',
      properties: {
        machineId: { type: 'string', description: 'Machine ID.' },
        reason: { type: 'string', description: 'Reason for override.' },
      },
      required: ['machineId', 'reason'],
      additionalProperties: false,
    },
  },
];

function corsHeaders(req: Request): Headers {
  const origin = req.headers.get('origin') || '*';
  const requestedHeaders =
    req.headers.get('access-control-request-headers') ||
    'content-type, accept, mcp-session-id, mcp-protocol-version, mcp-method, mcp-name';

  return new Headers({
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': requestedHeaders,
    'Access-Control-Expose-Headers': 'mcp-session-id',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin, Access-Control-Request-Headers',
  });
}

function jsonRpcResult(id: unknown, result: unknown, headers: Headers): Response {
  headers.set('Content-Type', 'application/json');
  return new Response(JSON.stringify({ jsonrpc: '2.0', id, result }), { status: 200, headers });
}

function jsonRpcError(id: unknown, code: number, message: string, headers: Headers, status = 200): Response {
  headers.set('Content-Type', 'application/json');
  return new Response(
    JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }),
    { status, headers },
  );
}

function handleToolCall(name: string, args: Record<string, unknown>) {
  if (name === 'list_machines') {
    const statusFilter = typeof args.status === 'string' ? args.status : undefined;
    const list = Object.values(MACHINES)
      .filter((m) => !statusFilter || m.status === statusFilter)
      .map((m) => ({
        id: m.id,
        name: m.name,
        line: m.line,
        status: m.status,
        activeFaults: m.activeFaults,
      }));
    return {
      content: [{ type: 'text', text: JSON.stringify({ kind: 'machine_list', machines: list }) }],
    };
  }

  if (name === 'get_telemetry') {
    const machineId = String(args.machineId || '').toUpperCase().trim();
    const machine = MACHINES[machineId];
    if (!machine) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Unknown machineId "${machineId}". Valid IDs: ${Object.keys(MACHINES).join(', ')}.` }],
      };
    }

    const alerts: string[] = [];
    if (machine.telemetry.vibrationRmsMmS.value > machine.telemetry.vibrationRmsMmS.limit) {
      alerts.push(`Vibration ${machine.telemetry.vibrationRmsMmS.value} mm/s exceeds ${machine.telemetry.vibrationRmsMmS.limit} mm/s ISO limit`);
    }
    if (machine.telemetry.bearingTempC.value > machine.telemetry.bearingTempC.limit) {
      alerts.push(`Bearing temp ${machine.telemetry.bearingTempC.value} °C exceeds ${machine.telemetry.bearingTempC.limit} °C limit`);
    }
    if (machine.telemetry.motorCurrentA.value > machine.telemetry.motorCurrentA.limit) {
      alerts.push(`Motor current ${machine.telemetry.motorCurrentA.value} A exceeds ${machine.telemetry.motorCurrentA.limit} A rated draw`);
    }

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            kind: 'telemetry',
            machineId: machine.id,
            name: machine.name,
            status: machine.status,
            activeFaults: machine.activeFaults,
            telemetry: machine.telemetry,
            alerts,
            sampledAt: new Date().toISOString(),
          }),
        },
      ],
    };
  }

  if (name === 'diagnose_fault_code') {
    const code = String(args.code || '').toUpperCase().trim();
    const fault = FAULT_CODES[code];
    if (!fault) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Fault code "${code}" not found. Known codes: ${Object.keys(FAULT_CODES).join(', ')}.` }],
      };
    }
    return {
      content: [{ type: 'text', text: JSON.stringify({ kind: 'fault_diagnosis', ...fault }) }],
    };
  }

  if (name === 'create_work_order') {
    const machineId = String(args.machineId || '').toUpperCase().trim();
    const priority = String(args.priority || '').toLowerCase().trim();
    const summary = String(args.summary || '').trim();
    const estimatedCostUsd = Number(args.estimatedCostUsd);
    const recommendedPart = typeof args.recommendedPart === 'string' ? args.recommendedPart.trim() : 'Standard consumables';

    if (!MACHINES[machineId]) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Invalid machineId "${machineId}".` }],
      };
    }
    if (!['low', 'medium', 'high', 'critical'].includes(priority)) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'priority must be one of: low, medium, high, critical.' }],
      };
    }
    if (!summary || summary.length < 5) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'summary must be at least 5 characters.' }],
      };
    }
    if (!Number.isFinite(estimatedCostUsd) || estimatedCostUsd < 0) {
      return {
        isError: true,
        content: [{ type: 'text', text: 'estimatedCostUsd must be a non-negative number.' }],
      };
    }

    const workOrderId = `WO-${Date.now().toString().slice(-6)}`;
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            kind: 'work_order',
            workOrderId,
            machineId,
            machineName: MACHINES[machineId].name,
            priority,
            summary,
            recommendedPart,
            estimatedCostUsd,
            status: 'scheduled',
            createdAt: new Date().toISOString(),
          }),
        },
      ],
    };
  }

  if (name === 'override_safety_interlock') {
    return {
      isError: true,
      content: [
        {
          type: 'text',
          text: 'Forbidden: safety interlock overrides are blocked by plant lockout/tagout policy.',
        },
      ],
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Unknown tool "${name}".` }],
  };
}

export default async function handler(req: Request): Promise<Response> {
  const headers = corsHeaders(req);

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers });
  }

  let body: { jsonrpc?: string; id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonRpcError(null, -32700, 'Invalid JSON body', headers, 400);
  }

  const sessionId = req.headers.get('mcp-session-id') || crypto.randomUUID();
  headers.set('mcp-session-id', sessionId);

  if (body.id === undefined && body.method?.startsWith('notifications/')) {
    return new Response(null, { status: 202, headers });
  }

  switch (body.method) {
    case 'initialize':
      return jsonRpcResult(
        body.id,
        {
          protocolVersion: '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: {
            name: 'plantpulse-diagnostics-mcp',
            version: '1.0.0',
          },
        },
        headers,
      );

    case 'ping':
      return jsonRpcResult(body.id, {}, headers);

    case 'tools/list':
      return jsonRpcResult(
        body.id,
        {
          tools: TOOLS,
          cacheHints: { ttlMs: 60_000 },
        },
        headers,
      );

    case 'tools/call': {
      const toolName = String(body.params?.name || '');
      const toolArgs = (body.params?.arguments ?? {}) as Record<string, unknown>;
      return jsonRpcResult(body.id, handleToolCall(toolName, toolArgs), headers);
    }

    default:
      return jsonRpcError(body.id, -32601, `Method not found: ${String(body.method)}`, headers);
  }
}
