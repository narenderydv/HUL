"use client";
import { useState } from 'react';
import { Bell, ChevronDown, UserCircle, Search } from 'lucide-react';

export default function TopBar() {
  const [activeTransition, setActiveTransition] = useState('TXN-2041 (SKU X)');

  return (
    <header className="top-bar">
      <div className="flex items-center gap-4">
        <div className="dropdown-container">
          <div className="flex items-center gap-2" style={{ cursor: 'pointer', padding: '0.5rem 1rem', background: 'var(--brand-light)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(59,130,246,0.15)' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Viewing:</span>
            <span style={{ fontWeight: 600, color: 'var(--brand-secondary)' }}>{activeTransition}</span>
            <ChevronDown size={16} color="var(--brand-primary)" />
          </div>
          <div className="dropdown-menu">
            <div className="dropdown-item" onClick={() => setActiveTransition('TXN-2041 (SKU X)')}>TXN-2041 (SKU X)</div>
            <div className="dropdown-item" onClick={() => setActiveTransition('TXN-2042 (SKU Y)')}>TXN-2042 (SKU Y)</div>
            <div className="dropdown-item" onClick={() => setActiveTransition('TXN-2043 (SKU Z)')}>TXN-2043 (SKU Z)</div>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input 
            type="text" 
            placeholder="Search transitions..." 
            style={{ 
              background: 'var(--bg-surface-elevated)', 
              border: '1.5px solid var(--border-color)', 
              borderRadius: 'var(--radius-xl)', 
              padding: '0.5rem 1rem 0.5rem 2.25rem',
              color: 'var(--text-primary)',
              width: '250px',
              fontFamily: 'inherit',
              outline: 'none',
              fontSize: '0.875rem'
            }} 
          />
        </div>
        <div style={{ position: 'relative', cursor: 'pointer', padding: '0.5rem', borderRadius: 'var(--radius-md)', background: 'var(--bg-surface-elevated)' }}>
          <Bell size={20} color="var(--text-secondary)" />
          <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, background: 'var(--status-danger)', borderRadius: '50%', border: '2px solid var(--bg-surface)' }}></span>
        </div>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--brand-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', border: '2px solid var(--brand-primary)' }}>
          <UserCircle size={22} color="var(--brand-primary)" />
        </div>
      </div>
    </header>
  );
}
