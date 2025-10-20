import NodeCard from './NodeCard';

function NodeList({ nodes, onAction }) {
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            {nodes.map((node) => (
                <NodeCard key={node.id} node={node} onAction={onAction} />
            ))}
        </div>
    );
}

export default NodeList;
