"use client";
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  AlertTriangle, TrendingUp, Search, X, CheckCircle2, 
  AlertOctagon, Info, Clock, CheckCircle, Flame, Target, GitCompare, ArrowUpRight
} from 'lucide-react';

type TransitionStatus = 'Draft' | 'Impact Mapped' | 'Awaiting Approval' | 'Executing' | 'Monitoring' | 'Completed' | 'Escalated';
type RiskLevel = 'Low' | 'Medium' | 'High';

interface Transition {
  id: string;
  sku: string;
  type: string;
  date: string;
  flexibility: string;
  status: TransitionStatus;
  risk: RiskLevel;
  writeoff: number; // in Lakhs
  lastUpdated: string;
  version: string;
}

const mockTransitions: Transition[] = [
  { id: 'TXN-2041', sku: 'Surf Excel Easy Wash 1kg', type: 'Packaging Refresh', date: '2026-06-15', flexibility: '+/- 7 days', status: 'Escalated', risk: 'High', writeoff: 25, lastUpdated: '2026-05-19', version: 'v1.2' },
  { id: 'TXN-2042', sku: 'Lifebuoy Total 125g', type: 'Grammage Change', date: '2026-07-01', flexibility: 'Fixed', status: 'Awaiting Approval', risk: 'Medium', writeoff: 42, lastUpdated: '2026-05-18', version: 'v2.0' },
  { id: 'TXN-2043', sku: 'Ponds Cold Cream 100g', type: 'New Launch', date: '2026-06-10', flexibility: '+/- 15 days', status: 'Executing', risk: 'Low', writeoff: 5, lastUpdated: '2026-05-17', version: 'v1.0' },
  { id: 'TXN-2044', sku: 'Red Label Tea 500g', type: 'Promo Pack', date: '2026-05-25', flexibility: 'Flexible', status: 'Monitoring', risk: 'Medium', writeoff: 18, lastUpdated: '2026-05-20', version: 'v1.1' },
  { id: 'TXN-2045', sku: 'Clinic Plus Shampoo 650ml', type: 'Packaging Refresh', date: '2026-08-15', flexibility: '+/- 7 days', status: 'Draft', risk: 'Low', writeoff: 0, lastUpdated: '2026-05-15', version: 'v1.0' },
  { id: 'TXN-2046', sku: 'Dove Cream Bar 3x75g', type: 'Grammage Change', date: '2026-06-20', flexibility: 'Fixed', status: 'Impact Mapped', risk: 'Low', writeoff: 12, lastUpdated: '2026-05-19', version: 'v1.0' },
  { id: 'TXN-2047', sku: 'Knorr Tomato Soup 50g', type: 'New Launch', date: '2026-05-12', flexibility: 'Fixed', status: 'Completed', risk: 'Low', writeoff: 0, lastUpdated: '2026-05-12', version: 'v1.0' },
  { id: 'TXN-2048', sku: 'Horlicks Classic Malt 1kg', type: 'Packaging Refresh', date: '2026-04-10', flexibility: 'Fixed', status: 'Completed', risk: 'Low', writeoff: 0, lastUpdated: '2026-04-10', version: 'v1.0' },
  { id: 'TXN-2049', sku: 'Maggi Noodles 70g', type: 'Grammage Change', date: '2026-06-05', flexibility: '+/- 7 days', status: 'Escalated', risk: 'Medium', writeoff: 16, lastUpdated: '2026-05-19', version: 'v1.0' },
];

interface ActionItem {
  id: string;
  title: string;
  desc: string;
  type: string;
  deadline: string;
  link: string;
  hours: number;
}
const mockActions: ActionItem[] = [
  { id: 'A4', title: 'Upload Artwork Approval', desc: 'TXN-2045', type: 'Task overdue', deadline: 'Overdue by 1 day', link: '/execution', hours: -24 },
  { id: 'A1', title: 'Confirm PO Cancellation', desc: 'TXN-2041', type: 'PO window closing', deadline: 'Due in 2 hours', link: '/impact', hours: 2 },
  { id: 'A2', title: 'Review Scenario Violations', desc: 'TXN-2042', type: 'Scenario approval required', deadline: 'Due in 5 hours', link: '/scenarios', hours: 5 },
  { id: 'A3', title: 'Address Production Delay', desc: 'TXN-2044', type: 'New deviation', deadline: 'Due tomorrow', link: '/monitor', hours: 24 },
  { id: 'A5', title: 'Acknowledge Transition', desc: 'TXN-2047', type: 'Transition completed', deadline: 'Due in 2 days', link: '/', hours: 48 },
  { id: 'A6', title: 'Assess Volume Shift', desc: 'TXN-2041', type: 'Replan recommended', deadline: 'Due in 3 days', link: '/monitor', hours: 72 },
];

