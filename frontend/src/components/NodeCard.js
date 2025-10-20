function NodeCard({ node, onAction }) {
  return (
    <div style={{
      border: '1px solid gray',
      padding: '15px',
      margin: '10px',
      width: '250px',
      borderRadius: '5px'
    }}>
      <h3>Node {node.id.slice(0, 8)}</h3>
      <p>Status: {node.status}</p>
      <p>VNC Port: {node.vncPort}</p>
      <div style={{ marginTop: '10px', display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
        <button onClick={() => onAction('run', node.id)}>Run</button>
        <button onClick={() => onAction('stop', node.id)}>Stop</button>
        <button onClick={() => onAction('wipe', node.id)}>Wipe</button>
        {node.guacamoleUrl && (
          <button onClick={() => window.open(node.guacamoleUrl, "_blank")}>
            Open Console
          </button>
        )}
      </div>
    </div>
  );
}

export default NodeCard;
