import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
} from "@xyflow/react";
import { create } from "zustand";

interface CanvasStore {
  nodes: Node[];
  edges: Edge[];
  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  deleteNode: (id: string) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
}

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  nodes: [
    { id: "n1", position: { x: 0, y: 0 }, data: { label: "Node 1" }},
    { id: "n2", position: { x: 0, y: 100 }, data: { label: "Node 2" }},
  ],
  edges: [{ id: "n1-n2", source: "n1", target: "n2", animated: true }],
  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),
  deleteNode: (id) => set({
    nodes: get().nodes.filter((node) => node.id !== id),
    edges: get().edges.filter((edge) => edge.source !== id && edge.target !== id),
  }),
  onNodesChange: (changes) =>
    set({ nodes: applyNodeChanges(changes, get().nodes) }),
  onEdgesChange: (changes) =>
    set({ edges: applyEdgeChanges(changes, get().edges) }),
  onConnect: (connection) => set({ edges: addEdge(connection, get().edges) }),
}));
