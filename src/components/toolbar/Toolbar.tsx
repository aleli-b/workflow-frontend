import { useCanvasStore } from '../../stores/canvasStore';
import { Button } from '../ui/button';

export default function Toolbar() {
    const setNodes = useCanvasStore((s) => s.setNodes);
    const setEdges = useCanvasStore((s) => s.setEdges);
    const nodes = useCanvasStore((s) => s.nodes);

    console.log(nodes);

    return (
        <div>
            <Button onClick={() => {
                setNodes([]);
                setEdges([]);
            }}>Reset</Button>
            <Button onClick={() => {
                setNodes([...nodes, { id: `n${nodes.length + 1}`, position: { x: 0, y: nodes.length * 100 }, data: { label: `Node ${nodes.length + 1}` } }]);
            }}>Add Node</Button>
        </div>
    );
}