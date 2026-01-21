const express = require('express');

const http = require('http');

const { Server } = require("socket.io");

const cors = require('cors');



const app = express();

app.use(cors());

const server = http.createServer(app);

const io = new Server(server, { cors: { origin: "*" } });



// --- ⚙️ CONFIG & AUTONOMOUS THRESHOLDS ---

const ROWS = 30;

const COLS = 30;

const TICK_RATE = 300;

const MAX_CHARGING_SLOTS = 2;

const MAINTENANCE_THRESHOLD = 50;



// --- 📊 STATE AWARENESS ---

let staticMap = Array(ROWS).fill().map(() => Array(COLS).fill(0));

let heatmap = Array(ROWS).fill().map(() => Array(COLS).fill(0));

let taskHistory = [];

let autopilotActive = true;



// --- 🏗️ VIRTUAL FACTORY LAYOUT ---

for (let i = 0; i < ROWS; i++) { staticMap[i][0] = 4; staticMap[i][COLS - 1] = 4; }

for (let j = 0; j < COLS; j++) { staticMap[0][j] = 4; staticMap[ROWS - 1][j] = 4; }

for (let i = 0; i < ROWS; i++) { if (i < 13 || i > 17) { staticMap[i][13] = 4; staticMap[i][17] = 4; } }

for (let j = 0; j < COLS; j++) { if (j < 13 || j > 17) { staticMap[13][j] = 4; staticMap[17][j] = 4; } }



for (let c = 3; c <= 10; c += 3) for (let r = 2; r < 12; r++) staticMap[r][c] = 4;

for (let r = 20; r < 28; r += 2) for (let c = 20; c < 28; c += 2) staticMap[r][c] = 4;

for (let r = 3; r < 12; r += 4) for (let c = 20; c < 28; c += 3) { staticMap[r][c] = 4; staticMap[r+1][c] = 4; }



const doorCoords = [{r:7,c:13},{r:22,c:13},{r:7,c:17},{r:22,c:17},{r:13,c:7},{r:13,c:22},{r:17,c:7},{r:17,c:22}];

doorCoords.forEach(d => { if(staticMap[d.r]) staticMap[d.r][d.c] = 0; });

for (let c = 20; c < 29; c++) staticMap[28][c] = 5;



// --- 🤖 FLEET INITIALIZATION ---

let robots = [

  { id: 1, x: 15, y: 15, color: '#3b82f6', battery: 95, status: 'Idle', task: 'Ready', workTimer: 0, targetX: 15, targetY: 15, velocity: 0, stress: 0, paused: false, waitCount: 0, priority: Math.random() },

  { id: 2, x: 15, y: 14, color: '#ef4444', battery: 80, status: 'Idle', task: 'Ready', workTimer: 0, targetX: 15, targetY: 14, velocity: 0, stress: 0, paused: false, waitCount: 0, priority: Math.random() },

  { id: 3, x: 14, y: 15, color: '#eab308', battery: 45, status: 'Idle', task: 'Ready', workTimer: 0, targetX: 14, targetY: 15, velocity: 0, stress: 0, paused: false, waitCount: 0, priority: Math.random() },

  { id: 4, x: 16, y: 15, color: '#22c55e', battery: 70, status: 'Idle', task: 'Ready', workTimer: 0, targetX: 16, targetY: 15, velocity: 0, stress: 0, paused: false, waitCount: 0, priority: Math.random() },

  { id: 5, x: 15, y: 5,  color: '#a855f7', battery: 60, status: 'Idle', task: 'Ready', workTimer: 0, targetX: 15, targetY: 5,  velocity: 0, stress: 0, paused: false, waitCount: 0, priority: Math.random() }

];



const ZONE_CAPACITY = { "Warehouse": 5, "Production": 3, "Packaging": 3, "Shipping": 5, "Charging": 2 };

const ZONES = {



  // Narrowing target ranges ensures robots don't cluster in one corner

  "Warehouse":  { x: [1, 5], y: [1, 5], next: "Production", work: "Loading Rack..." },

  "Production": { x: [2, 10], y: [20, 25], next: "Packaging", work: "Assembling..." },

  "Packaging":  { x: [26, 28], y: [26, 28], next: "Shipping", work: "Sealing..." },

  "Shipping":   { x: [26, 28], y: [2, 10], next: "Warehouse", work: "Offloading..." },

  "Charging":   { x: [28, 28], y: [20, 29], work: "Recharging..." },

  "Ready":      { x: [14, 16], y: [14, 16], work: "Standby" }

};



