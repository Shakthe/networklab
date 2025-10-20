function AddNodeButton({ onAdd, loading }) {
    return (
        <button onClick={onAdd} disabled={loading} style={{ marginBottom: '20px', padding: '10px 15px' }}>
            {loading ? "Adding..." : "Add Node"}
        </button>
    );
}

export default AddNodeButton;
