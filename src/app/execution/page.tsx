"use client";
import { useState, useMemo } from 'react';
import { 
  ChevronDown, ChevronRight, X, AlertTriangle, CheckCircle2,
  Clock, AlertOctagon, Copy, FileText, Share2, Send, Truck, ArrowRight
} from 'lucide-react';

// --- MOCK DATA ---

type TaskStatus = 'Draft' | 'Confirmed' | 'Dispatched' | 'Completed' | 'Overdue' | 'Blocked';
type OwnerGroup = 'Buyer' | 'Factory Planner' | 'Network Planner' | 'Planning Team';

interface Task {
  id: string;
  title: string;
  ownerGroup: OwnerGroup;
  ownerName: string;
  dueDate: string;
  slaWindow: string;
  status: TaskStatus;
  priority: 'High' | 'Medium' | 'Low';
  blockedBy?: string;
  unacknowledgedHrs?: number;
  description: string;
  instructions: string;
  sapParams?: string;
  draftComm?: string;
  isIut?: boolean;
  isPoCancel?: boolean;
}

const INITIAL_TASKS: Task[] = [
  {
    id: 'T-101', title: 'Cancel Open RM POs', ownerGroup: 'Buyer', ownerName: 'A. Sharma',
    dueDate: '2026-05-25', slaWindow: '3 Days', status: 'Draft', priority: 'High',
    description: 'Cancel all open purchase orders for RM-2201 to avoid unnecessary inventory build-up prior to cutover.',
    instructions: '1. Log into SAP ME23N.\n2. Locate open lines for RM-2201.\n3. Mark for deletion.\n4. Email suppliers.',
    isPoCancel: true,
  },
  {
    id: 'T-102', title: 'Silvassa Trial Run', ownerGroup: 'Factory Planner', ownerName: 'R. Patel',
    dueDate: '2026-05-18', slaWindow: 'Expired', status: 'Overdue', priority: 'High',
    description: 'Conduct final production trial at Silvassa for the new BOM.',
    instructions: 'Follow standard trial run protocol PRT-09.',
  },
  {
    id: 'T-103', title: 'IUT Transfer (RM-2201)', ownerGroup: 'Network Planner', ownerName: 'K. Singh',
    dueDate: '2026-05-22', slaWindow: '5 Days', status: 'Dispatched', priority: 'High',
    unacknowledgedHrs: 28,
    description: 'Initiate Inter-Unit Transfer to resolve RM shortfall at receiving plant.',
    instructions: 'Coordinate with Silvassa logistics desk to book trucks.',
    isIut: true,
  },
  {
    id: 'T-104', title: 'Update SAP BOM', ownerGroup: 'Planning Team', ownerName: 'J. Doe',
    dueDate: '2026-05-24', slaWindow: '2 Days', status: 'Confirmed', priority: 'Medium',
    description: 'Swap Old Planning Code with New Planning Code in standard BOM.',
    instructions: 'CS02 - Change Material BOM.',
    sapParams: 'Material: 89010310\nPlant: 1042\nBOM Usage: 1\nValid From: 01.06.2026',
  },
  {
    id: 'T-105', title: 'Artwork Clearance', ownerGroup: 'Planning Team', ownerName: 'S. Gupta',
    dueDate: '2026-05-26', slaWindow: '4 Days', status: 'Blocked', priority: 'High', blockedBy: 'T-104',
    description: 'Ensure regulatory team has cleared new artwork for printing.',
    instructions: 'Check PLM system for status code 400.',
  }
];

