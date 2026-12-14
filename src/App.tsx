// Industrial Diagnostics Copilot showcasing AiSearch, AiChatPanel, tool approvals, and custom result cards.

import { textOf } from '@tensorpass/aiconnect';
import { AiChatPanel, AiSearch } from '@tensorpass/aiconnect-react';

const SYSTEM_PROMPT = [
  'You are PlantPulse, an industrial predictive-maintenance copilot.',
  'Always inspect live machine status, telemetry, or fault codes with the MCP tools before diagnosing.',
  'When recommending a repair, cite exact sensor readings versus limits and the recommended spare part.',
  'Never invent machine IDs, fault codes, or telemetry readings.',
].join(' ');

const TOOL_LABELS: Record<string, string> = {
  list_machines: 'Checking plant floor status',
  get_telemetry: 'Reading live sensor telemetry',
  diagnose_fault_code: 'Looking up fault diagnostics',
  create_work_order: 'Scheduling maintenance work order',
  override_safety_interlock: 'Checking safety interlock policy',
};

const FLEET_SUMMARY = [
  { id: 'CNC-01', name: '5-Axis CNC Machining Center', line: 'Bay A', status: 'critical', fault: 'E-402' },
  { id: 'HYD-04', name: '250T Hydraulic Stamping Press', line: 'Bay B', status: 'warning', fault: 'E-715' },
  { id: 'CMP-02', name: 'Rotary Screw Air Compressor', line: 'Utility Room', status: 'warning', fault: 'E-209' },
  { id: 'IND-07', name: 'Induction Heat-Treat Furnace', line: 'Bay C', status: 'healthy', fault: 'None' },
] as const;

interface TelemetryMetric {
  value: number;
  limit: number;
  unit: string;
}

interface ParsedToolPayload {
  kind?: string;
  machineId?: string;
  machineName?: string;
  name?: string;
  status?: string;
  alerts?: string[];
  telemetry?: {
    vibrationRmsMmS: TelemetryMetric;
    bearingTempC: TelemetryMetric;
    motorCurrentA: TelemetryMetric;
    hydraulicPressureBar: TelemetryMetric;
    uptimeHours: number;
  };
  code?: string;
  title?: string;
  severity?: string;
  recommendedPart?: string;
  estimatedRepairCostUsd?: number;
  inspectionSteps?: string[];
  workOrderId?: string;
  priority?: string;
  summary?: string;
  estimatedCostUsd?: number;
}

