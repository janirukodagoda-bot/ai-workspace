import { useState, useRef, useEffect } from "react";

const C = {
  bg: "#f5f0e8",
  surface: "#faf7f2",
  card: "#fffdf9",
  border: "#e8e0d0",
  borderDark: "#d4c9b5",
  accent: "#b5651d",
  accentLight: "#b5651d18",
  accentMid: "#b5651d33",
  green: "#4a7c59",
  greenLight: "#4a7c5918",
  amber: "#c8860a",
  amberLight: "#c8860a18",
  red: "#b04040",
  redLight: "#b0404018",
  text: "#2c2416",
  textMid: "#5c4f3a",
  muted: "#9c8f7a",
  highlight: "#ede8de",
  shadow: "rgba(44,36,22,0.08)",
};

const initialProjects = [
  {
    id: 1,
    name: "Website Redesign",
    color: C.accent,
    tasks: [
      { id: 1, title: "Wireframe homepage", status: "done", priority: "high", assignee: "You" },
      { id: 2, title: "Design system setup", status: "in-progress", priority: "high", assignee: "You" },
      { id: 3, title: "Mobile responsiveness", status: "todo", priority: "medium", assignee: "You" },
      { id: 4, title: "SEO audit", status: "todo", priority: "low", assignee: "You" },
    ],
  },
  {
    id: 2,
    name: "Product Launch",
    color: C.green,
    tasks: [
      { id: 5, title: "Write launch copy", status: "in-progress", priority: "high", assignee: "You" },
      { id: 6, title: "Email campaign", status: "todo", priority: "high", assignee: "You" },
      { id: 7, title: "Social media assets", status: "todo", priority: "medium", assignee: "You" },
    ],
  },
  {
    id: 3,
    name: "Customer Research",
    color: C.amber,
    tasks: [
      { id: 8, title: "Interview 10 users", status: "done", priority: "high", assignee: "You" },
      { id: 9, title: "Survey analysis", status: "in-progress", priority: "medium", assignee: "You" },
      { id: 10, title: "Insight report", status: "todo", priority: "medium", assignee: "You" },
    ],
  },
];

const statusConfig = {
  todo: { label: "To Do", color: C.muted, bg: C.highlight },
  "in-progress": { label: "In Progress", color: C.amber, bg: C.amberLight },
  done: { label: "Done", color: C.green, bg: C.greenLight },
};

const priorityConfig = {
  high: { label: "High", color: C.red, bg: C.redLight },
  medium: { label: "Medium", color: C.amber, bg: C.amberLight },
  low: { label: "Low", color: C.green, bg: C.greenLight },
};

function generateAIResponse(userMessage, projects) {
  return fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: `You are an AI project management assistant embedded in a task management tool called TaskFlow.
You help users understand their projects, automate workflows, and generate reports.
Here is the current project data: ${JSON.stringify(projects, null, 2)}

Be concise, warm, and practical. Format responses cleanly with line breaks.
When suggesting automations, be specific. When generating reports, use bullet points.
Never use markdown headers with #. Keep responses under 200 words.`,
      messages: [{ role: "user", content: userMessage }],
    }),
  })
    .then((r) => r.json())
    .then((d) => d.content?.[0]?.text || "Sorry, I couldn't process that.");
}

