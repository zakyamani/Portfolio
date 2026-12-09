# Muhammad Zaky Amani — Interactive Knowledge Graph Portfolio

An interactive personal portfolio built as a **Force-Directed Knowledge Graph** (inspired by Obsidian Graph View and algorithmic graph structures), visualizing academic records, Competitive Programming & Mathematics achievements, teaching/committee roles, and technical skills along with their cross-category connections.

## Key Features

- **Force-Directed Knowledge Graph (60 FPS HTML5 Canvas)**: Dynamic nodes sized proportionally to their connection degree, soft radial glow, and instant *neighbor highlighting* on hover.
- **Shortest Path Finder (BFS)**: Pick any two nodes (e.g., `OSN Math 2023` → `ICPC Asia Jakarta 2026`) to compute and visualize the shortest path with numbered hops and animated directional particles.
- **Command Palette (`Ctrl+K` / `⌘K`)**: Fast fuzzy search across all nodes and quick actions with full keyboard navigation.
- **Node Detail Drawer**: Glassmorphism side panel (bottom sheet on mobile) displaying roles/awards, dates, locations, bullet-point descriptions, a quick-contact card (one-click email copy), and connected nodes.
- **Graph Mode & Classic CV Mode**: Switch seamlessly between the interactive graph exploration and a clean, recruiter-friendly, print-ready linear resume (`window.print()`).
- **Dark & Light Mode**: Algorithmic dark-slate theme and clean paper-light theme persisted automatically.

## Tech Stack

- **Frontend**: Vite + React + TypeScript
- **Graph Visualization**: `react-force-graph-2d` + `d3-force`
- **Styling & Motion**: Tailwind CSS + Framer Motion
- **Icons**: `lucide-react`

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Build for production
npm run build
npm run preview
```

## Updating CV / Graph Data

All portfolio data lives in `src/data/` as a single source of truth:

1. **`src/data/profileMeta.ts`** — Profile summary, email, LinkedIn, location, and cluster color palette.
2. **`src/data/graphNodes.ts`** — All graph nodes (`root`, `cluster`, and `leaf`). Add new `GraphNode` entries here to update both the Interactive Graph and the Classic CV view automatically.
3. **`src/data/graphLinks.ts`** — Automatic hierarchy links plus manual cross-category links (`crossLinks`).
4. **`public/cv/Muhammad_Zaky_Amani_CV.pdf`** — Replace this PDF with your latest resume for the **Download CV** button.