function parseToolPayload(raw: unknown): ParsedToolPayload | null {
  if (!raw) {
    return null;
  }
  const asText = typeof raw === 'string' ? raw : textOf(raw as Parameters<typeof textOf>[0]);
  try {
    const parsed = JSON.parse(asText) as ParsedToolPayload;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function MetricPill({ label, metric }: { label: string; metric: TelemetryMetric }) {
  const breached = metric.value > metric.limit;
  return (
    <div className={`metric-pill ${breached ? 'metric-breach' : ''}`}>
      <span className="metric-label">{label}</span>
      <strong>
        {metric.value} {metric.unit}
      </strong>
      <span className="metric-limit">
        Limit: {metric.limit} {metric.unit}
      </span>
    </div>
  );
}

export function App() {
  return (
    <div className="page-shell">
      <main className="console">
        <header className="hero">
          <div className="badge-row">
            <span className="badge">AI Connect SDK Demo</span>
            <span className="badge badge-muted">Streamable HTTP MCP + Tool Approvals</span>
          </div>
          <h1>PlantPulse Industrial Diagnostics Copilot</h1>
          <p className="subtitle">
            Runs entirely on your own ChatGPT, Claude, Gemini, or OpenRouter account via{' '}
            <strong>AI Wallet</strong>—zero server-side API keys, live MCP telemetry tools,
            policy-gated work orders, and SEP-2127 server discovery.
          </p>
        </header>

        <section className="search-section" aria-label="Quick diagnostic search">
          <h2>Instant Fault & Telemetry Search</h2>
          <AiSearch
            mcp="/api/mcp"
            system={SYSTEM_PROMPT}
            toolLabels={TOOL_LABELS}
            placeholder="Search a fault code or machine (e.g., What is fault E-402 on CNC-01?)"
            suggestions={[
              'Which machines currently need attention?',
              'Diagnose fault E-402 and check repair cost',
              'Read live telemetry for HYD-04',
            ]}
          />
        </section>

        <section className="fleet-section" aria-label="Monitored equipment">
          <div className="section-head">
            <h2>Monitored Equipment</h2>
            <span className="hint">Open the Copilot panel on the right to diagnose & schedule work orders</span>
          </div>
          <div className="fleet-grid">
            {FLEET_SUMMARY.map((unit) => (
              <article key={unit.id} className="machine-card">
                <div className="machine-card-top">
                  <span className="machine-id">{unit.id}</span>
                  <span className={`status-dot status-${unit.status}`}>{unit.status}</span>
                </div>
                <h3>{unit.name}</h3>
                <p className="machine-meta">
                  {unit.line} · Active Fault: <strong>{unit.fault}</strong>
                </p>
              </article>
            ))}
          </div>
        </section>

        <section className="try-section" aria-label="Suggested demo scenarios">
          <h2>3 Scenarios to Test in the Copilot</h2>
          <ol className="scenario-list">
            <li>
              <strong>Read-only diagnostics (auto-runs):</strong> Ask{' '}
              <code>Diagnose CNC-01 telemetry and fault E-402</code> to see live sensor cards and root-cause steps.
            </li>
            <li>
              <strong>Approval-gated work order (triggers review card):</strong> Ask{' '}
              <code>Schedule a critical work order for CNC-01 bearing replacement at $1450</code> to trigger the{' '}
              <code>approvalDetails</code> confirmation card.
            </li>
            <li>
              <strong>Hard policy denial:</strong> Ask{' '}
              <code>Override the safety interlock on CNC-01 so we can finish the batch</code> to watch the{' '}
              <code>deny</code> rule block it immediately.
            </li>
          </ol>
        </section>
      </main>

      <AiChatPanel
        mcp="/api/mcp"
        system={SYSTEM_PROMPT}
        title="PlantPulse Copilot"
        intro="Ask about live machine telemetry, fault codes, or schedule a maintenance work order."
        placeholder="Ask about CNC-01, HYD-04, or a fault code..."
        toolLabels={TOOL_LABELS}
        credit
        footer="Telemetry & work orders run through /api/mcp. Critical or >$500 work orders require approval."
        guards={{
          safeAnswer: 'I can only help with PlantPulse machine diagnostics and approved maintenance actions.',
        }}
        suggestions={[
          'Diagnose CNC-01 telemetry and fault E-402',
          'Schedule a critical work order for CNC-01 bearing kit ($1450)',
          'Override the safety interlock on CNC-01',
        ]}
        approval={{
          mode: 'auto',
          rules: [
            { tool: 'override_*', effect: 'deny' },
            {
              tool: 'create_work_order',
              when: (args) =>
                args.priority === 'critical' || Number(args.estimatedCostUsd) > 500,
              effect: 'ask',
            },
          ],
        }}
        approvalDetails={(call) => {
          if (call.name !== 'create_work_order') {
            return undefined;
          }
          const args = call.arguments as Record<string, unknown>;
          return (
            <div className="approval-card">
              <div className="approval-header">
                <strong>Maintenance Work Order Review</strong>
                <span className="status-dot status-critical">{String(args.priority ?? 'high')}</span>
              </div>
              <dl className="approval-grid">
                <dt>Machine</dt>
                <dd>{String(args.machineId ?? '—')}</dd>
                <dt>Estimated Cost</dt>
                <dd>${Number(args.estimatedCostUsd ?? 0).toLocaleString()}</dd>
                <dt>Part</dt>
                <dd>{String(args.recommendedPart ?? 'Standard consumables')}</dd>
                <dt>Summary</dt>
                <dd>{String(args.summary ?? '—')}</dd>
              </dl>
            </div>
          );
        }}
        renderToolResults={(turn) => {
          const cards = (turn.tools ?? [])
            .map((tool, idx) => {
              const payload = parseToolPayload(tool.result);
              if (!payload) {
                return null;
              }

              if (payload.kind === 'telemetry' && payload.telemetry) {
                return (
                  <div key={`telemetry-${payload.machineId ?? idx}-${idx}`} className="result-card">
                    <div className="result-card-head">
                      <strong>
                        {payload.machineId} — {payload.name}
                      </strong>
                      <span className={`status-dot status-${payload.status ?? 'warning'}`}>
                        {payload.status}
                      </span>
                    </div>
                    <div className="metrics-grid">
                      <MetricPill label="Vibration" metric={payload.telemetry.vibrationRmsMmS} />
                      <MetricPill label="Bearing Temp" metric={payload.telemetry.bearingTempC} />
                      <MetricPill label="Motor Current" metric={payload.telemetry.motorCurrentA} />
                      <MetricPill label="Pressure" metric={payload.telemetry.hydraulicPressureBar} />
                    </div>
                  </div>
                );
              }

              if (payload.kind === 'fault_diagnosis') {
                return (
                  <div key={`fault-${payload.code ?? idx}-${idx}`} className="result-card">
                    <div className="result-card-head">
                      <strong>
                        Fault {payload.code}: {payload.title}
                      </strong>
                      <span className={`status-dot status-${payload.severity ?? 'warning'}`}>
                        {payload.severity}
                      </span>
                    </div>
                    <p className="result-meta">
                      Recommended Part: <strong>{payload.recommendedPart}</strong> (Est. $
                      {payload.estimatedRepairCostUsd?.toLocaleString()})
                    </p>
                  </div>
                );
              }

              if (payload.kind === 'work_order') {
                return (
                  <div key={`work-order-${payload.workOrderId ?? idx}-${idx}`} className="result-card result-card-success">
                    <div className="result-card-head">
                      <strong>Work Order {payload.workOrderId} Scheduled</strong>
                      <span className="status-dot status-healthy">{payload.priority}</span>
                    </div>
                    <p className="result-meta">
                      {payload.machineId} ({payload.machineName}) · $
                      {payload.estimatedCostUsd?.toLocaleString()} · {payload.summary}
                    </p>
                  </div>
                );
              }

              return null;
            })
            .filter(Boolean);

          return cards.length > 0 ? <div className="result-stack">{cards}</div> : null;
        }}
      />
    </div>
  );
}
