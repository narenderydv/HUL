"use client";
import { useState } from 'react';
import { 
  AlertTriangle, CheckCircle2, AlertOctagon, TrendingDown, Target, ShieldAlert,
  MoreVertical, RefreshCcw, X, Info, LineChart as LineChartIcon
} from 'lucide-react';
import {
  ComposedChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, ReferenceArea, ReferenceLine, Cell
} from 'recharts';

// --- MOCK DATA ---

const FG_DATA = [
  { week: 'W-4', planned: 50000, actual: 52000, histAvg: 48000 },
  { week: 'W-3', planned: 40000, actual: 44000, histAvg: 38000 },
  { week: 'W-2', planned: 25000, actual: 32000, histAvg: 22000 },
  { week: 'W-1', planned: 10000, actual: 20000, histAvg: 8000 },
  { week: 'Cutover', planned: 0, actual: 12000, histAvg: 0 },
];

const RMPM_DATA = [
  { week: 'W-4', planned: 20000, actual: 19000, histAvg: 19500 },
  { week: 'W-3', planned: 15000, actual: 16000, histAvg: 14000 },
  { week: 'W-2', planned: 10000, actual: 15000, histAvg: 9000 }, // Flatline actual
  { week: 'W-1', planned: 5000, actual: 14000, histAvg: 4500 },
  { week: 'Cutover', planned: 0, actual: 13000, histAvg: 0 },
];

const DEMAND_DATA = [
  { region: 'North', forecast: 12000, actual: 10500 }, // Underperformance
  { region: 'South', forecast: 8000, actual: 8200 },
  { region: 'East', forecast: 6000, actual: 6500 },
  { region: 'West', forecast: 9000, actual: 8000 }, // Underperformance
];

const PO_DATA = [
  { id: '1', mat: 'RM-2201', supplier: 'ChemCorp', orig: 5000, cancel: 5000, rem: 0, status: 'resolved' },
  { id: '2', mat: 'PM-8901', supplier: 'PackIt', orig: 20000, cancel: 15000, rem: 5000, status: 'rejected' },
  { id: '3', mat: 'RM-2205', supplier: 'EssenceCo', orig: 1000, cancel: 0, rem: 1000, status: 'pending' },
];

const INITIAL_DEVIATIONS = [
  {
    id: 'D1', title: 'FG Depletion Lag', severity: 'critical', 
    magnitude: '+12,000 cases residual', impact: '₹1.4L excess write-off',
    options: [
      { desc: 'Flash Promo (-15% margin)', cost: 'High Cost' },
      { desc: 'Phased Cutover (Delay South Region)', cost: 'Low Cost' }
    ]
  },
  {
    id: 'D2', title: 'Supplier Rejected PO Cancel', severity: 'warning', 
    magnitude: '5,000 units PM-8901', impact: '₹60k potential write-off',
    options: [
      { desc: 'Accept Material & Write-off', cost: 'Med Cost' },
      { desc: 'Negotiate Delayed Intake', cost: 'Low Cost' }
    ]
  }
];

// Custom Gauge Component
const CircularGauge = ({ score }: { score: number }) => {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;
  
  let colorClass = 'gauge-green';
  if (score < 50) colorClass = 'gauge-red';
  else if (score < 80) colorClass = 'gauge-amber';

  return (
    <div className="circular-gauge-container" title="Task: 40% | FG: 30% | RM: 20% | Demand: 10%">
      <svg className="circular-gauge-svg">
        <circle cx="40" cy="40" r={radius} className="circular-gauge-bg" />
        <circle 
          cx="40" cy="40" r={radius} 
          className={`circular-gauge-progress ${colorClass}`}
          style={{ strokeDasharray: circumference, strokeDashoffset }}
        />
      </svg>
      <div className="circular-gauge-text">{score}</div>
    </div>
  );
};