// --- 🧠 5️⃣ PREDICTIVE ANTI-DEADLOCK AGENT ---

function findSmartPath(startX, startY, targetX, targetY, robotId) {

  let openList = [{ x: startX, y: startY, g: 0, f: 0, path: [] }];

  let closedSet = new Set();

  while (openList.length > 0) {

    openList.sort((a, b) => a.f - b.f);

    let current = openList.shift();

    if (current.x === targetX && current.y === targetY) return current.path;

    let key = `${current.x},${current.y}`;

    if (closedSet.has(key)) continue;

    closedSet.add(key);



    [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([dx, dy]) => {

      let nx = current.x + dx, ny = current.y + dy;

      if (nx >= 0 && nx < ROWS && ny >= 0 && ny < COLS && staticMap[nx][ny] !== 4) {

        const blockingBot = robots.find(r => r.id !== robotId && r.x === nx && r.y === ny);

       

        /** 🚦 PREDICTIVE LOGIC: Assign extreme costs to "stuck" or broken units to trigger detours

         * If a robot is in maintenance or yielding, it becomes a "Phantom Wall".

         */

        let trafficCost = 1;

        if (blockingBot) {

          trafficCost = (blockingBot.status.includes("MAINTENANCE") || blockingBot.status.includes("YIELDING")) ? 255 : 50;

        }



        let h = Math.abs(nx - targetX) + Math.abs(ny - targetY);

        let g = current.g + trafficCost;

        openList.push({ x: nx, y: ny, g, f: g + h, path: [...current.path, { x: nx, y: ny }] });

      }

    });

  }

  return null;

}



function assignBotTask(bot, taskName) {

  const zone = ZONES[taskName] || ZONES["Ready"];

  const currentInZone = robots.filter(r => r.task === taskName).length;

  if (currentInZone >= (ZONE_CAPACITY[taskName] || 99)) {

    bot.status = "ZONE CAPACITY REACHED: QUEUING";

    return;

  }

  if (bot.task !== "Ready" && taskName === "Ready") {

    taskHistory.push({ id: bot.id, completedTask: bot.task, timestamp: Date.now() });

    if (taskHistory.length > 15) taskHistory.shift();

  }

  bot.task = taskName;

  bot.targetX = Math.floor(Math.random() * (zone.x[1] - zone.x[0]) + zone.x[0]);

  bot.targetY = Math.floor(Math.random() * (zone.y[1] - zone.y[0]) + zone.y[0]);

  bot.status = `Routing to ${taskName}`;

  bot.workTimer = 0; bot.waitCount = 0;

}



io.on("connection", (socket) => {

  socket.on("toggleAutopilot", () => { autopilotActive = !autopilotActive; io.emit("autopilotStatus", autopilotActive); });

  socket.on("assignTask", ({ robotId, taskName }) => {

    const bot = robots.find(r => r.id === robotId);

    if (bot) { bot.paused = false; bot.stress = 0; assignBotTask(bot, taskName); }

  });

  // --- ⚙️ ADDED TO io.on("connection") ---

socket.on("chatQuery", (query) => {

  const text = query.toLowerCase();

  let response = "I'm monitoring the fleet. How can I help?";



  if (text.includes("status") || text.includes("health")) {

    const avgStress = Math.round(robots.reduce((a, b) => a + b.stress, 0) / robots.length);

    response = `Fleet health is nominal. Average motor strain is ${avgStress} units.`;

  }

  else if (text.includes("lowest battery")) {

    const bot = [...robots].sort((a, b) => a.battery - b.battery)[0];

    response = `AGV-${bot.id} is currently lowest at ${Math.round(bot.battery)}%. Predictive Charging is monitoring it.`;

  }

  else if (text.includes("deadlock") || text.includes("stuck")) {

    const stuck = robots.filter(r => r.status.includes("DEADLOCK")).length;

    response = stuck > 0 ? `I detect ${stuck} units in resolution. Predictive agents are rerouting.` : "No deadlocks detected. Flow is smooth.";

  }

  else if (text.includes("repair") || text.includes("fix")) {

    const id = text.match(/\d+/);

    if (id) {

      const bot = robots.find(r => r.id === parseInt(id[0]));

      if (bot) {

        bot.stress = 0;

        response = `Autonomous Repair command sent to AGV-${bot.id}. Stress reset to 0.`;

      }

    }

  }



  socket.emit("chatResponse", response);

});

  socket.on("togglePause", (id) => {

    const bot = robots.find(r => r.id === id);

    if (bot) bot.paused = !bot.paused;

  });

});



