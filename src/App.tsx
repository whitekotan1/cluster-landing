import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Panel,
  MarkerType,
  getBezierPath,
  BaseEdge,
  EdgeLabelRenderer,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  type EdgeProps,
  type OnConnect,
  Handle,
  Position,
} from "reactflow";
import "reactflow/dist/style.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutTemplate,
  FileCode2,
  Settings,
  Cpu,
  MessageSquare,
  Plus,
  Trash2,
  ChevronRight,
  Zap,
  GitBranch,
  Database,
  Globe,
  Shield,
  Layers,
  Send,
  Copy,
  Check,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Server,
  ArrowRight,
  ChevronLeft,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// ─── PALETTE & TOKENS ─────────────────────────────────────────────────────────
const C = {
  teal:        "#87B6BC",
  sage:        "#BED4CB",
  yellow:      "#F6F09F",
  red:         "#B35656",
  bg:          "#EEF4F3",
  surface:     "#F7FAFA",
  panel:       "#FFFFFF",
  border:      "#C8DADA",
  borderLight: "#87B6BC66",
  accent:      "#87B6BC",
  accentDim:   "#BED4CB55",
  green:       "#5A9E8A",
  orange:      "#C8895A",
  purple:      "#8A7CAA",
  text:        "#2A3535",
  textMuted:   "#7A9898",
  textDim:     "#5A7878",
} as const;

// ─── TYPES ────────────────────────────────────────────────────────────────────
interface NodeConfig {
  icon: LucideIcon;
  color: string;
  label: string;
}

interface NodeData {
  label: string;
  nodeType: string;
  description?: string;
}

interface EdgeData {
  label?: string;
  dashed?: boolean;
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ─── NODE TYPE CONFIGS ────────────────────────────────────────────────────────
const NODE_CONFIGS: Record<string, NodeConfig> = {
  service:  { icon: Server,   color: "#87B6BC", label: "Service"  },
  database: { icon: Database, color: "#5A9E8A", label: "Database" },
  gateway:  { icon: Globe,    color: "#C8895A", label: "Gateway"  },
  auth:     { icon: Shield,   color: "#8A7CAA", label: "Auth"     },
  queue:    { icon: Layers,   color: "#F6F09F", label: "Queue"    },
  agent:    { icon: Cpu,      color: "#B35656", label: "AI Agent" },
};

// ─── CUSTOM NODE ──────────────────────────────────────────────────────────────
const CustomNode = ({ data, selected }: NodeProps<NodeData>) => {
  const config: NodeConfig = NODE_CONFIGS[data.nodeType] ?? NODE_CONFIGS.service;
  const Icon = config.icon;
  return (
    <div
      style={{
        background: selected ? `${config.color}18` : C.panel,
        border: `1.5px solid ${selected ? config.color : C.border}`,
        borderRadius: 12,
        padding: "10px 16px",
        minWidth: 148,
        boxShadow: selected
          ? `0 0 0 3px ${config.color}33, 0 4px 16px ${config.color}22`
          : "0 2px 8px #87B6BC22",
        transition: "all 0.15s ease",
        cursor: "grab",
        position: "relative",
      }}
    >
      {/* Handles — left (target) */}
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: config.color, border: `2px solid ${C.panel}`, width: 10, height: 10 }}
      />
      {/* Handles — right (source) */}
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: config.color, border: `2px solid ${C.panel}`, width: 10, height: 10 }}
      />
      {/* Handles — top (target) */}
      <Handle
        type="target"
        id="top"
        position={Position.Top}
        style={{ background: config.color, border: `2px solid ${C.panel}`, width: 10, height: 10 }}
      />
      {/* Handles — bottom (source) */}
      <Handle
        type="source"
        id="bottom"
        position={Position.Bottom}
        style={{ background: config.color, border: `2px solid ${C.panel}`, width: 10, height: 10 }}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div
          style={{
            width: 28, height: 28, borderRadius: 8,
            background: `${config.color}28`,
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}
        >
          <Icon size={14} color={config.color} />
        </div>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: config.color, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "monospace" }}>
            {config.label}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginTop: 1 }}>
            {data.label}
          </div>
        </div>
      </div>
      {data.description && (
        <div style={{ fontSize: 11, color: C.textMuted, marginTop: 6, paddingTop: 6, borderTop: `1px solid ${C.border}` }}>
          {data.description}
        </div>
      )}
    </div>
  );
};