export default function MonitorPage() {
  const [showSimHistory, setShowSimHistory] = useState(false);
  const [deviations, setDeviations] = useState(INITIAL_DEVIATIONS);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
  // Modal states
  const [showReplanModal, setShowReplanModal] = useState(false);
  const [showClosureModal, setShowClosureModal] = useState(false);

  const healthScore = 72; // Derived mathematically based on the spec
  const daysToCutover = 5;

  const dismissDeviation = (id: string) => {
    setDeviations(deviations.filter(d => d.id !== id));
    setOpenDropdown(null);
  };

  return (
    <div className="flex flex-col animate-fade-in" style={{ paddingBottom: '4rem', overflowX: 'hidden' }}>
      
      <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Transition Monitor</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Track live transition health, deviations, and actuals vs planned.</p>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-secondary" onClick={() => setShowReplanModal(true)}>
            <RefreshCcw size={16} /> Force Replan
          </button>
          <button className="btn btn-primary" onClick={() => setShowClosureModal(true)}>
            <CheckCircle2 size={16} /> Complete Transition
          </button>
        </div>
      </div>

      {/* Health Summary Bar */}
      <div className="card glass-panel flex justify-between items-center mb-6" style={{ padding: '1rem 2rem' }}>
        <div className="flex items-center gap-4 flex-1">
          <CircularGauge score={healthScore} />
          <div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Health Score</p>
            <p style={{ fontSize: '1.125rem', fontWeight: 600 }}>Needs Attention</p>
          </div>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Days to Transition</p>
          <p style={{ fontSize: '2rem', fontWeight: 600, color: daysToCutover < 7 ? 'var(--status-danger)' : 'var(--text-primary)' }}>{daysToCutover}</p>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Open Tasks</p>
          <p style={{ fontSize: '2rem', fontWeight: 600, color: 'var(--status-danger)' }}>3</p>
          <p style={{ fontSize: '0.7rem', color: 'var(--status-danger)' }}>1 Overdue</p>
        </div>
        <div style={{ width: '1px', height: '40px', background: 'var(--border-color)' }}></div>
        
        <div style={{ textAlign: 'center', flex: 1 }}>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Residual Exposure</p>
          <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>₹2.3L</p>
          <p style={{ fontSize: '0.75rem', color: 'var(--status-danger)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <TrendingDown size={12}/> +₹80k vs Scenario
          </p>
        </div>
      </div>

      <div className="scenarios-grid">
        
        {/* Main Content Area */}
        <div className="flex flex-col gap-6">
          
          <div className="flex items-center justify-end">
            <label className="toggle-switch flex items-center gap-2">
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}><LineChartIcon size={16} style={{ display:'inline', verticalAlign:'middle' }}/> Compare to similar transitions</span>
              <input type="checkbox" checked={showSimHistory} onChange={e => setShowSimHistory(e.target.checked)} />
              <span className="toggle-slider" style={{ position: 'relative' }}></span>
            </label>
          </div>

          {/* FG Depletion Tracker */}
          <div className="card glass-panel" style={{ padding: '1.5rem' }}>
            <div className="flex justify-between items-start mb-4">
              <h2 style={{ fontSize: '1.125rem' }}>FG Depletion Tracker</h2>
              <div className="badge badge-pending">Amber shading indicates residual risk</div>
            </div>
            
            <div style={{ width: '100%', height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={FG_DATA} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                  <XAxis dataKey="week" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <RechartsTooltip contentStyle={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-color)' }} />
                  
                  {/* Transition Date Line */}
                  <ReferenceLine x="Cutover" stroke="var(--text-muted)" strokeDasharray="5 5" label={{ value: 'Transition Date', fill: 'var(--text-muted)', fontSize: 10 }} />
                  
                  {/* Highlight Actual > Planned */}
                  <ReferenceArea x1="W-2" x2="Cutover" y1={0} y2={35000} fill="var(--status-warning)" fillOpacity={0.1} />

                  <Line type="monotone" dataKey="planned" stroke="var(--status-success)" strokeDasharray="5 5" name="Planned" strokeWidth={2} />
                  <Line type="monotone" dataKey="actual" stroke="var(--status-warning)" name="Actual" strokeWidth={3} dot={{ r: 5 }} />
                  {showSimHistory && <Line type="monotone" dataKey="histAvg" stroke="var(--text-muted)" strokeDasharray="3 3" name="Historical Avg" strokeWidth={1} />}
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.875rem', color: 'var(--status-warning)' }}>
              Agent Note: At current rate, ~12,000 units will remain at transition date.
            </div>
          </div>

          {/* RMPM Tracker & Demand Realisation Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            
            {/* RMPM Tracker */}
            <div className="card glass-panel" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>RMPM Consumption Tracker</h2>
              <div style={{ width: '100%', height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={RMPM_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                    <XAxis dataKey="week" stroke="var(--text-muted)" tick={{ fontSize: 10 }} />
                    <YAxis stroke="var(--text-muted)" tick={{ fontSize: 10 }} />
                    <RechartsTooltip contentStyle={{ background: 'var(--bg-surface-elevated)' }} />
                    
                    <Line type="monotone" dataKey="planned" stroke="var(--brand-primary)" strokeDasharray="5 5" name="Planned" />
                    <Line type="monotone" dataKey="actual" stroke="var(--status-danger)" name="Actual" strokeWidth={2} />
                    {showSimHistory && <Line type="monotone" dataKey="histAvg" stroke="var(--text-muted)" strokeDasharray="3 3" name="Hist Avg" />}
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Demand Realisation */}
            <div className="card glass-panel" style={{ padding: '1.5rem' }}>
              <h2 style={{ fontSize: '1.125rem', marginBottom: '1rem' }}>Demand Realisation</h2>
              <div style={{ width: '100%', height: 200 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={DEMAND_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                    <XAxis dataKey="region" stroke="var(--text-muted)" tick={{ fontSize: 10 }} />
                    <YAxis stroke="var(--text-muted)" tick={{ fontSize: 10 }} />
                    <RechartsTooltip cursor={{ fill: 'rgba(59,130,246,0.05)' }} contentStyle={{ background: 'var(--bg-surface-elevated)' }} />
                    
                    <Bar dataKey="forecast" fill="rgba(59,130,246,0.15)" name="Forecast" />
                    <Bar dataKey="actual" name="Actual">
                      {DEMAND_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.actual < entry.forecast ? 'var(--status-warning)' : 'var(--status-success)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* PO Status Table */}
          <div className="card glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.125rem' }}>PO Cancellation Status</h2>
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Supplier</th>
                  <th>Orig Qty</th>
                  <th>Cancelled Qty</th>
                  <th>Remaining</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {PO_DATA.map(po => (
                  <tr key={po.id} className={`row-${po.status}`}>
                    <td style={{ fontWeight: 500 }}>{po.mat}</td>
                    <td>{po.supplier}</td>
                    <td>{po.orig}</td>
                    <td>{po.cancel}</td>
                    <td>{po.rem}</td>
                    <td style={{ textTransform: 'capitalize', fontWeight: 500, color: po.status === 'resolved' ? 'var(--status-success)' : po.status === 'rejected' ? 'var(--status-danger)' : 'var(--text-secondary)' }}>
                      {po.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>

        {/* Right Sticky Rail - Deviations */}
        <div className="sticky-rail">
          <div className="flex items-center gap-2 mb-2">
            <AlertOctagon size={18} color="var(--status-danger)" />
            <h2 style={{ fontSize: '1.25rem' }}>Deviation Alerts</h2>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            {deviations.length} active deviations tracking off-plan.
          </p>

          <div className="flex flex-col gap-4">
            {deviations.map(dev => (
              <div key={dev.id} className={`deviation-card ${dev.severity}`}>
                <div className="flex justify-between items-start mb-2">
                  <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{dev.title}</h3>
                  <div className="dropdown-container">
                    <button onClick={() => setOpenDropdown(openDropdown === dev.id ? null : dev.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                      <MoreVertical size={16} />
                    </button>
                    {openDropdown === dev.id && (
                      <div className="dropdown-menu">
                        <div className="dropdown-item" onClick={() => dismissDeviation(dev.id)}>Dismiss: Monitoring Manually</div>
                        <div className="dropdown-item" onClick={() => dismissDeviation(dev.id)}>Dismiss: Resolved Offline</div>
                        <div className="dropdown-item" onClick={() => dismissDeviation(dev.id)}>Dismiss: False Positive</div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div style={{ fontSize: '0.875rem', marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                  <p><strong style={{ color: 'var(--text-primary)' }}>Magnitude:</strong> {dev.magnitude}</p>
                  <p><strong style={{ color: 'var(--text-primary)' }}>Impact:</strong> <span style={{ color: 'var(--status-danger)' }}>{dev.impact}</span></p>
                </div>

                <div className="flex flex-col gap-2">
                  {dev.options.map((opt, i) => (
                    <div key={i} className="flex justify-between items-center" style={{ background: 'var(--bg-surface-elevated)', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.75rem' }}>{opt.desc}</span>
                      <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}>Apply</button>
                    </div>
                  ))}
                  <button className="btn btn-primary mt-2" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowReplanModal(true)}>
                    <RefreshCcw size={14} /> Full Replan
                  </button>
                </div>
              </div>
            ))}
            {deviations.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem 0' }}>
                <CheckCircle2 size={32} style={{ margin: '0 auto 1rem auto', opacity: 0.5 }} />
                <p>No active deviations</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Replan Modal */}
      {showReplanModal && (
        <div className="modal-overlay" onClick={() => setShowReplanModal(false)}>
          <div className="modal-content animate-fade-in" style={{ maxWidth: '600px' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Initiate Full Replan</h2>
              <button onClick={() => setShowReplanModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <div className="alert-banner warning mb-4">
                <AlertTriangle size={18} />
                <span style={{ fontSize: '0.875rem' }}>Deviations have exceeded threshold. Initiating a replan will load S-04 Scenarios with current context.</span>
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                The following parameters will be carried over to the Scenario engine:
              </p>
              <ul style={{ fontSize: '0.875rem', marginLeft: '1.5rem', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <li>Residual FG Stock: 12,000 cases</li>
                <li>RM-2201 Shortfall: 5,000 units (Rejected PO)</li>
                <li>Approved Task T-104 (Completed)</li>
              </ul>
            </div>
            <div className="flex justify-end gap-3" style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)' }}>
              <button className="btn btn-secondary" onClick={() => setShowReplanModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={() => { setShowReplanModal(false); alert('Routing to S-04 Scenarios...'); }}>Load S-04 Scenarios</button>
            </div>
          </div>
        </div>
      )}

      {/* Closure Modal */}
      {showClosureModal && (
        <div className="modal-overlay" onClick={() => setShowClosureModal(false)}>
          <div className="modal-content animate-fade-in" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Transition Closure</h2>
              <button onClick={() => setShowClosureModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ padding: '1.5rem' }}>
              <p style={{ fontSize: '0.875rem', marginBottom: '1.5rem' }}>Are you ready to mark this transition as complete? Review the final actuals versus the S-04 estimated scenario below:</p>
              
              <div style={{ background: 'var(--bg-surface-elevated)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
                <div className="flex justify-between items-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Metric</span>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', textAlign: 'right' }}>Actual vs Est.</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span style={{ fontWeight: 500 }}>Total Write-off</span>
                  <span style={{ color: 'var(--status-danger)' }}>₹2.3L (Est. ₹1.5L)</span>
                </div>
                <div className="flex justify-between items-center mb-2">
                  <span style={{ fontWeight: 500 }}>Tasks Completed</span>
                  <span style={{ color: 'var(--status-warning)' }}>4/5 (1 Soft Closure)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span style={{ fontWeight: 500 }}>Transition Date</span>
                  <span style={{ color: 'var(--status-success)' }}>Jun 20 (On Time)</span>
                </div>
              </div>

              <div className="form-group mt-4">
                <label className="form-label text-warning">Soft Closure Note (Optional)</label>
                <input type="text" className="form-input" placeholder="Note regarding 1 open minor task..." />
              </div>
            </div>
            <div className="flex justify-end gap-3" style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)' }}>
              <button className="btn btn-secondary" onClick={() => setShowClosureModal(false)}>Keep Open</button>
              <button className="btn btn-success" onClick={() => { setShowClosureModal(false); alert('Transition Closed!'); }}>Confirm Closure</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
