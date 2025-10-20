import React, { useEffect, useState } from "react";
import { fetchNodes, createNode, runNode, stopNode, wipeNode } from './api/nodes';
import AddNodeButton from './components/AddNodeButton';
import NodeList from './components/NodeList';
import "./App.css";

function App() {
  const [nodes, setNodes] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadNodes = async () => {
    try {
      const res = await fetchNodes();
      setNodes(res.data);
    } catch (err) {
      console.error("Failed to fetch nodes", err);
    }
  };

  useEffect(() => {
    loadNodes();
  }, []);

  const handleAddNode = async () => {
    setLoading(true);
    try {
      await createNode();
      await loadNodes();
    } catch (err) {
      console.error("Failed to add node", err);
    }
    setLoading(false);
  };

  const handleNodeAction = async (action, id) => {
    setLoading(true);
    try {
      if (action === 'run') await runNode(id);
      else if (action === 'stop') await stopNode(id);
      else if (action === 'wipe') await wipeNode(id);
      await loadNodes();
    } catch (err) {
      console.error(`Failed to ${action} node`, err);
    }
    setLoading(false);
  };

  return (
    <div className="App" style={{ padding: '20px' }}>
      <h1>Minimal Network Lab</h1>
      <AddNodeButton onAdd={handleAddNode} loading={loading} />
      <NodeList nodes={nodes} onAction={handleNodeAction} />
    </div>
  );
}

export default App;