// ─── CUSTOM EDGE ──────────────────────────────────────────────────────────────
const CustomEdge = ({
  sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition,
  data, selected, markerEnd,
}: EdgeProps<EdgeData>) => {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  });
  return (
    <>
      <BaseEdge
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: selected ? C.teal : C.teal + "99",
          strokeWidth: selected ? 2 : 1.5,
          strokeDasharray: data?.dashed ? "6 4" : undefined,
          transition: "stroke 0.15s",
        }}
      />
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              background: C.panel,
              border: `1px solid ${C.border}`,
              borderRadius: 6,
              padding: "2px 8px",
              fontSize: 10,
              color: C.textDim,
              fontFamily: "monospace",
              pointerEvents: "none",
            }}
            className="nodrag nopan"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
};

// ─── INITIAL DATA ─────────────────────────────────────────────────────────────
const initialNodes: Node<NodeData>[] = [
  { id: "1", type: "custom", position: { x: 80,  y: 120 }, data: { label: "Web Client",    nodeType: "service",  description: "React SPA" } },
  { id: "2", type: "custom", position: { x: 340, y: 60  }, data: { label: "API Gateway",   nodeType: "gateway",  description: "Rate limiting, routing" } },
  { id: "3", type: "custom", position: { x: 340, y: 200 }, data: { label: "Auth Service",  nodeType: "auth",     description: "JWT / OAuth2" } },
  { id: "4", type: "custom", position: { x: 600, y: 60  }, data: { label: "Order Service", nodeType: "service",  description: "Business logic" } },
  { id: "5", type: "custom", position: { x: 600, y: 200 }, data: { label: "PostgreSQL",    nodeType: "database", description: "Primary store" } },
  { id: "6", type: "custom", position: { x: 600, y: 340 }, data: { label: "Redis Queue",   nodeType: "queue",    description: "Async jobs" } },
  { id: "7", type: "custom", position: { x: 860, y: 200 }, data: { label: "AI Agent",      nodeType: "agent",    description: "OpenAI powered" } },
];

const initialEdges: Edge<EdgeData>[] = [
  { id: "e1-2", source: "1", target: "2", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: { label: "HTTPS" } },
  { id: "e1-3", source: "1", target: "3", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: { label: "Auth" } },
  { id: "e2-4", source: "2", target: "4", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: {} },
  { id: "e4-5", source: "4", target: "5", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: { label: "SQL" } },
  { id: "e4-6", source: "4", target: "6", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: { label: "enqueue", dashed: true } },
  { id: "e6-7", source: "6", target: "7", type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: { label: "job", dashed: true } },
];

// ─── AI TEST PANEL ────────────────────────────────────────────────────────────
interface AITestPanelProps {
  apiKey: string;
  model: string;
  systemPrompt: string;
}