export default function ExecutionPage() {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'Buyer': true, 'Factory Planner': true, 'Network Planner': true, 'Planning Team': true
  });
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  
  // Panel Edit State
  const [editOwner, setEditOwner] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editComm, setEditComm] = useState('');

  // Stats
  const totalTasks = tasks.length;
  const awaitingCount = tasks.filter(t => t.status === 'Draft').length;
  const dispatchedCount = tasks.filter(t => t.status === 'Dispatched').length;
  const completedCount = tasks.filter(t => t.status === 'Completed').length;

  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({ ...prev, [group]: !prev[group] }));
  };

  const openPanel = (task: Task) => {
    setActiveTask(task);
    setEditOwner(task.ownerName);
    setEditDate(task.dueDate);
    setEditComm(task.draftComm || (task.isPoCancel ? 'Dear Supplier,\nPlease cancel all outstanding open orders for Material RM-2201 immediately as per our transition plan. Acknowledge receipt of this cancellation.\n\nRegards,\nHUL Procurement' : ''));
  };

  const closePanel = () => setActiveTask(null);

  const confirmTask = () => {
    if (activeTask) {
      setTasks(tasks.map(t => t.id === activeTask.id ? { ...t, status: 'Confirmed', ownerName: editOwner, dueDate: editDate, draftComm: editComm } : t));
      closePanel();
    }
  };

  const dispatchTask = () => {
    if (activeTask) {
      setTasks(tasks.map(t => t.id === activeTask.id ? { ...t, status: 'Dispatched' } : t));
      closePanel();
    }
  };

  const confirmAllGroup = (e: React.MouseEvent, group: string) => {
    e.stopPropagation();
    if(confirm(`Confirm all Draft tasks for ${group}?`)) {
      setTasks(tasks.map(t => (t.ownerGroup === group && t.status === 'Draft') ? { ...t, status: 'Confirmed' } : t));
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  const groupedTasks = useMemo(() => {
    const groups: Record<string, Task[]> = {
      'Buyer': [], 'Factory Planner': [], 'Network Planner': [], 'Planning Team': []
    };
    tasks.forEach(t => groups[t.ownerGroup].push(t));
    return groups;
  }, [tasks]);

  const getStatusBadgeClass = (status: TaskStatus) => {
    switch(status) {
      case 'Draft': return 'badge-draft';
      case 'Confirmed': return 'badge-confirmed';
      case 'Dispatched': return 'badge-dispatched';
      case 'Completed': return 'badge-executing';
      case 'Overdue': return 'badge-failed';
      case 'Blocked': return 'badge-pending';
      default: return 'badge-draft';
    }
  };

  return (
    <div className="flex flex-col animate-fade-in" style={{ paddingBottom: '4rem', overflowX: 'hidden' }}>
      
      <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Execution Plan</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track task dispatch, SLAs, and completions.</p>
        </div>
      </div>

      {/* Execution Summary Bar */}
      <div className="card glass-panel flex justify-between items-center mb-6" style={{ padding: '1rem 2rem' }}>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total Tasks</p>
          <p style={{ fontSize: '2rem', fontWeight: 600 }}>{totalTasks}</p>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--status-warning)', textTransform: 'uppercase' }}>Awaiting Confirmation</p>
          <p style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--status-warning)' }}>{awaitingCount}</p>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--brand-primary)', textTransform: 'uppercase' }}>Dispatched</p>
          <p style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--brand-primary)' }}>{dispatchedCount}</p>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--status-success)', textTransform: 'uppercase' }}>Completed</p>
          <p style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--status-success)' }}>{completedCount}</p>
        </div>
      </div>

      {/* Task List */}
      <div className="flex flex-col gap-4">
        {Object.keys(groupedTasks).map(group => {
          const groupTasks = groupedTasks[group];
          if (groupTasks.length === 0) return null;
          
          const isExpanded = expandedGroups[group];
          const draftCount = groupTasks.filter(t => t.status === 'Draft').length;

          return (
            <div key={group}>
              <div className="accordion-header" onClick={() => toggleGroup(group)}>
                <div className="flex items-center gap-3">
                  {isExpanded ? <ChevronDown size={20} color="var(--text-muted)" /> : <ChevronRight size={20} color="var(--text-muted)" />}
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 600 }}>{group} Tasks</h3>
                  <span className="badge" style={{ background: 'var(--bg-surface-elevated)' }}>{groupTasks.length}</span>
                </div>
                <div className="flex items-center gap-4">
                  {draftCount > 0 && (
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem', borderColor: 'var(--status-warning)', color: 'var(--status-warning)' }}
                      onClick={(e) => confirmAllGroup(e, group)}
                    >
                      Confirm All Drafts ({draftCount})
                    </button>
                  )}
                </div>
              </div>

              {isExpanded && (
                <div style={{ paddingLeft: '1rem' }}>
                  <div className="task-row" style={{ background: 'transparent', borderBottom: '1px solid var(--border-color)', padding: '0.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                    <div>Task Title</div>
                    <div>Owner</div>
                    <div>Due Date</div>
                    <div>SLA</div>
                    <div>Priority</div>
                    <div>Status</div>
                  </div>
                  {groupTasks.map(task => (
                    <div 
                      key={task.id} 
                      className={`task-row ${task.status === 'Overdue' ? 'overdue' : ''} ${activeTask?.id === task.id ? 'active' : ''}`}
                      onClick={() => openPanel(task)}
                    >
                      <div>
                        <div style={{ fontWeight: 500 }}>{task.title}</div>
                        {task.status === 'Blocked' && <div style={{ fontSize: '0.7rem', color: 'var(--status-warning)', marginTop: '4px' }}>Waiting on: {task.blockedBy}</div>}
                        {task.unacknowledgedHrs && task.unacknowledgedHrs > 24 && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--status-danger)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <AlertTriangle size={12}/> Unacknowledged ({task.unacknowledgedHrs}h)
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: '0.875rem' }}>{task.ownerName}</div>
                      <div style={{ fontSize: '0.875rem' }}>{task.dueDate}</div>
                      <div style={{ fontSize: '0.875rem', color: task.slaWindow === 'Expired' ? 'var(--status-danger)' : 'var(--text-secondary)' }}>
                        <Clock size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }}/>
                        {task.slaWindow}
                      </div>
                      <div>
                        <span style={{ fontSize: '0.75rem', color: task.priority === 'High' ? 'var(--status-danger)' : 'var(--text-muted)' }}>{task.priority}</span>
                      </div>
                      <div>
                        <span className={`badge ${getStatusBadgeClass(task.status)}`}>{task.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Slide-In Overlay Background */}
      {activeTask && <div className="slide-in-overlay" onClick={closePanel}></div>}

      {/* Slide-In Task Detail Panel */}
      <div className={`slide-in-panel ${activeTask ? 'open' : ''}`}>
        {activeTask && (
          <>
            <div className="flex items-center justify-between" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)' }}>
              <h2 style={{ fontSize: '1.25rem' }}>{activeTask.id}: {activeTask.title}</h2>
              <button onClick={closePanel} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Unacknowledged Alert */}
              {activeTask.unacknowledgedHrs && activeTask.unacknowledgedHrs > 24 && (
                <div className="alert-banner danger">
                  <AlertOctagon size={18} />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 600 }}>Unacknowledged Task</p>
                    <p style={{ fontSize: '0.875rem' }}>Task dispatched {activeTask.unacknowledgedHrs} hours ago without response. Consider reassigning to prevent delays.</p>
                  </div>
                </div>
              )}

              {/* Status Header */}
              <div className="flex justify-between items-center">
                <span className={`badge ${getStatusBadgeClass(activeTask.status)}`} style={{ fontSize: '0.875rem', padding: '0.25rem 0.75rem' }}>{activeTask.status}</span>
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Type: {activeTask.ownerGroup} Task</span>
              </div>

              {/* Description */}
              <div>
                <h4 style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Description</h4>
                <p style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>{activeTask.description}</p>
              </div>

              {/* Editable Fields */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Assigned Owner</label>
                  <input type="text" className="form-input" value={editOwner} onChange={e => setEditOwner(e.target.value)} disabled={['Dispatched', 'Completed'].includes(activeTask.status)} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Due Date</label>
                  <input type="date" className="form-input" value={editDate} onChange={e => setEditDate(e.target.value)} disabled={['Dispatched', 'Completed'].includes(activeTask.status)} />
                </div>
              </div>

              {/* Instructions (Locked) */}
              <div>
                <h4 style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Instructions (Locked)</h4>
                <div style={{ background: 'var(--bg-surface-elevated)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '0.875rem', whiteSpace: 'pre-wrap' }}>
                  {activeTask.instructions}
                </div>
              </div>

              {/* SAP Change Request (v1) */}
              {activeTask.sapParams && (
                <div>
                  <h4 style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.5rem' }}>SAP Change Request</h4>
                  <div className="clipboard-box">
                    <pre style={{ margin: 0 }}>{activeTask.sapParams}</pre>
                    <button onClick={() => copyToClipboard(activeTask.sapParams!)}><Copy size={14}/> Copy</button>
                  </div>
                </div>
              )}

              {/* V2 IUT Task Card */}
              {activeTask.isIut && (
                <div className="card" style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                  <div className="flex items-center gap-2 mb-3" style={{ color: 'var(--brand-primary)' }}>
                    <Truck size={18} /> <h4 style={{ fontWeight: 600 }}>IUT Logistics Details</h4>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem', fontSize: '0.875rem' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Source Plant</span>
                      <strong>Silvassa (1042)</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Receiving Plant</span>
                      <strong>Haridwar (1055)</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Material</span>
                      <strong>RM-2201</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.75rem' }}>Quantity</span>
                      <strong>800 units</strong>
                    </div>
                  </div>
                  <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>Launch Booking Portal <ArrowRight size={14}/></button>
                </div>
              )}

              {/* V2 Auto-drafted PO Cancellation */}
              {activeTask.isPoCancel && (
                <div className="form-group">
                  <label className="form-label">Draft Communication (Editable)</label>
                  <p style={{ fontSize: '0.75rem', color: 'var(--status-info)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <FileText size={12}/> Auto-drafted based on S-03 resolution strategy.
                  </p>
                  <textarea 
                    className="form-textarea" 
                    style={{ minHeight: '120px' }} 
                    value={editComm}
                    onChange={e => setEditComm(e.target.value)}
                    disabled={['Dispatched', 'Completed'].includes(activeTask.status)}
                  />
                  <div className="flex justify-end mt-2">
                    <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => copyToClipboard(editComm)}><Copy size={14}/> Copy Text</button>
                  </div>
                </div>
              )}

            </div>

            {/* Panel Actions */}
            <div className="flex justify-end gap-3" style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'var(--bg-surface)' }}>
              {activeTask.status === 'Draft' && (
                <button className="btn btn-primary" onClick={confirmTask}><CheckCircle2 size={16}/> Confirm Task</button>
              )}
              {activeTask.status === 'Confirmed' && (
                <button className="btn btn-primary" onClick={dispatchTask}><Send size={16}/> Dispatch Task</button>
              )}
              {activeTask.status === 'Overdue' && (
                <button className="btn btn-secondary" style={{ borderColor: 'var(--status-danger)', color: 'var(--status-danger)' }} onClick={dispatchTask}>
                  Escalate
                </button>
              )}
              {activeTask.unacknowledgedHrs && activeTask.unacknowledgedHrs > 24 && (
                <button className="btn btn-secondary" style={{ borderColor: 'var(--status-warning)', color: 'var(--status-warning)' }} onClick={() => alert('Reassignment modal opened')}>
                  <Share2 size={16}/> Reassign
                </button>
              )}
            </div>
          </>
        )}
      </div>

    </div>
  );
}
