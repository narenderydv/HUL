"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileInput, Map, GitCompare, ListTodo, Activity } from 'lucide-react';

export default function Sidebar() {
  const pathname = usePathname();

  const navLinks = [
    { href: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { href: '/intake', icon: FileInput, label: 'Intake' },
    { href: '/impact', icon: Map, label: 'Impact Map' },
    { href: '/scenarios', icon: GitCompare, label: 'Scenarios' },
    { href: '/execution', icon: ListTodo, label: 'Execution' },
    { href: '/monitor', icon: Activity, label: 'Monitor' },
  ];

  return (
    <aside className="sidebar">
      <div style={{ padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.15)', marginBottom: '0.5rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', background: '#ffffff', padding: '0.5rem', borderRadius: '8px' }}>
          <img src="/hul-logo-vector.svg" alt="Hindustan Unilever Limited" style={{ width: '100%', maxWidth: '160px', objectFit: 'contain' }} />
        </div>
      </div>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.125rem', padding: '0 0.5rem' }}>
        {navLinks.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link 
              key={link.href} 
              href={link.href} 
              className={`nav-item ${isActive ? 'active' : ''}`}
              style={isActive ? { borderRadius: '9999px', background: '#ffffff', color: 'var(--brand-primary)' } : { borderRadius: '9999px' }}
            >
              <Icon size={20} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
      <div style={{ marginTop: 'auto', padding: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'white', fontSize: '0.875rem' }}>
            SP
          </div>
          <div>
            <p style={{ color: 'white', fontSize: '0.875rem', fontWeight: 600 }}>Supply Planner</p>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem' }}>HUL India</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