const AITestPanel = ({ apiKey, model, systemPrompt }: AITestPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: "Ready. I'm running with your system prompt. Ask me anything to test the architecture agent behavior." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    if (!apiKey) { setError("Add your OpenAI API key in Settings first."); return; }
    setError("");
    const userMsg: ChatMessage = { role: "user", content: input };
    const newMsgs = [...messages, userMsg];
    setMessages(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: model || "gpt-4o",
          messages: [
            { role: "system", content: systemPrompt || "You are an architecture assistant." },
            ...newMsgs,
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.json() as { error?: { message?: string } };
        throw new Error(err.error?.message ?? `HTTP ${res.status}`);
      }
      const data = await res.json() as { choices: Array<{ message: { content: string } }> };
      setMessages((prev) => [...prev, { role: "assistant", content: data.choices[0].message.content }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div style={{ flex: 1, overflowY: "auto", padding: "16px", display: "flex", flexDirection: "column", gap: 12 }}>
        {messages.map((m, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            style={{ display: "flex", justifyContent: m.role === "user" ? "flex-end" : "flex-start" }}
          >
            <div style={{
              maxWidth: "80%",
              background: m.role === "user" ? C.accentDim : C.panel,
              border: `1px solid ${m.role === "user" ? C.accent + "44" : C.border}`,
              borderRadius: m.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
              padding: "10px 14px", fontSize: 13, color: C.text, lineHeight: 1.6, whiteSpace: "pre-wrap",
            }}>
              {m.content}
            </div>
          </motion.div>
        ))}
        {loading && (
          <div style={{ display: "flex", gap: 8, alignItems: "center", color: C.textMuted, fontSize: 13 }}>
            <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> Thinking...
          </div>
        )}
        {error && (
          <div style={{ display: "flex", gap: 8, alignItems: "center", color: C.red, fontSize: 12, background: "#F8717111", border: `1px solid ${C.red}44`, borderRadius: 8, padding: "8px 12px" }}>
            <AlertCircle size={13} /> {error}
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div style={{ padding: "12px 16px", borderTop: `1px solid ${C.border}`, display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
          placeholder="Test your agent..."
          style={{ flex: 1, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", color: C.text, fontSize: 13, outline: "none" }}
        />
        <button
          onClick={() => void send()}
          disabled={loading || !input.trim()}
          style={{ background: C.accent, border: "none", borderRadius: 10, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", cursor: loading ? "not-allowed" : "pointer", opacity: loading || !input.trim() ? 0.5 : 1, flexShrink: 0 }}
        >
          <Send size={16} color="#fff" />
        </button>
      </div>
    </div>
  );
};

// ─── SETTINGS PANEL ───────────────────────────────────────────────────────────
interface SettingsPanelProps {
  apiKey: string; setApiKey: (v: string) => void;
  model: string;  setModel:  (v: string) => void;
  systemPrompt: string; setSystemPrompt: (v: string) => void;
}

const MODELS = ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo", "o1-preview", "o1-mini"];

const SettingsPanel = ({ apiKey, setApiKey, model, setModel, systemPrompt, setSystemPrompt }: SettingsPanelProps) => {
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyKey = () => {
    void navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 20, overflowY: "auto" }}>
      {/* API Key */}
      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
          OpenAI API Key
        </label>
        <div style={{ position: "relative" }}>
          <input
            type={showKey ? "text" : "password"}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            style={{ width: "100%", background: C.surface, border: `1px solid ${apiKey ? C.green + "66" : C.border}`, borderRadius: 10, padding: "10px 80px 10px 14px", color: C.text, fontSize: 13, fontFamily: "monospace", outline: "none", boxSizing: "border-box" }}
          />
          <div style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 6 }}>
            <button onClick={() => setShowKey(!showKey)} style={{ background: "none", border: "none", cursor: "pointer", color: C.textMuted, padding: 2 }}>
              {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
            {apiKey && (
              <button onClick={copyKey} style={{ background: "none", border: "none", cursor: "pointer", color: C.textMuted, padding: 2 }}>
                {copied ? <Check size={14} color={C.green} /> : <Copy size={14} />}
              </button>
            )}
          </div>
        </div>
        {apiKey && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6, fontSize: 11, color: C.green }}>
            <Check size={11} /> Key set
          </div>
        )}
      </div>

      {/* Model presets */}
      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
          Model
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {MODELS.map((m) => (
            <button
              key={m} onClick={() => setModel(m)}
              style={{ background: model === m ? C.accentDim : "transparent", border: `1px solid ${model === m ? C.accent : C.border}`, borderRadius: 8, padding: "8px 12px", color: model === m ? C.text : C.textMuted, fontSize: 13, fontFamily: "monospace", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              {m} {model === m && <Check size={13} color={C.accent} />}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 10 }}>
          <label style={{ fontSize: 11, color: C.textMuted, display: "block", marginBottom: 6 }}>Custom model name</label>
          <input
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="e.g. ft:gpt-4o:my-org:custom"
            style={{ width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", color: C.text, fontSize: 12, fontFamily: "monospace", outline: "none", boxSizing: "border-box" }}
          />
        </div>
      </div>

      {/* System Prompt */}
      <div>
        <label style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>
          System Prompt
        </label>
        <textarea
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          rows={8}
          placeholder="You are an expert software architect..."
          style={{ width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: "10px 14px", color: C.text, fontSize: 12, fontFamily: "monospace", outline: "none", resize: "vertical", lineHeight: 1.6, boxSizing: "border-box" }}
        />
      </div>
    </div>
  );
};

// ─── NODE PALETTE ─────────────────────────────────────────────────────────────
interface NodePaletteProps { onAddNode: (type: string) => void; }

const NodePalette = ({ onAddNode }: NodePaletteProps) => (
  <div style={{ padding: "12px 16px" }}>
    <div style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
      Components
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {Object.entries(NODE_CONFIGS).map(([type, cfg]) => {
        const Icon = cfg.icon;
        return (
          <button
            key={type}
            onClick={() => onAddNode(type)}
            style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, padding: "8px 12px", color: C.textDim, fontSize: 12, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 10, transition: "all 0.1s" }}
            onMouseEnter={(e) => { e.currentTarget.style.borderColor = cfg.color + "88"; e.currentTarget.style.color = cfg.color; e.currentTarget.style.background = cfg.color + "11"; }}
            onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.textDim; e.currentTarget.style.background = "transparent"; }}
          >
            <div style={{ width: 24, height: 24, borderRadius: 6, background: cfg.color + "22", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={12} color={cfg.color} />
            </div>
            {cfg.label}
            <Plus size={12} style={{ marginLeft: "auto" }} />
          </button>
        );
      })}
    </div>
  </div>
);

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
let nodeIdCounter = 8;
type ActiveTab = "canvas" | "blueprint" | "test";
type LeftPanel = "palette" | "settings";

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState<NodeData>(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<EdgeData>(initialEdges);
  const nodeTypes = useMemo(() => ({ custom: CustomNode }), []);
  const edgeTypes = useMemo(() => ({ custom: CustomEdge }), []);

  const [activeTab, setActiveTab]       = useState<ActiveTab>("canvas");
  const [leftPanel, setLeftPanel]       = useState<LeftPanel>("palette");
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [blueprint, setBlueprint]       = useState("");
  const [selectedNode, setSelectedNode] = useState<Node<NodeData> | null>(null);
  const [apiKey, setApiKey]             = useState("");
  const [model, setModel]               = useState("gpt-4o");
  const [systemPrompt, setSystemPrompt] = useState(
    "You are an expert software architect. Analyze component diagrams, identify bottlenecks, and provide actionable recommendations."
  );

  const onConnect: OnConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) =>
        addEdge(
          { ...params, type: "custom", markerEnd: { type: MarkerType.ArrowClosed, color: C.teal }, data: {} },
          eds
        )
      ),
    [setEdges]
  );

  const addNode = (type: string) => {
    const id = String(nodeIdCounter++);
    const config = NODE_CONFIGS[type] ?? NODE_CONFIGS.service;
    setNodes((nds) => [
      ...nds,
      { id, type: "custom", position: { x: 200 + Math.random() * 200, y: 150 + Math.random() * 150 }, data: { label: config.label, nodeType: type, description: "" } },
    ]);
  };

  const deleteSelected = () => {
    setNodes((nds) => nds.filter((n) => !n.selected));
    setEdges((eds) => eds.filter((e) => !e.selected));
  };

  const compileBlueprint = () => {
    let md = `# Architecture Blueprint\n`;
    md += `> Generated by ClusterIDE — paste into your AI agent\n\n`;
    md += `## Components\n`;
    nodes.forEach((n) => {
      const cfg = NODE_CONFIGS[n.data.nodeType] ?? NODE_CONFIGS.service;
      md += `- **[${n.id}] ${n.data.label}** \`${cfg.label}\``;
      if (n.data.description) md += ` — ${n.data.description}`;
      md += "\n";
    });
    md += `\n## Data Flow\n`;
    edges.forEach((e) => {
      const src = nodes.find((n) => n.id === e.source);
      const tgt = nodes.find((n) => n.id === e.target);
      if (src && tgt) {
        md += `- \`${src.data.label}\` → \`${tgt.data.label}\``;
        if (e.data?.label) md += ` *(${e.data.label})*`;
        if (e.data?.dashed) md += ` [async]`;
        md += "\n";
      }
    });
    md += `\n## Agent Instructions\n`;
    md += `1. Scaffold project based on the component list above.\n`;
    md += `2. Implement interfaces following the data flow definitions.\n`;
    md += `3. Use async patterns for [async] flows.\n`;
    md += `4. Await review before final compilation.\n\n`;
    md += `---\n*Model: ${model} | Components: ${nodes.length} | Connections: ${edges.length}*\n`;
    setBlueprint(md);
    setActiveTab("blueprint");
  };

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node<NodeData>) => {
    setSelectedNode(node);
  }, []);

  const updateNodeLabel = (id: string, label: string) => {
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, label } } : n)));
  };
  const updateNodeDesc = (id: string, description: string) => {
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, description } } : n)));
  };

  const SIDEBAR_W = 220;

  return (
    <div style={{ width: "100vw", height: "100vh", background: C.bg, display: "flex", flexDirection: "column", fontFamily: "'Inter', 'SF Pro Display', -apple-system, sans-serif", overflow: "hidden" }}>
      <style>{`
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .react-flow__attribution { display: none; }
        .react-flow__controls { background: ${C.panel} !important; border: 1px solid ${C.border} !important; border-radius: 10px !important; overflow: hidden; box-shadow: 0 2px 8px #87B6BC33 !important; }
        .react-flow__controls-button { background: ${C.panel} !important; border-color: ${C.border} !important; color: ${C.text} !important; fill: ${C.text} !important; }
        .react-flow__controls-button:hover { background: ${C.surface} !important; }
        .react-flow__minimap { background: ${C.panel} !important; border: 1px solid ${C.border} !important; border-radius: 10px !important; box-shadow: 0 2px 8px #87B6BC33 !important; }
        .react-flow__handle { width: 10px !important; height: 10px !important; background: ${C.teal} !important; border: 2px solid ${C.panel} !important; transition: all 0.15s !important; }
        .react-flow__handle:hover { background: ${C.red} !important; transform: scale(1.4) !important; }
      `}</style>

      {/* ── TOPBAR ── */}
      <div style={{ height: 52, background: C.surface, borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", padding: "0 16px", gap: 12, flexShrink: 0, zIndex: 100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 8 }}>
          <div style={{ width: 28, height: 28, background: `linear-gradient(135deg, ${C.accent}, #7C3AED)`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <GitBranch size={14} color="#fff" />
          </div>
          <span style={{ fontSize: 15, fontWeight: 700, color: C.text, letterSpacing: "-0.02em" }}>ClusterIDE</span>
        </div>

        <div style={{ width: 1, height: 24, background: C.border }} />

        {([
          { id: "canvas",    icon: LayoutTemplate, label: "Canvas"    },
          { id: "blueprint", icon: FileCode2,       label: "Blueprint" },
          { id: "test",      icon: MessageSquare,   label: "AI Test"   },
        ] as const).map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 8, border: "none", background: activeTab === id ? C.accentDim : "transparent", color: activeTab === id ? C.accent : C.textMuted, fontSize: 13, fontWeight: 500, cursor: "pointer", transition: "all 0.1s" }}
          >
            <Icon size={14} />
            {label}
            {id === "test" && apiKey && <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.green }} />}
          </button>
        ))}

        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          {activeTab === "canvas" && (
            <>
              <button onClick={deleteSelected} title="Delete selected" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 8, border: `1px solid ${C.border}`, background: "transparent", color: C.textMuted, fontSize: 12, cursor: "pointer" }}>
                <Trash2 size={13} />
              </button>
              <button onClick={compileBlueprint} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: "none", background: C.accent, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <Zap size={14} /> Compile
              </button>
            </>
          )}
          {activeTab === "blueprint" && blueprint && (
            <button onClick={() => void navigator.clipboard.writeText(blueprint)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 8, border: `1px solid ${C.border}`, background: "transparent", color: C.textDim, fontSize: 13, cursor: "pointer" }}>
              <Copy size={14} /> Copy
            </button>
          )}
          <button
            onClick={() => setLeftPanel(leftPanel === "settings" ? "palette" : "settings")}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 12px", borderRadius: 8, border: `1px solid ${leftPanel === "settings" ? C.accent : C.border}`, background: leftPanel === "settings" ? C.accentDim : "transparent", color: leftPanel === "settings" ? C.accent : C.textMuted, fontSize: 12, cursor: "pointer" }}
          >
            <Settings size={14} />
            {apiKey ? "Configured" : "Setup"}
          </button>
        </div>
      </div>

      {/* ── BODY ── */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* ── LEFT SIDEBAR ── */}
        <AnimatePresence initial={false}>
          {!leftCollapsed && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: SIDEBAR_W, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              style={{ background: C.panel, borderRight: `1px solid ${C.border}`, overflow: "hidden", flexShrink: 0, display: "flex", flexDirection: "column" }}
            >
              <div style={{ overflowY: "auto", flex: 1 }}>
                {leftPanel === "palette"
                  ? <NodePalette onAddNode={addNode} />
                  : <SettingsPanel apiKey={apiKey} setApiKey={setApiKey} model={model} setModel={setModel} systemPrompt={systemPrompt} setSystemPrompt={setSystemPrompt} />
                }
              </div>

              {selectedNode && leftPanel === "palette" && (
                <div style={{ borderTop: `1px solid ${C.border}`, padding: "12px 16px", background: C.surface }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: C.textMuted, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
                    Selected Node
                  </div>
                  <input
                    value={selectedNode.data.label}
                    onChange={(e) => { updateNodeLabel(selectedNode.id, e.target.value); setSelectedNode((s) => s ? { ...s, data: { ...s.data, label: e.target.value } } : s); }}
                    style={{ width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", color: C.text, fontSize: 12, outline: "none", marginBottom: 6 }}
                  />
                  <textarea
                    value={selectedNode.data.description ?? ""}
                    onChange={(e) => { updateNodeDesc(selectedNode.id, e.target.value); setSelectedNode((s) => s ? { ...s, data: { ...s.data, description: e.target.value } } : s); }}
                    placeholder="Description..."
                    rows={2}
                    style={{ width: "100%", background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 10px", color: C.text, fontSize: 11, outline: "none", resize: "none", fontFamily: "inherit" }}
                  />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sidebar toggle */}
        <button
          onClick={() => setLeftCollapsed(!leftCollapsed)}
          style={{ position: "absolute", left: leftCollapsed ? 0 : SIDEBAR_W - 12, top: "50%", transform: "translateY(-50%)", zIndex: 200, width: 20, height: 40, background: C.panel, border: `1px solid ${C.border}`, borderRadius: "0 6px 6px 0", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: C.textMuted, marginTop: 26 }}
        >
          {leftCollapsed ? <ChevronRight size={11} /> : <ChevronLeft size={11} />}
        </button>

        {/* ── MAIN CONTENT ── */}
        <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>
          {activeTab === "canvas" && (
            <ReactFlow
              nodes={nodes} edges={edges}
              nodeTypes={nodeTypes} edgeTypes={edgeTypes}
              onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onPaneClick={() => setSelectedNode(null)}
              fitView deleteKeyCode="Delete"
              style={{ background: C.bg }}
            >
              <Background color={C.border} gap={24} size={1} />
              <Controls />
              <MiniMap nodeColor={(n) => { const cfg = NODE_CONFIGS[n.data?.nodeType as string]; return cfg ? cfg.color + "88" : C.borderLight; }} maskColor="#0D0F14bb" />
              <Panel position="top-right" style={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 10, padding: "8px 12px", fontSize: 11, color: C.textMuted }}>
                {nodes.length} nodes · {edges.length} edges · <span style={{ color: C.textDim }}>Del</span> to delete
              </Panel>
            </ReactFlow>
          )}

          {activeTab === "blueprint" && (
            <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
              {blueprint ? (
                <div style={{ flex: 1, overflow: "auto", padding: 24 }}>
                  <pre style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: 24, color: C.text, fontSize: 13, fontFamily: "'JetBrains Mono', 'Fira Code', monospace", lineHeight: 1.7, whiteSpace: "pre-wrap", margin: 0 }}>
                    {blueprint}
                  </pre>
                </div>
              ) : (
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: C.textMuted, gap: 12 }}>
                  <FileCode2 size={40} color={C.border} />
                  <div style={{ fontSize: 15, color: C.textDim }}>No blueprint yet</div>
                  <button onClick={() => setActiveTab("canvas")} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 8, border: `1px solid ${C.border}`, background: "transparent", color: C.textMuted, fontSize: 13, cursor: "pointer" }}>
                    <ArrowRight size={13} /> Go to Canvas & Compile
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === "test" && (
            <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
              <div style={{ padding: "12px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10, background: C.surface }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: apiKey ? C.green : C.red }} />
                <span style={{ fontSize: 12, color: C.textDim, fontFamily: "monospace" }}>
                  {apiKey ? `${model} · ready` : "No API key — go to Settings"}
                </span>
                {blueprint && (
                  <span style={{ marginLeft: "auto", fontSize: 11, color: C.textMuted, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 6, padding: "3px 8px" }}>
                    Blueprint injected into context
                  </span>
                )}
              </div>
              <AITestPanel
                apiKey={apiKey} model={model}
                systemPrompt={blueprint ? `${systemPrompt}\n\n--- ARCHITECTURE BLUEPRINT ---\n${blueprint}` : systemPrompt}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}