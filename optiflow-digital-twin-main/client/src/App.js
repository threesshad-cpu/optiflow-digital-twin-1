import React, { useState, useEffect } from 'react';

import io from 'socket.io-client';

import FactoryMap from './components/FactoryMap';

import './App.css';



const socket = io.connect("http://localhost:3001");



function App() {

  const [data, setData] = useState({

    grid: [],

    robots: [],

    taskHistory: [],

    autopilotActive: true,

    fleetStats: { avgBattery: 0, activeTasks: 0, totalCongestion: 0 }

  });



  useEffect(() => {

    socket.on("update", (incoming) => setData(incoming));

    return () => socket.off("update");

  }, []);



  const toggleAutopilot = () => socket.emit("toggleAutopilot");

  const handleManualTask = (robotId, taskName) => socket.emit("assignTask", { robotId, taskName });

  const togglePause = (id) => socket.emit("togglePause", id);



  const fleetEnergy = data.fleetStats?.avgBattery || 0;

  const fleetStress = data.fleetStats?.totalCongestion || 0;

const [input, setInput] = useState("");

const [messages, setMessages] = useState([{ text: "System online. Fleet-Bot ready.", type: "bot" }]);



// --- ADD THIS EFFECT ---

useEffect(() => {

  socket.on("chatResponse", (text) => {

    setMessages(prev => [...prev, { text, type: "bot" }]);

  });

  return () => socket.off("chatResponse");

}, []);



const sendMsg = (e) => {

  if (e.key === 'Enter' && input.trim()) {

    setMessages(prev => [...prev, { text: input, type: "user" }]);

    socket.emit("chatQuery", input);

    setInput("");

  }

};

  // 🤖 5️⃣ & 🔟 AGENT STATUS COLOR LOGIC

  const getStatusStyle = (status) => {

    if (status.includes("SERVICE INTERCEPT")) return { color: "#f59e0b", glow: "0 0 10px rgba(245, 158, 11, 0.4)" }; // Maintenance Solver

    if (status.includes("DEADLOCK")) return { color: "#ef4444", glow: "0 0 10px rgba(239, 68, 68, 0.4)" }; // Anti-Deadlock Agent

    if (status.includes("SMOOTH FLOW")) return { color: "#22c55e", glow: "none" };

    return { color: "#38bdf8", glow: "none" };

  };



  return (

    <div className="app-container" style={{ display: 'flex', height: '100vh', background: '#020617', color: '#f8fafc', fontFamily: 'monospace' }}>

     

      <div style={{ flex: 1, position: 'relative' }}>

        <FactoryMap grid={data.grid} robots={data.robots} />

       

        <div className="overlay-header" style={{ position: 'absolute', top: 20, left: 20, pointerEvents: 'none' }}>

          <h1 style={{ color: '#38bdf8', margin: 0, letterSpacing: '2px' }}>OPTIFLOW V6.0</h1>

          <div style={{ color: '#22c55e', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '8px' }}>

            <span style={{ height: '8px', width: '8px', background: '#22c55e', borderRadius: '50%', display: 'inline-block' }}></span>

            FLEET ORCHESTRATOR ONLINE

          </div>

          {/* 🚦 Visual confirmation of the new Predictive Agent */}

          <div style={{ color: '#a855f7', fontSize: '0.65rem', marginTop: '10px', textTransform: 'uppercase' }}>

             Predictive Detouring: ACTIVE | Service Intercept: ENABLED

          </div>

        </div>

      </div>



      <div className="sidebar" style={{ width: 450, background: '#0f172a', borderLeft: '1px solid #1e293b', padding: 25, overflowY: 'auto' }}>

        <div className="chat-interface" style={{ marginTop: 'auto', paddingTop: '20px' }}>

  <div style={{ height: '150px', background: '#020617', borderRadius: '8px', padding: '10px', overflowY: 'auto', marginBottom: '10px', fontSize: '11px', border: '1px solid #1e293b' }}>

    {messages.map((m, i) => (

      <div key={i} style={{ marginBottom: '8px', color: m.type === 'bot' ? '#38bdf8' : '#f8fafc' }}>

        <span style={{ opacity: 0.5 }}>{m.type === 'bot' ? '🤖' : '👤'}: </span>{m.text}

      </div>

    ))}

  </div>

  <input

    value={input}

    onChange={(e) => setInput(e.target.value)}

    onKeyDown={sendMsg}

    placeholder="Ask Fleet-Bot about status..."

    style={{ width: '100%', background: '#1e293b', border: '1px solid #334155', color: 'white', padding: '10px', borderRadius: '6px', fontSize: '11px' }}

  />

</div>

        <button onClick={toggleAutopilot} className={data.autopilotActive ? "active" : ""} style={{

            width: '100%', padding: '16px', marginBottom: '25px', borderRadius: '10px',

            background: data.autopilotActive ? 'rgba(34, 197, 94, 0.15)' : 'rgba(71, 85, 105, 0.2)',

            color: data.autopilotActive ? '#22c55e' : '#94a3b8',

            border: `1px solid ${data.autopilotActive ? '#22c55e' : '#475569'}`,

            fontWeight: 'bold', fontSize: '11px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px'

          }}>

          <div style={{ height: '10px', width: '10px', background: data.autopilotActive ? '#22c55e' : '#64748b', borderRadius: '50%', boxShadow: data.autopilotActive ? '0 0 12px #22c55e' : 'none' }}></div>

          {data.autopilotActive ? "FLEET AUTOPILOT ACTIVE" : "ACTIVATE FLEET AUTOPILOT"}

        </button>



        <section className="metrics" style={{ marginBottom: 30, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>

          <div style={{ background: '#1e293b', padding: 15, borderRadius: 10, border: '1px solid #334155' }}>

            <label style={{ fontSize: 9, color: '#94a3b8', display: 'block', marginBottom: 5 }}>AVERAGE ENERGY</label>

            <div style={{ fontSize: 22, fontWeight: 'bold', color: fleetEnergy > 50 ? '#22c55e' : '#ef4444' }}>{fleetEnergy}%</div>

          </div>

          <div style={{ background: '#1e293b', padding: 15, borderRadius: 10, border: '1px solid #334155' }}>

            <label style={{ fontSize: 9, color: '#94a3b8', display: 'block', marginBottom: 5 }}>FLEET STRESS</label>

            <div style={{ fontSize: 22, fontWeight: 'bold', color: fleetStress > 100 ? '#ef4444' : '#38bdf8' }}>{Math.round(fleetStress)} U</div>

          </div>

        </section>



        <div className="history-log" style={{ height: '100px', background: '#020617', borderRadius: 8, padding: '12px', overflowY: 'auto', marginBottom: 25, fontSize: '9px', border: '1px solid #1e293b' }}>

          {data.taskHistory.map((log, i) => (

            <div key={i} style={{ paddingBottom: '6px', borderBottom: '1px solid #0f172a', color: '#94a3b8', marginBottom: '4px' }}>

              <span style={{color: '#22c55e'}}>[{new Date(log.timestamp).toLocaleTimeString([], {hour12: false})}]</span> AGV-{log.id}: {log.completedTask}

            </div>

          ))}

        </div>



        {data.robots.map(bot => {

          const statusStyle = getStatusStyle(bot.status);

          return (

            <div key={bot.id} className={`unit-card ${bot.status.includes("SERVICE") ? "service-mode" : ""}`} style={{

              background: '#1e293b', padding: 18, borderRadius: 12, marginBottom: 15, borderLeft: `5px solid ${bot.color}`,

              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'

            }}>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>

                <strong style={{ fontSize: 16 }}>AGV-{bot.id}</strong>

                <button onClick={() => togglePause(bot.id)} style={{ background: bot.paused ? '#22c55e' : '#ef4444', border: 'none', color: 'white', padding: '6px 12px', borderRadius: 6, fontSize: 10, fontWeight: 'bold' }}>

                  {bot.paused ? "RESUME" : "HALT"}

                </button>

              </div>



              <div style={{ fontSize: 11, color: statusStyle.color, textShadow: statusStyle.glow, marginBottom: 12, fontWeight: 'bold' }}>

                {bot.status.toUpperCase()}

              </div>

             

              <div className="stat-bars">

                <div style={{ height: 6, background: '#020617', borderRadius: 3, marginBottom: 12 }}>

                  <div style={{ width: `${bot.battery}%`, height: '100%', background: bot.battery < 30 ? '#ef4444' : '#22c55e', transition: 'width 0.4s ease-in-out', borderRadius: 3 }} />

                </div>

               

                {/* 🔟 MOTOR STRESS WITH SERVICE THRESHOLD (70%) */}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 4, color: '#94a3b8' }}>

                  <span>MOTOR DRIVE STRAIN</span>

                  <span>{Math.round(bot.stress)}/50</span>

                </div>

                <div style={{ height: 6, background: '#020617', borderRadius: 3, marginBottom: 15, position: 'relative' }}>

                  {/* Service Intercept Marker at 35 units (70% of 50) */}

                  <div style={{ position: 'absolute', left: '70%', top: 0, height: '100%', width: '2px', background: '#ef4444', opacity: 0.5, zIndex: 1 }}></div>

                  <div style={{

                    width: `${(bot.stress / 50) * 100}%`,

                    height: '100%',

                    background: bot.stress > 35 ? '#f59e0b' : '#38bdf8',

                    transition: 'width 0.4s ease-in-out', borderRadius: 3

                  }} />

                </div>

              </div>



              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>

                {["Warehouse", "Production", "Packaging", "Shipping"].map(zone => (

                  <button key={zone} onClick={() => handleManualTask(bot.id, zone)} style={{ background: '#334155', border: 'none', color: '#cbd5e1', fontSize: 9, padding: '8px', borderRadius: 4, cursor: 'pointer' }}>

                    GO TO {zone.toUpperCase()}

                  </button>

                ))}

              </div>

            </div>

          );

        })}

      </div>

    </div>

  );

}



export default App; 