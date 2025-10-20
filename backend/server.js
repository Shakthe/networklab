const express = require('express');
const bodyParser = require('body-parser');
const { exec } = require('child_process');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const net = require('net');
const util = require('util');
const axios = require('axios');

const execPromise = util.promisify(exec);

const app = express();
app.use(bodyParser.json());

const cors = require('cors');
app.use(cors());

const PORT = 5000;

// Paths
const BASE_IMG = path.join(__dirname, '../images/base.qcow2');
const OVERLAYS_DIR = path.join(__dirname, '../overlays');

// Guacamole credentials
const GUAC_URL = 'http://localhost:8080/guacamole/api';
const GUAC_DATASOURCE = 'postgresql'; // default datasource in Docker Compose
const GUAC_USER = 'guacadmin';
const GUAC_PASS = 'hello';

// Create overlays directory if it doesn't exist
(async () => {
    try {
        await fs.mkdir(OVERLAYS_DIR, { recursive: true });
    } catch (e) {
        console.error("Failed to create overlays directory", e);
        process.exit(1);
    }
})();

// In-memory node store
let nodes = {}; // nodeId => { id, overlayPath, vncPort, status, guacId }

// ------------------------------------------------------------
// Helper: Find free VNC port
// ------------------------------------------------------------
async function findFreeVncPort(startPort = 5905, maxPort = 6000) {
    for (let port = startPort; port <= maxPort; port++) {
        const isFree = await new Promise((resolve) => {
            const server = net.createServer();
            server.once('error', () => resolve(false));
            server.once('listening', () => {
                server.close(() => resolve(true));
            });
            server.listen(port);
        });
        if (isFree) return port;
    }
    throw new Error('No available VNC ports found');
}

// ------------------------------------------------------------
// Helper: Register node in Guacamole
// ------------------------------------------------------------
async function registerGuacamoleConnection(nodeId, vncPort) {
    try {
        // Get token
        const auth = new URLSearchParams({ username: GUAC_USER, password: GUAC_PASS });
        const authRes = await axios.post(`${GUAC_URL}/tokens`, auth.toString(), {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        const token = authRes.data.authToken;

        // Connection JSON
        const connData = {
            name: `node_${nodeId}`,
            protocol: 'vnc',
            parameters: {
                hostname: 'localhost',
                port: vncPort,
                password: ''
            }
        };

        // POST connection
        const res = await axios.post(
            `${GUAC_URL}/session/data/${GUAC_DATASOURCE}/connections`,
            connData,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        return res.data.identifier;
    } catch (err) {
        console.error('Guacamole registration failed:', err.message);
        return null;
    }
}

// ------------------------------------------------------------
// API: Create node
// ------------------------------------------------------------
app.post('/nodes', async (req, res) => {
    try {
        const nodeId = uuidv4();
        const overlayPath = path.join(OVERLAYS_DIR, `node_${nodeId}.qcow2`);
        const vncPort = await findFreeVncPort();
        const cmd = `qemu-img create -f qcow2 -F qcow2 -b ${BASE_IMG} ${overlayPath}`;

        await execPromise(cmd);

        nodes[nodeId] = {
            id: nodeId,
            overlayPath,
            vncPort,
            status: 'stopped',
            guacId: null
        };

        const guacId = await registerGuacamoleConnection(nodeId, vncPort);
        if (guacId) nodes[nodeId].guacId = guacId;

        return res.status(201).json({
            message: 'Node created successfully',
            node: nodes[nodeId],
        });
    } catch (err) {
        console.error('Error creating node:', err);
        return res.status(500).json({ error: err.message });
    }
});

// ------------------------------------------------------------
// API: Start node
// ------------------------------------------------------------
app.post('/nodes/:id/run', async (req, res) => {
    const node = nodes[req.params.id];
    if (!node) return res.status(404).json({ error: 'Node not found' });
    if (node.status === 'running') return res.status(400).json({ error: 'Node already running' });

    try {
        const isPortFree = await new Promise((resolve) => {
            const server = net.createServer();
            server.once('error', () => resolve(false));
            server.once('listening', () => {
                server.close(() => resolve(true));
            });
            server.listen(node.vncPort);
        });

        if (!isPortFree) node.vncPort = await findFreeVncPort();

        const displayNum = node.vncPort - 5900;
        const cmd = `qemu-system-x86_64 -m 512 -drive file=${node.overlayPath},if=virtio,format=qcow2 -cdrom ../images/tinycore.iso -boot d -vnc :${displayNum} -nic user,model=virtio -daemonize`;

        await execPromise(cmd);
        node.status = 'running';

        if (!node.guacId) {
            const guacId = await registerGuacamoleConnection(node.id, node.vncPort);
            if (guacId) node.guacId = guacId;
        }

        return res.json({ message: 'Node started', node });
    } catch (err) {
        console.error('Error starting node:', err);
        return res.status(500).json({ error: err.message });
    }
});

// ------------------------------------------------------------
// API: Stop node
// ------------------------------------------------------------
app.post('/nodes/:id/stop', async (req, res) => {
    const node = nodes[req.params.id];
    if (!node) return res.status(404).json({ error: 'Node not found' });
    if (node.status !== 'running') return res.status(400).json({ error: 'Node not running' });

    try {
        const cmd = `pkill -f "${node.overlayPath}"`;
        await execPromise(cmd).catch(() => {});
        node.status = 'stopped';
        return res.json({ message: 'Node stopped', node });
    } catch (err) {
        console.error('Error stopping node:', err);
        node.status = 'stopped';
        return res.json({ message: 'Node stopped (process might not have been found)', node });
    }
});

// ------------------------------------------------------------
// API: Wipe node
// ------------------------------------------------------------
app.post('/nodes/:id/wipe', async (req, res) => {
    const node = nodes[req.params.id];
    if (!node) return res.status(404).json({ error: 'Node not found' });

    try {
        if (node.status === 'running') {
            const stopCmd = `pkill -f "${node.overlayPath}"`;
            await execPromise(stopCmd).catch(() => {});
            node.status = 'stopped';
        }

        await fs.unlink(node.overlayPath);
        const createCmd = `qemu-img create -f qcow2 -F qcow2 -b ${BASE_IMG} ${node.overlayPath}`;
        await execPromise(createCmd);

        const guacId = await registerGuacamoleConnection(node.id, node.vncPort);
        if (guacId) node.guacId = guacId;

        return res.json({ message: 'Node wiped successfully', node });
    } catch (err) {
        console.error('Error wiping node:', err);
        return res.status(500).json({ error: `Failed to wipe node: ${err.message}` });
    }
});

// ------------------------------------------------------------
// API: List nodes
// ------------------------------------------------------------
app.get('/nodes', (req, res) => {
    const list = Object.values(nodes).map((n) => ({
        id: n.id,
        status: n.status,
        vncPort: n.vncPort,
        vncUrl: `vnc://localhost:${n.vncPort}`,
        guacamoleUrl: n.guacId ? `http://localhost:8080/guacamole/#/client/${n.guacId}` : null
    }));
    res.json(list);
});

// ------------------------------------------------------------
app.listen(PORT, () => console.log(`Backend running at http://localhost:${PORT}`));