export default function TaskFlowAI() {
  const [projects, setProjects] = useState(initialProjects);
  const [activeProject, setActiveProject] = useState(1);
  const [agentOpen, setAgentOpen] = useState(true);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I'm your AI project agent. Ask me to summarize progress, generate a report, or suggest automations for your work.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [addingTask, setAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const project = projects.find((p) => p.id === activeProject);
  const grouped = {
    todo: project?.tasks.filter((t) => t.status === "todo") || [],
    "in-progress": project?.tasks.filter((t) => t.status === "in-progress") || [],
    done: project?.tasks.filter((t) => t.status === "done") || [],
  };
  const totalTasks = project?.tasks.length || 0;
  const doneTasks = grouped.done.length;
  const progress = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setLoading(true);
    try {
      const reply = await generateAIResponse(userMsg, projects);
      setMessages((m) => [...m, { role: "assistant", text: reply }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Something went wrong. Please try again." }]);
    }
    setLoading(false);
  };

  const cycleStatus = (taskId) => {
    const order = ["todo", "in-progress", "done"];
    setProjects((prev) =>
      prev.map((p) => ({
        ...p,
        tasks: p.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return { ...t, status: order[(order.indexOf(t.status) + 1) % order.length] };
        }),
      }))
    );
  };

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject
          ? { ...p, tasks: [...p.tasks, { id: Date.now(), title: newTaskTitle.trim(), status: "todo", priority: "medium", assignee: "You" }] }
          : p
      )
    );
    setNewTaskTitle("");
    setAddingTask(false);
  };

  const quickPrompts = ["Summarize progress", "What to focus on?", "Status report", "Suggest automations"];

  return (
    <div style={{
      display: "flex", height: "100vh",
      background: C.bg,
      fontFamily: "'Lora', 'Georgia', serif",
      color: C.text, overflow: "hidden",
    }}>
      {/* Sidebar */}
      <div style={{
        width: 232, background: C.surface,
        borderRight: `1px solid ${C.border}`,
        display: "flex", flexDirection: "column",
        flexShrink: 0, boxShadow: `2px 0 10px ${C.shadow}`,
      }}>
        <div style={{ padding: "22px 20px 18px", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9,
              background: C.accent, display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: 16, color: "#fff",
              boxShadow: `0 2px 8px ${C.accent}44`,
            }}>✦</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15, color: C.text, letterSpacing: "-0.2px" }}>TaskFlow</div>
              <div style={{ fontSize: 10, color: C.muted, fontFamily: "sans-serif", letterSpacing: "0.09em", textTransform: "uppercase" }}>AI Workspace</div>
            </div>
          </div>
        </div>

        <div style={{ padding: "16px 12px", flex: 1 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: C.muted, letterSpacing: "0.12em", padding: "0 8px 10px", textTransform: "uppercase", fontFamily: "sans-serif" }}>
            Projects
          </div>
          {projects.map((p) => {
            const done = p.tasks.filter(t => t.status === "done").length;
            const pct = p.tasks.length ? Math.round(done / p.tasks.length * 100) : 0;
            return (
              <div key={p.id} onClick={() => setActiveProject(p.id)} style={{
                padding: "9px 10px", borderRadius: 8, cursor: "pointer",
                background: activeProject === p.id ? C.highlight : "transparent",
                border: activeProject === p.id ? `1px solid ${C.borderDark}` : "1px solid transparent",
                marginBottom: 4, transition: "all 0.15s",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: activeProject === p.id ? 600 : 400, color: activeProject === p.id ? C.text : C.textMid, flex: 1 }}>
                    {p.name}
                  </span>
                  <span style={{ fontSize: 10, color: C.muted, fontFamily: "sans-serif" }}>{pct}%</span>
                </div>
                <div style={{ height: 3, borderRadius: 99, background: C.border, overflow: "hidden", marginLeft: 16 }}>
                  <div style={{ width: `${pct}%`, height: "100%", borderRadius: 99, background: p.color, transition: "width 0.4s" }} />
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ padding: "12px", borderTop: `1px solid ${C.border}` }}>
          <div onClick={() => setAgentOpen(v => !v)} style={{
            padding: "10px 12px", borderRadius: 8, cursor: "pointer",
            background: agentOpen ? C.accentLight : "transparent",
            border: `1px solid ${agentOpen ? C.accent + "55" : C.border}`,
            display: "flex", alignItems: "center", gap: 10, transition: "all 0.15s",
          }}>
            <span style={{ fontSize: 14, color: C.accent }}>✦</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: agentOpen ? C.accent : C.muted, fontFamily: "sans-serif" }}>AI Agent</span>
            <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.green }} />
              <span style={{ fontSize: 10, color: C.green, fontFamily: "sans-serif" }}>Live</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{
          padding: "20px 28px", borderBottom: `1px solid ${C.border}`,
          background: C.surface, display: "flex", alignItems: "center",
          justifyContent: "space-between", boxShadow: `0 2px 8px ${C.shadow}`,
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: project?.color }} />
              <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, letterSpacing: "-0.4px" }}>{project?.name}</h1>
            </div>
            <div style={{ fontSize: 12, color: C.muted, marginTop: 3, fontFamily: "sans-serif" }}>
              {doneTasks} of {totalTasks} tasks completed
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 100, height: 5, borderRadius: 99, background: C.border, overflow: "hidden" }}>
                <div style={{ width: `${progress}%`, height: "100%", borderRadius: 99, background: project?.color, transition: "width 0.4s" }} />
              </div>
              <span style={{ fontSize: 12, fontWeight: 700, color: C.textMid, fontFamily: "sans-serif" }}>{progress}%</span>
            </div>
            <button onClick={() => setAddingTask(true)} style={{
              padding: "8px 16px", borderRadius: 8,
              background: C.text, color: C.surface,
              border: "none", fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "sans-serif",
              boxShadow: `0 2px 8px ${C.shadow}`,
            }}>+ Add Task</button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "24px 28px" }}>
          {addingTask && (
            <div style={{
              background: C.card, border: `1.5px solid ${C.accent}`,
              borderRadius: 12, padding: "14px 16px",
              marginBottom: 20, display: "flex", gap: 10, alignItems: "center",
              boxShadow: `0 4px 16px ${C.shadow}`,
            }}>
              <input autoFocus value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addTask()}
                placeholder="New task title… press Enter to save"
                style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: C.text, fontSize: 14, fontFamily: "'Lora', serif" }}
              />
              <button onClick={addTask} style={{ background: C.text, color: C.surface, border: "none", borderRadius: 6, padding: "5px 14px", cursor: "pointer", fontSize: 13, fontFamily: "sans-serif" }}>Save</button>
              <button onClick={() => setAddingTask(false)} style={{ background: "transparent", color: C.muted, border: "none", cursor: "pointer", fontSize: 20, lineHeight: 1 }}>×</button>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 20 }}>
            {Object.entries(grouped).map(([status, tasks]) => (
              <div key={status}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  <div style={{ width: 7, height: 7, borderRadius: "50%", background: statusConfig[status].color }} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: C.muted, textTransform: "uppercase", letterSpacing: "0.1em", fontFamily: "sans-serif" }}>
                    {statusConfig[status].label}
                  </span>
                  <span style={{ marginLeft: "auto", fontSize: 11, color: C.muted, background: C.highlight, border: `1px solid ${C.border}`, borderRadius: 4, padding: "1px 7px", fontFamily: "sans-serif" }}>
                    {tasks.length}
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {tasks.map((task) => (
                    <div key={task.id} style={{
                      background: C.card, border: `1px solid ${C.border}`,
                      borderRadius: 10, padding: "13px 15px",
                      cursor: "pointer", boxShadow: `0 1px 4px ${C.shadow}`,
                      transition: "all 0.15s",
                    }}
                      onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.borderDark; e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = `0 4px 14px ${C.shadow}`; }}
                      onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 1px 4px ${C.shadow}`; }}
                    >
                      <div style={{ fontSize: 13.5, fontWeight: 500, marginBottom: 11, lineHeight: 1.45 }}>{task.title}</div>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 4,
                          background: priorityConfig[task.priority].bg, color: priorityConfig[task.priority].color,
                          textTransform: "uppercase", letterSpacing: "0.06em", fontFamily: "sans-serif",
                          border: `1px solid ${priorityConfig[task.priority].color}33`,
                        }}>{task.priority}</span>
                        <button onClick={() => cycleStatus(task.id)} style={{
                          fontSize: 10, padding: "2px 9px", borderRadius: 5,
                          border: `1px solid ${statusConfig[task.status].color}44`,
                          background: statusConfig[task.status].bg,
                          color: statusConfig[task.status].color,
                          cursor: "pointer", fontFamily: "sans-serif", fontWeight: 600,
                        }}>{statusConfig[task.status].label} →</button>
                      </div>
                    </div>
                  ))}
                  {tasks.length === 0 && (
                    <div style={{
                      border: `1.5px dashed ${C.border}`, borderRadius: 10,
                      padding: 24, textAlign: "center", color: C.muted, fontSize: 12, fontFamily: "sans-serif",
                    }}>Nothing here yet</div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Agent */}
      {agentOpen && (
        <div style={{
          width: 320, background: C.surface,
          borderLeft: `1px solid ${C.border}`,
          display: "flex", flexDirection: "column", flexShrink: 0,
          boxShadow: `-2px 0 10px ${C.shadow}`,
        }}>
          <div style={{ padding: "18px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10, background: C.accent,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 16, color: "#fff", boxShadow: `0 2px 8px ${C.accent}44`,
            }}>✦</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>AI Agent</div>
              <div style={{ fontSize: 11, color: C.green, display: "flex", alignItems: "center", gap: 4, fontFamily: "sans-serif" }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: C.green }} />
                Active & ready
              </div>
            </div>
          </div>

          <div style={{ padding: "12px 16px", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 6, flexWrap: "wrap" }}>
            {quickPrompts.map((q) => (
              <button key={q} onClick={() => setInput(q)} style={{
                fontSize: 11, padding: "4px 10px", borderRadius: 6,
                border: `1px solid ${C.border}`, background: C.highlight,
                color: C.textMid, cursor: "pointer", fontFamily: "sans-serif", transition: "all 0.15s",
              }}
                onMouseEnter={(e) => { e.currentTarget.style.borderColor = C.accent + "66"; e.currentTarget.style.color = C.accent; }}
                onMouseLeave={(e) => { e.currentTarget.style.borderColor = C.border; e.currentTarget.style.color = C.textMid; }}
              >{q}</button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((m, i) => (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: m.role === "user" ? "flex-end" : "flex-start" }}>
                <div style={{
                  maxWidth: "88%", padding: "10px 13px",
                  borderRadius: m.role === "user" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                  background: m.role === "user" ? C.text : C.card,
                  border: m.role === "assistant" ? `1px solid ${C.border}` : "none",
                  fontSize: 13, lineHeight: 1.6,
                  color: m.role === "user" ? C.surface : C.text,
                  whiteSpace: "pre-wrap", boxShadow: `0 1px 4px ${C.shadow}`,
                }}>{m.text}</div>
              </div>
            ))}
            {loading && (
              <div style={{ display: "flex" }}>
                <div style={{ padding: "10px 14px", borderRadius: "12px 12px 12px 2px", background: C.card, border: `1px solid ${C.border}`, display: "flex", gap: 5, alignItems: "center" }}>
                  {[0, 1, 2].map((i) => (
                    <div key={i} style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, animation: `bounce 1.2s ${i * 0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div style={{ padding: "12px 16px", borderTop: `1px solid ${C.border}` }}>
            <div style={{
              display: "flex", gap: 8, background: C.card,
              border: `1px solid ${C.borderDark}`, borderRadius: 10,
              padding: "9px 13px", alignItems: "center",
              boxShadow: `inset 0 1px 3px ${C.shadow}`,
            }}>
              <input value={input} onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask your agent…"
                style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: C.text, fontSize: 13, fontFamily: "'Lora', serif" }}
              />
              <button onClick={sendMessage} disabled={loading || !input.trim()} style={{
                background: input.trim() ? C.text : C.border, border: "none", borderRadius: 7,
                width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center",
                cursor: input.trim() ? "pointer" : "default", transition: "background 0.15s",
                flexShrink: 0, fontSize: 13, color: C.surface,
              }}>↑</button>
            </div>
            <div style={{ fontSize: 10, color: C.muted, marginTop: 6, textAlign: "center", fontFamily: "sans-serif" }}>
              Powered by Claude AI
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-5px); opacity: 1; }
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.borderDark}; border-radius: 2px; }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}
