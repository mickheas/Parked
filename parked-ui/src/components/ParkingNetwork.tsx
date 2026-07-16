import { motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';

type Props = { className?: string; compact?: boolean };

const nodes = [
  [75, 82], [125, 62], [178, 94], [225, 55], [278, 88], [330, 67], [386, 98],
  [64, 143], [117, 128], [165, 158], [221, 137], [269, 159], [320, 129], [375, 151], [419, 134],
  [86, 205], [143, 191], [196, 220], [247, 197], [299, 223], [350, 198], [406, 216],
].map(([x, y], index) => ({ x, y, id: `P-${String(index + 1).padStart(2, '0')}`, open: [1, 4, 8, 12, 16, 19].includes(index) }));

export function ParkingNetwork({ className = '', compact = false }: Props) {
  const reducedMotion = useReducedMotion();
  const [selected, setSelected] = useState('P-05');
  const selectedNode = nodes.find(node => node.id === selected) ?? nodes[4];
  return (
    <svg className={`parking-network ${className}`} viewBox="0 0 480 280" fill="none" role="img" aria-label="Interactive parking availability field">
      <g opacity=".18" stroke="currentColor" strokeWidth=".7">
        <path d="M38 83H442M38 141H442M38 199H442" />
        <path d="M73 37V245M129 37V245M185 37V245M241 37V245M297 37V245M353 37V245M409 37V245" />
      </g>
      <text x="38" y="22" className="network-label">PARKED · LIVE AVAILABILITY</text>
      <text x="363" y="22" className="network-label">{nodes.filter(node => node.open).length} OPEN</text>
      {nodes.map(node => {
        const isSelected = node.id === selected;
        return <g key={node.id} className={`parking-node ${node.open ? 'is-open' : ''}`} onClick={() => node.open && setSelected(node.id)} onKeyDown={event => { if (node.open && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setSelected(node.id); } }} tabIndex={node.open ? 0 : -1} role={node.open ? 'button' : undefined} aria-label={node.open ? `Select parking space ${node.id}` : `Parking space ${node.id} occupied`}>
          {isSelected && <motion.circle cx={node.x} cy={node.y} r="12" className="node-halo" initial={{ opacity: .2 }} animate={reducedMotion ? {} : { opacity: [.1, .45, .1], r: [9, 15, 9] }} transition={{ duration: 2.3, repeat: Infinity }} />}
          <circle cx={node.x} cy={node.y} r={node.open ? 4 : 2.5} />
          {isSelected && <text x={node.x} y={node.y + 23} textAnchor="middle" className="node-label">{node.id}</text>}
        </g>;
      })}
      {!compact && <g className="network-scan"><path d={`M${selectedNode.x - 14} ${selectedNode.y - 14}h8M${selectedNode.x - 14} ${selectedNode.y - 14}v8M${selectedNode.x + 14} ${selectedNode.y - 14}h-8M${selectedNode.x + 14} ${selectedNode.y - 14}v8M${selectedNode.x - 14} ${selectedNode.y + 14}h8M${selectedNode.x - 14} ${selectedNode.y + 14}v-8M${selectedNode.x + 14} ${selectedNode.y + 14}h-8M${selectedNode.x + 14} ${selectedNode.y + 14}v-8`} /></g>}
    </svg>
  );
}