const CURRENT_DATE = new Date('2026-05-20T00:00:00Z');

const StatusBadge = ({ status }: { status: TransitionStatus }) => {
  const badgeClass = 
    status === 'Draft' ? 'badge-draft' :
    status === 'Impact Mapped' ? 'badge-mapped' :
    status === 'Awaiting Approval' ? 'badge-approval' :
    status === 'Executing' ? 'badge-executing' :
    status === 'Monitoring' ? 'badge-monitoring' :
    status === 'Completed' ? 'badge-completed' :
    status === 'Escalated' ? 'badge-escalated' : '';
  return <span className={`badge ${badgeClass}`}>{status}</span>;
}

const RiskBadge = ({ risk }: { risk: RiskLevel }) => {
  if (risk === 'Low') return <span className="risk-low"><CheckCircle2 size={14}/> Low</span>;
  if (risk === 'Medium') return <span className="risk-medium"><AlertTriangle size={14}/> Medium</span>;
  if (risk === 'High') return <span className="risk-high"><AlertOctagon size={14}/> High</span>;
  return null;
}

export default function DashboardPage() {
  const [statusFilter, setStatusFilter] = useState<string>('Active');
  const [searchQuery, setSearchQuery] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [writeoffThreshold, setWriteoffThreshold] = useState<number>(15);
  const [activeFilterTile, setActiveFilterTile] = useState<'risk' | 'writeoff' | null>(null);
  
  const [sortColumn, setSortColumn] = useState<string>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [showAllActions, setShowAllActions] = useState(false);

  // Computed KPIs
  const activeTransitions = mockTransitions.filter(t => t.status !== 'Completed');
  const atRiskCount = mockTransitions.filter(t => t.risk === 'High' || t.risk === 'Medium').length;
  
  const avgDays = useMemo(() => {
    let totalDays = 0;
    activeTransitions.forEach(t => {
      const days = (new Date(t.date).getTime() - CURRENT_DATE.getTime()) / (1000 * 3600 * 24);
      totalDays += days;
    });
    return activeTransitions.length ? Math.round(totalDays / activeTransitions.length) : 0;
  }, [activeTransitions]);

  const totalWriteoffAboveThreshold = useMemo(() => {
    return mockTransitions
      .filter(t => t.writeoff >= writeoffThreshold)
      .reduce((sum, t) => sum + t.writeoff, 0);
  }, [writeoffThreshold]);

  // Filtering Logic
  const filteredTransitions = useMemo(() => {
    return mockTransitions.filter(t => {
      // 1. Search Query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!t.sku.toLowerCase().includes(q) && 
            !t.id.toLowerCase().includes(q) && 
            !t.version.toLowerCase().includes(q)) return false;
      }
      
      // 2. Tile Filters
      if (activeFilterTile === 'risk' && t.risk !== 'High' && t.risk !== 'Medium') return false;
      if (activeFilterTile === 'writeoff' && t.writeoff < writeoffThreshold) return false;

      // 3. Status Chip Filters
      if (statusFilter === 'Active' && t.status === 'Completed') return false;
      if (statusFilter === 'Pending Approval' && t.status !== 'Awaiting Approval') return false;
      if (statusFilter === 'Monitoring' && t.status !== 'Monitoring') return false;
      if (statusFilter === 'Completed' && t.status !== 'Completed') return false;

      // 4. Archive Logic
      const isCompleted = t.status === 'Completed';
      const daysSinceTransition = (CURRENT_DATE.getTime() - new Date(t.date).getTime()) / (1000 * 3600 * 24);
      const isArchived = isCompleted && daysSinceTransition > 30;
      
      if (isArchived && !showArchived) return false;

      return true;
    });
  }, [searchQuery, activeFilterTile, writeoffThreshold, statusFilter, showArchived]);

  // Sorting Logic
  const sortedTransitions = useMemo(() => {
    return [...filteredTransitions].sort((a, b) => {
      // Escalated always pinned to top
      if (a.status === 'Escalated' && b.status !== 'Escalated') return -1;
      if (b.status === 'Escalated' && a.status !== 'Escalated') return 1;

      // Regular sort
      let valA: any = a[sortColumn as keyof Transition];
      let valB: any = b[sortColumn as keyof Transition];

      if (sortColumn === 'date') {
        valA = new Date(a.date).getTime();
        valB = new Date(b.date).getTime();
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredTransitions, sortColumn, sortDirection]);

  const toggleSort = (col: string) => {
    if (sortColumn === col) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  }

  const handleClearFilters = () => {
    setStatusFilter('All');
    setSearchQuery('');
    setActiveFilterTile(null);
  }

  return (
    <div className="flex flex-col animate-fade-in" style={{ paddingBottom: '2rem' }}>
      <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Overview of all active transitions and urgent actions.</p>
        </div>
        <button className="btn btn-primary">
          + New Transition
        </button>
      </div>

      {/* KPI Bar */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
        <div className="card glass-panel stat-tile" style={{ borderLeft: '4px solid var(--brand-primary)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>Active Transitions</h3>
          <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)' }}>{activeTransitions.length}</div>
          <p style={{ color: 'var(--brand-primary)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Currently in progress</p>
        </div>
        
        <div 
          className={`card glass-panel stat-tile ${activeFilterTile === 'risk' ? 'active-filter' : ''}`} 
          style={{ borderLeft: '4px solid var(--status-warning)' }}
          onClick={() => setActiveFilterTile(prev => prev === 'risk' ? null : 'risk')}
        >
          <div className="flex justify-between items-start">
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>At-Risk Transitions</h3>
            <AlertTriangle size={18} color="var(--status-warning)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)' }}>{atRiskCount}</div>
          <p style={{ color: 'var(--status-warning)', fontSize: '0.875rem', marginTop: '0.5rem' }}>High or Medium Risk</p>
        </div>

        <div className="card glass-panel stat-tile" style={{ borderLeft: '4px solid var(--status-info)' }}>
          <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>Avg Days to Transition</h3>
          <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)' }}>{avgDays} <span style={{fontSize:'1rem', fontWeight:400}}>days</span></div>
          <p style={{ color: 'var(--status-info)', fontSize: '0.875rem', marginTop: '0.5rem' }}>Across active plans</p>
        </div>

        <div 
          className={`card glass-panel stat-tile ${activeFilterTile === 'writeoff' ? 'active-filter' : ''}`} 
          style={{ borderLeft: '4px solid var(--status-danger)' }}
          onClick={(e) => {
            // Prevent toggling if clicked on the input
            if ((e.target as HTMLElement).tagName !== 'INPUT') {
              setActiveFilterTile(prev => prev === 'writeoff' ? null : 'writeoff');
            }
          }}
        >
          <div className="flex justify-between items-start">
            <h3 style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem' }}>Write-off Exposure</h3>
            <AlertOctagon size={18} color="var(--status-danger)" />
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)' }}>INR {totalWriteoffAboveThreshold}L</div>
          <div className="flex items-center gap-2" style={{ marginTop: '0.5rem' }}>
            <span style={{ color: 'var(--status-danger)', fontSize: '0.875rem' }}>Above threshold:</span>
            <input 
              type="number" 
              value={writeoffThreshold}
              onChange={(e) => setWriteoffThreshold(Number(e.target.value))}
              style={{ width: '50px', background: 'var(--bg-base)', border: '1px solid var(--border-color)', color: 'white', borderRadius: '4px', padding: '0.125rem 0.25rem', fontSize: '0.875rem' }}
            />
            <span style={{ color: 'var(--status-danger)', fontSize: '0.875rem' }}>L</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Main Content Area */}
        <div className="flex flex-col gap-4">
          
          {/* Filter Bar */}
          <div className="card glass-panel flex justify-between items-center" style={{ padding: '1rem 1.5rem' }}>
            <div className="flex items-center gap-2">
              {['All', 'Active', 'Pending Approval', 'Monitoring', 'Completed'].map(chip => (
                <div 
                  key={chip}
                  className={`filter-chip ${statusFilter === chip ? 'active' : ''}`}
                  onClick={() => setStatusFilter(chip)}
                >
                  {chip}
                </div>
              ))}
            </div>
            
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input 
                type="text" 
                placeholder="Search SKU, ID, version..." 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ 
                  background: 'var(--bg-surface-elevated)', 
                  border: '1px solid var(--border-color)', 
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
          </div>

          {/* Table Area */}
          <div className="card glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="data-table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('id')}>Transition ID</th>
                    <th onClick={() => toggleSort('sku')}>SKU / Base Pack</th>
                    <th onClick={() => toggleSort('type')}>Type</th>
                    <th onClick={() => toggleSort('date')}>Transition Date</th>
                    <th onClick={() => toggleSort('flexibility')}>Date Flexibility</th>
                    <th onClick={() => toggleSort('status')}>Status</th>
                    <th onClick={() => toggleSort('risk')}>Risk Level</th>
                    <th onClick={() => toggleSort('lastUpdated')}>Last Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTransitions.length > 0 ? sortedTransitions.map(t => (
                    <tr key={t.id} className={t.status === 'Escalated' ? 'row-escalated' : ''}>
                      <td style={{ fontWeight: 500 }}>{t.id}</td>
                      <td>
                        <div>{t.sku}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.version}</div>
                      </td>
                      <td>{t.type}</td>
                      <td>{t.date}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{t.flexibility}</td>
                      <td><StatusBadge status={t.status} /></td>
                      <td><RiskBadge risk={t.risk} /></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{t.lastUpdated}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                        <div className="flex flex-col items-center justify-center gap-2">
                          <Info size={32} color="var(--text-muted)" />
                          <p style={{ color: 'var(--text-secondary)' }}>No transitions match this filter</p>
                          <button onClick={handleClearFilters} style={{ background: 'none', border: 'none', color: 'var(--brand-primary)', cursor: 'pointer', fontWeight: 500, marginTop: '0.5rem' }}>
                            Clear filters
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                onClick={() => setShowArchived(!showArchived)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
              >
                {showArchived ? 'Hide Archived Transitions' : 'Archive (Completed > 30 days)'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel - Action Shortcuts */}
        <div className="flex flex-col gap-4">
          <div className="card glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Urgent Actions</h2>
              <span className="badge badge-escalated">{mockActions.length} Pending</span>
            </div>

            <div className="flex flex-col gap-3" style={{ flex: 1 }}>
              {mockActions.slice(0, 5).map(action => (
                <Link key={action.id} href={action.link} className="action-item">
                  <div style={{ marginTop: '0.25rem' }}>
                    {action.hours < 0 ? <AlertOctagon size={18} color="var(--status-danger)" /> : 
                     action.hours <= 24 ? <AlertTriangle size={18} color="var(--status-warning)" /> :
                     <Target size={18} color="var(--brand-primary)" />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.125rem' }}>{action.title}</p>
                    <div className="flex items-center gap-2" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      <span>{action.desc}</span>
                      <span>•</span>
                      <span>{action.type}</span>
                    </div>
                    <p style={{ fontSize: '0.75rem', color: action.hours < 0 ? 'var(--status-danger)' : action.hours <= 24 ? 'var(--status-warning)' : 'var(--text-muted)', marginTop: '0.25rem', fontWeight: 500 }}>
                      {action.deadline}
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            <button 
              onClick={() => setShowAllActions(true)}
              className="btn btn-secondary" 
              style={{ width: '100%', marginTop: '1.5rem' }}
            >
              See all actions
            </button>
          </div>
        </div>
      </div>

      {/* Full-screen Actions Modal */}
      {showAllActions && (
        <div className="modal-overlay" onClick={() => setShowAllActions(false)}>
          <div className="modal-content animate-fade-in" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Action Queue</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>All pending agent-generated tasks</p>
              </div>
              <button onClick={() => setShowAllActions(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>
            <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                {mockActions.map(action => (
                  <Link key={action.id} href={action.link} className="action-item" onClick={() => setShowAllActions(false)}>
                    <div style={{ marginTop: '0.25rem' }}>
                      {action.hours < 0 ? <AlertOctagon size={20} color="var(--status-danger)" /> : 
                       action.hours <= 24 ? <AlertTriangle size={20} color="var(--status-warning)" /> :
                       <Target size={20} color="var(--brand-primary)" />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="flex items-start justify-between">
                        <div>
                          <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>{action.title}</p>
                          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{action.type}</p>
                        </div>
                        <span className={`badge ${action.hours < 0 ? 'badge-escalated' : action.hours <= 24 ? 'badge-approval' : 'badge-executing'}`}>
                          {action.deadline}
                        </span>
                      </div>
                      <div className="flex items-center gap-4" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                        <span className="flex items-center gap-1"><GitCompare size={14} /> {action.desc}</span>
                        <span className="flex items-center gap-1"><ArrowUpRight size={14} /> Go to detail</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