// --- ⚙️ ORCHESTRATOR LOOP ---

setInterval(() => {

  const chargingNow = robots.filter(r => r.task === "Charging").length;



  robots.forEach(bot => {

    if (bot.paused) return;



    // 🤖 AUTOPILOT AGENT

    if (autopilotActive && bot.task === 'Ready' && bot.status === "Standby") assignBotTask(bot, "Warehouse");



    // 🔟 AUTONOMOUS SERVICE AGENT (Prevents maintenance downtime)

    if (bot.stress >= MAINTENANCE_THRESHOLD && bot.task !== 'Charging') {

      // Intercept bot for maintenance ONLY if not currently carrying cargo, else queue for after task.

      if (bot.task === 'Ready') {

          assignBotTask(bot, "Charging"); // Charging zone serves as a Repair Bay.

          bot.status = "SERVICE INTERCEPT: REPAIRING";

      }

    }



    const shouldCharge = bot.battery < 25 || (bot.battery < 65 && chargingNow < MAX_CHARGING_SLOTS && bot.task === 'Ready');

    if (shouldCharge && bot.task !== 'Charging') assignBotTask(bot, "Charging");



    if (bot.x === bot.targetX && bot.y === bot.targetY) {

      bot.velocity = 0;

      if (bot.task === "Charging") {

        bot.battery = Math.min(100, bot.battery + 2.5);

        bot.stress = Math.max(0, bot.stress - 5); // 🛠️ Fast repair during charging

        bot.status = "RECOVERY & CHARGING";

        if (bot.battery > 95 && bot.stress === 0) assignBotTask(bot, "Ready");

      } else if (bot.task !== "Ready") {

        if (bot.workTimer < 15) { bot.status = ZONES[bot.task].work; bot.workTimer++; }

        else { assignBotTask(bot, ZONES[bot.task].next); }

      }

    } else {

      let path = findSmartPath(bot.x, bot.y, bot.targetX, bot.targetY, bot.id);

      if (path && path.length > 0) {

        const next = path[0];

        const obstacleBot = robots.find(r => r.id !== bot.id && r.x === next.x && r.y === next.y);

       

        if (!obstacleBot) {

          bot.velocity = Math.min(bot.velocity + 0.2, 1);

          bot.x = next.x; bot.y = next.y;

          bot.battery -= (0.05 + (bot.velocity * 0.08));

          bot.status = "SMOOTH FLOW";

          bot.waitCount = 0;

          heatmap[bot.x][bot.y]++;

        } else {

          // 🚦 PROACTIVE DEADLOCK RESOLVER

          bot.velocity = 0;

          bot.waitCount++;

          bot.stress += 0.4; // Stress reduced due to better avoidance

          bot.status = "TRAFFIC DELAY";



          if (bot.waitCount > 1) { // Immediate resolution

            if (bot.priority < obstacleBot.priority) {

              bot.status = "DEADLOCK: YIELDING";

              const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]];

              for (const [sx, sy] of sides) {

                const tx = bot.x + sx, ty = bot.y + sy;

                if (tx >= 0 && tx < ROWS && ty >= 0 && ty < COLS && staticMap[tx][ty] === 0) {

                  if (!robots.some(r => r.x === tx && r.y === ty)) {

                    bot.x = tx; bot.y = ty; bot.waitCount = 0; break;

                  }

                }

              }

            } else { bot.status = "DEADLOCK: RESOLVING"; }

          }

        }

      }

    }

  });



  io.emit("update", {

    grid: staticMap, robots, taskHistory, autopilotActive,

    fleetStats: {

      avgBattery: Math.round(robots.reduce((a, b) => a + b.battery, 0) / robots.length),

      activeTasks: robots.filter(r => r.task !== 'Ready').length,

      totalCongestion: Math.round(robots.reduce((a, b) => a + b.stress, 0))

    }

  });

}, TICK_RATE);



server.listen(3001, () => { console.log('✅ OPTIFLOW V6.0 HYPER-AUTONOMOUS READY'); }); 