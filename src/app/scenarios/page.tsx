"use client";
import { useState, useMemo } from 'react';
import { 
  AlertTriangle, CheckCircle2, AlertOctagon, Target, Lock, 
  RotateCcw, ShieldAlert, ArrowRight, X, Star, FileText, Clock
} from 'lucide-react';
import {
  ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip,
  ResponsiveContainer, ReferenceArea, ReferenceLine
} from 'recharts';

// --- MOCK DATA ---

// Dates in the flexibility window
const chartData = [
  { index: 0, date: 'Jun 01', waste: 50, serviceRisk: 5, launchRisk: 2 },
  { index: 1, date: 'Jun 05', waste: 42, serviceRisk: 8, launchRisk: 3 },
  { index: 2, date: 'Jun 10', waste: 35, serviceRisk: 12, launchRisk: 4 },
  { index: 3, date: 'Jun 15', waste: 25, serviceRisk: 15, launchRisk: 5 }, // Optimal start
  { index: 4, date: 'Jun 20', waste: 18, serviceRisk: 20, launchRisk: 7 }, // Recommended / Optimal end
  { index: 5, date: 'Jun 25', waste: 12, serviceRisk: 35, launchRisk: 8 },
  { index: 6, date: 'Jun 30', waste: 5,  serviceRisk: 60, launchRisk: 9 },
];

const BASE_SCENARIOS = [
  { id: 'S1', name: 'Fixed Cutover', writeoff: 50, addCost: 0, totalImpact: 50, serviceRisk: 5, launchRisk: 2, date: 'Jun 01', execComplexity: 'Low' },
  { id: 'S2', name: 'PM Exhaustion', writeoff: 5, addCost: 15, totalImpact: 20, serviceRisk: 60, launchRisk: 9, date: 'Jun 30', execComplexity: 'High' },
  { id: 'S3', name: 'IUT-Enabled', writeoff: 18, addCost: 5, totalImpact: 23, serviceRisk: 20, launchRisk: 7, date: 'Jun 20', execComplexity: 'Medium', recommended: true },
  { id: 'S4', name: 'MOQ PO', writeoff: 10, addCost: 25, totalImpact: 35, serviceRisk: 30, launchRisk: 5, date: 'Jun 22', execComplexity: 'Medium' },
  { id: 'S5', name: 'Phased DC', writeoff: 25, addCost: 8, totalImpact: 33, serviceRisk: 15, launchRisk: 5, date: 'Jun 15', execComplexity: 'High' },
];

const SENSITIVITY_DATES = [
  { date: 'Jun 01', type: 'Fixed / Earliest', action: 'Standard PO flow', waste: 50, serviceRisk: 5, launchRisk: 2, rec: false },
  { date: 'Jun 15', type: 'Optimal Start', action: 'IUT 200 cases', waste: 25, serviceRisk: 15, launchRisk: 5, rec: false },
  { date: 'Jun 20', type: 'Recommended', action: 'IUT 350 cases', waste: 18, serviceRisk: 20, launchRisk: 7, rec: true },
  { date: 'Jun 30', type: 'Latest', action: 'Delay launch', waste: 5, serviceRisk: 60, launchRisk: 9, rec: false },
];

const WRITEOFF_DETAILS = [
  { material: 'PM-89010', exposed: 5000, consumed: 1200, residual: 3800, unitCost: 12, writeoff: 45600 },
  { material: 'RM-22091', exposed: 200, consumed: 50, residual: 150, unitCost: 200, writeoff: 30000 },
];

// Custom Recharts Tooltip
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'var(--bg-surface-elevated)', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)', boxShadow: 'var(--shadow-lg)' }}>
        <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{label}</p>
        <p style={{ color: 'var(--status-danger)', fontSize: '0.875rem' }}>Waste: ₹{payload[0].value}L</p>
        <p style={{ color: 'var(--status-warning)', fontSize: '0.875rem' }}>Service Risk: {payload[1].value}%</p>
        <p style={{ color: 'var(--brand-secondary)', fontSize: '0.875rem' }}>Launch Risk: {payload[2].value}/10</p>
      </div>
    );
  }
  return null;
};

export default function ScenariosPage() {
  const [dateIndex, setDateIndex] = useState(0); // 0 corresponds to Fixed (Jun 01)
  const [isFixed, setIsFixed] = useState(false);
  const [showAllDates, setShowAllDates] = useState(false);
  
  const [activeTab, setActiveTab] = useState('S3');
  const [whatIfModifiers, setWhatIfModifiers] = useState<any[]>([]);
  const [historyStack, setHistoryStack] = useState<any[]>([]);
  
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [isLocked, setIsLocked] = useState(false);

  // Computed Date Data
  const currentDateData = chartData[dateIndex];
  
  // Matrix Calculations
  const scenarios = useMemo(() => {
    let currentScenarios = JSON.parse(JSON.stringify(BASE_SCENARIOS));
    
    // Apply what-if multipliers
    whatIfModifiers.forEach(mod => {
      currentScenarios.forEach((s: any) => {
        if (mod.type === 'delay') {
          s.writeoff = Math.max(0, s.writeoff - 10);
          s.serviceRisk = Math.min(100, s.serviceRisk + 20);
        } else if (mod.type === 'no_iut') {
          if (s.id === 'S3') { s.writeoff += 25; s.totalImpact += 25; s.execComplexity = 'High'; }
        } else if (mod.type === 'sales_drop') {
          s.writeoff += 15;
          s.totalImpact += 15;
        }
      });
    });
    
    // Also inject the chart dragged date as a dynamic scenario if it's not base?
    // Actually, user dragging date handle recalculates things. 
    // We can update S6 variant based on date.
    const customS6 = {
      id: 'S6', name: `Shift to ${currentDateData.date}`, 
      writeoff: currentDateData.waste, addCost: 5, totalImpact: currentDateData.waste + 5, 
      serviceRisk: currentDateData.serviceRisk, launchRisk: currentDateData.launchRisk, 
      date: currentDateData.date, execComplexity: 'Medium'
    };
    
    // Find min/max for dots
    const metrics = ['writeoff', 'addCost', 'totalImpact', 'serviceRisk', 'launchRisk'];
    const bestVals: any = {};
    const worstVals: any = {};
    
    const allScenarios = [...currentScenarios, customS6];

    metrics.forEach(m => {
      const vals = allScenarios.map(s => s[m]);
      bestVals[m] = Math.min(...vals);
      worstVals[m] = Math.max(...vals);
    });

    return { allScenarios, bestVals, worstVals };
  }, [whatIfModifiers, currentDateData]);

  const activeScenarioObj = scenarios.allScenarios.find(s => s.id === activeTab) || scenarios.allScenarios[0];

  const handleWhatIf = (type: string, label: string) => {
    setHistoryStack([...historyStack, whatIfModifiers]);
    setWhatIfModifiers([...whatIfModifiers, { type, label }]);
  };

  const handleRestore = () => {
    if (historyStack.length > 0) {
      const prev = historyStack.pop();
      setWhatIfModifiers(prev);
      setHistoryStack([...historyStack]);
    }
  };

  const approveScenario = () => {
    setIsLocked(true);
    setShowApprovalModal(false);
  };

  return (
    <div className="flex flex-col animate-fade-in" style={{ paddingBottom: '4rem' }}>
      
      <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Date Intelligence & Scenario Comparison</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Analyze optimal transition windows and approve execution plans.</p>
        </div>
      </div>

      {isLocked && (
        <div className="alert-banner info" style={{ marginBottom: '1.5rem', background: 'rgba(235, 248, 255, 1)', border: '1px solid var(--status-info)' }}>
          <Lock size={18} />
          <div>
            <p style={{ fontWeight: 600 }}>Scenario Locked — Tasks in Progress</p>
            <p style={{ fontSize: '0.875rem' }}>This transition is currently executing. Use Replan from S-06 Monitor module to make changes.</p>
          </div>
        </div>
      )}

      <div className="scenarios-grid">
        
        {/* Main Content Area */}
        <div className="flex flex-col gap-6" style={{ opacity: isLocked ? 0.7 : 1, pointerEvents: isLocked ? 'none' : 'auto' }}>
          
          {/* Top Panel - Date Intelligence */}
          <div className="card glass-panel" style={{ padding: '1.5rem' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Date Intelligence</h2>
              <label className="toggle-switch flex items-center gap-2">
                <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Lock to Fixed Date</span>
                <input type="checkbox" checked={isFixed} onChange={e => { setIsFixed(e.target.checked); if(e.target.checked) setDateIndex(0); }} />
                <span className="toggle-slider" style={{ position: 'relative' }}></span>
              </label>
            </div>

            {/* Three-Curve Chart Container */}
            <div style={{ width: '100%', height: 300, position: 'relative', marginBottom: '2rem' }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 20, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                  <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="left" stroke="var(--status-danger)" tick={{ fontSize: 12 }} />
                  <YAxis yAxisId="right" orientation="right" stroke="var(--status-warning)" tick={{ fontSize: 12 }} />
                  <RechartsTooltip content={<CustomTooltip />} />
                  
                  {/* Optimal Zone */}
                  <ReferenceArea x1="Jun 15" x2="Jun 20" fill="var(--status-info)" fillOpacity={0.1} />
                  
                  {/* Fixed Date Marker */}
                  <ReferenceLine x="Jun 01" stroke="var(--status-danger)" strokeDasharray="5 5" label={{ position: 'top', value: 'Fixed Start', fill: 'var(--status-danger)', fontSize: 12 }} yAxisId="left" />
                  
                  {/* Recommended Date Marker */}
                  <ReferenceLine x="Jun 20" stroke="var(--brand-secondary)" strokeDasharray="5 5" label={{ position: 'top', value: 'Recommended', fill: 'var(--brand-secondary)', fontSize: 12 }} yAxisId="left" />
                  
                  {/* Dynamic Dragger Vertical Line */}
                  <ReferenceLine x={currentDateData.date} stroke="#1e3a5f" yAxisId="left" />

                  <Line yAxisId="left" type="monotone" dataKey="waste" stroke="var(--status-danger)" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} name="Waste (INR)" />
                  <Line yAxisId="right" type="monotone" dataKey="serviceRisk" stroke="var(--status-warning)" strokeWidth={2} dot={{ r: 4 }} name="Service Risk (%)" />
                  <Line yAxisId="right" type="monotone" dataKey="launchRisk" stroke="var(--brand-secondary)" strokeWidth={2} dot={{ r: 4 }} name="Launch Risk (0-10)" />
                </ComposedChart>
              </ResponsiveContainer>
              
              {/* Range Slider Overlay */}
              {!isFixed && (
                <input 
                  type="range" 
                  min="0" max="6" step="1" 
                  value={dateIndex} 
                  onChange={(e) => setDateIndex(parseInt(e.target.value))}
                  className="chart-range-overlay"
                />
              )}
            </div>

            {/* Fixed-Date Panel Conditionally Shown */}
            {(isFixed || dateIndex === 0) && (
              <div className="animate-fade-in" style={{ background: 'var(--bg-surface-elevated)', borderRadius: 'var(--radius-md)', padding: '1rem', marginBottom: '1.5rem', borderLeft: '3px solid var(--status-warning)' }}>
                <div className="flex items-start gap-2 mb-2">
                  <AlertTriangle size={18} color="var(--status-warning)" />
                  <p style={{ fontSize: '0.875rem', fontWeight: 500 }}>This is the write-off if no IUT or PO action is taken. Scenarios below show how much can be recovered.</p>
                </div>
                <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                      <th style={{ padding: '0.5rem 0' }}>Material</th>
                      <th>Exposed Qty</th>
                      <th>Consumed</th>
                      <th>Residual</th>
                      <th>Unit Cost</th>
                      <th style={{ textAlign: 'right' }}>Write-Off (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {WRITEOFF_DETAILS.map(row => (
                      <tr key={row.material} style={{ borderBottom: '1px solid var(--border-color)' }}>
                        <td style={{ padding: '0.5rem 0', fontWeight: 500 }}>{row.material}</td>
                        <td>{row.exposed}</td>
                        <td>{row.consumed}</td>
                        <td>{row.residual}</td>
                        <td>₹{row.unitCost}</td>
                        <td style={{ textAlign: 'right' }}>₹{row.writeoff}</td>
                      </tr>
                    ))}
                    <tr style={{ fontWeight: 600, color: 'var(--status-danger)' }}>
                      <td colSpan={5} style={{ padding: '0.5rem 0' }}>TOTAL BASELINE WRITE-OFF</td>
                      <td style={{ textAlign: 'right' }}>₹75,600</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* Sensitivity Table */}
            <div>
              <div className="flex justify-between items-end mb-2">
                <h3 style={{ fontSize: '1rem' }}>Date Sensitivity</h3>
                <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => setShowAllDates(!showAllDates)}>
                  {showAllDates ? 'Show Key Dates Only' : 'Show All Candidate Dates'}
                </button>
              </div>
              <table style={{ width: '100%', fontSize: '0.875rem', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '0.5rem' }}>Date</th>
                    <th>Action Required</th>
                    <th>Waste (INR)</th>
                    <th>Service Risk</th>
                    <th>Launch Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {(showAllDates ? chartData.map(d => ({ date: d.date, type: '', action: 'Eval', waste: d.waste, serviceRisk: d.serviceRisk, launchRisk: d.launchRisk, rec: d.date === 'Jun 20' })) : SENSITIVITY_DATES).map((row, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--border-color)', borderLeft: row.rec ? '3px solid var(--brand-secondary)' : row.date === 'Jun 01' ? '3px solid var(--status-warning)' : '3px solid transparent' }}>
                      <td style={{ padding: '0.5rem' }}>
                        <div className="flex items-center gap-2">
                          <span style={{ fontWeight: 500 }}>{row.date}</span>
                          {row.rec && <Star size={14} color="var(--brand-secondary)" />}
                        </div>
                      </td>
                      <td>{row.action}</td>
                      <td style={{ color: 'var(--status-danger)' }}>₹{row.waste}L</td>
                      <td style={{ color: 'var(--status-warning)' }}>{row.serviceRisk}%</td>
                      <td style={{ color: 'var(--brand-secondary)' }}>{row.launchRisk}/10</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>

          {/* Bottom Panel - Scenario Comparison */}
          <div className="card glass-panel" style={{ padding: '1.5rem', overflow: 'hidden' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Scenario Comparison</h2>
            
            {/* What-If Engine */}
            <div className="flex items-center gap-4 mb-4" style={{ background: 'var(--bg-surface-elevated)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)' }}>
              <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>What-If Simulation:</span>
              <div className="flex gap-2" style={{ flexWrap: 'wrap', flex: 1 }}>
                <div className="filter-chip" onClick={() => handleWhatIf('delay', 'Delay by 2 weeks')}>+ Delay by 2 weeks</div>
                <div className="filter-chip" onClick={() => handleWhatIf('no_iut', 'IUT not available')}>+ IUT not available</div>
                <div className="filter-chip" onClick={() => handleWhatIf('sales_drop', 'Sales -15%')}>+ Sales -15%</div>
              </div>
              {whatIfModifiers.length > 0 && (
                <div className="flex items-center gap-2">
                  <span style={{ fontSize: '0.75rem', color: 'var(--status-warning)' }}>Simulating {whatIfModifiers.length} variables</span>
                  <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={handleRestore}>
                    <RotateCcw size={14} /> Undo
                  </button>
                </div>
              )}
            </div>

            {/* Scenario Tabs */}
            <div className="scenario-tabs">
              {scenarios.allScenarios.map((s) => (
                <div 
                  key={s.id} 
                  className={`scenario-tab ${activeTab === s.id ? 'active' : ''}`}
                  onClick={() => setActiveTab(s.id)}
                >
                  {s.id}: {s.name}
                  {(s as any).recommended && <span className="badge badge-executing" style={{ marginLeft: '0.5rem' }}>Recommended</span>}
                </div>
              ))}
            </div>

            {/* Matrix Table */}
            <div style={{ overflowX: 'auto', paddingBottom: '1rem' }}>
              <table className="matrix-table">
                <thead>
                  <tr>
                    <th>KPI Matrix</th>
                    {scenarios.allScenarios.map(s => (
                      <th key={s.id} className={activeTab === s.id ? 'matrix-col-selected' : ''}>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{s.id}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{s.date}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { key: 'writeoff', label: 'Write-off (INR)', unit: 'L', inv: false },
                    { key: 'addCost', label: 'Additional Cost', unit: 'L', inv: false },
                    { key: 'totalImpact', label: 'Total Financial Impact', unit: 'L', inv: false },
                    { key: 'serviceRisk', label: 'Service Risk', unit: '%', inv: false },
                    { key: 'launchRisk', label: 'Launch Risk (0-10)', unit: '', inv: false },
                    { key: 'execComplexity', label: 'Execution Complexity', unit: '', categorical: true }
                  ].map(row => (
                    <tr key={row.key}>
                      <td>{row.label}</td>
                      {scenarios.allScenarios.map(s => {
                        const val = (s as any)[row.key];
                        const isBest = !row.categorical && val === scenarios.bestVals[row.key];
                        const isWorst = !row.categorical && val === scenarios.worstVals[row.key];
                        return (
                          <td key={s.id} className={activeTab === s.id ? 'matrix-col-selected' : ''}>
                            {row.categorical ? val : `${val}${row.unit}`}
                            {isBest && <span className="dot dot-good" title="Best Value" />}
                            {isWorst && <span className="dot dot-bad" title="Worst Value" />}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>

        {/* Right Sticky Rail */}
        <div className="sticky-rail">
          
          <div className="card glass-panel" style={{ borderTop: `4px solid ${activeScenarioObj.id === 'S3' ? 'var(--brand-primary)' : 'var(--text-muted)'}` }}>
            <div className="flex justify-between items-start mb-2">
              <h3 style={{ fontSize: '1.125rem' }}>{activeScenarioObj.id}: {activeScenarioObj.name}</h3>
              {(activeScenarioObj as any).recommended && <Star size={18} color="var(--brand-primary)" fill="var(--brand-primary)" />}
            </div>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Target Cutover: <strong style={{ color: 'var(--text-primary)' }}>{activeScenarioObj.date}</strong>
            </p>

            <div style={{ background: 'var(--bg-surface-elevated)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }}>
              <div className="flex justify-between items-center mb-1">
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Write-off</span>
                <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--status-danger)' }}>₹{activeScenarioObj.writeoff}L</span>
              </div>
              <div className="flex justify-between items-center">
                <span style={{ fontSize: '0.75rem', color: 'var(--status-success)' }}>Saved vs Fixed Baseline</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--status-success)', fontWeight: 500 }}>▼ ₹{Math.max(0, 50 - activeScenarioObj.writeoff)}L</span>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>Key Requirements</p>
              <ul style={{ fontSize: '0.875rem', margin: 0, paddingLeft: '1.25rem', color: 'var(--text-primary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <li>IUT Approval by Jun 10</li>
                <li>Artwork clearance</li>
                {activeScenarioObj.id === 'S4' && <li>MOQ PO Generation</li>}
              </ul>
            </div>

            <div className="flex items-center justify-between" style={{ padding: '0.75rem 0', borderTop: '1px solid var(--border-color)', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
              <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Confidence Score</span>
              <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--status-success)' }}>
                {Math.max(0, 100 - activeScenarioObj.serviceRisk - activeScenarioObj.launchRisk * 2)}%
              </span>
            </div>

            {activeScenarioObj.serviceRisk > 25 && (
              <div className="alert-banner warning" style={{ marginBottom: '1rem', padding: '0.5rem' }}>
                <ShieldAlert size={16} />
                <span style={{ fontSize: '0.75rem' }}>High service risk detected.</span>
              </div>
            )}

            {/* Decision Alert */}
            <div style={{ border: '1px solid var(--status-danger)', background: 'rgba(247, 118, 142, 0.05)', borderRadius: 'var(--radius-md)', padding: '0.75rem', marginBottom: '1rem' }}>
              <div className="flex items-center gap-2 mb-1">
                <AlertOctagon size={16} color="var(--status-danger)" />
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--status-danger)' }}>Decision Required</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Pending Supply Head approval. Deadline: <span style={{ color: 'var(--status-danger)' }}><Clock size={12} style={{ display:'inline', verticalAlign:'middle' }}/> 48 hrs</span></p>
            </div>

            <button 
              className="btn btn-primary" 
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={isLocked}
              onClick={() => setShowApprovalModal(true)}
            >
              Approve Scenario <ArrowRight size={16} />
            </button>
          </div>

        </div>

      </div>

      {/* Approval Modal */}
      {showApprovalModal && (
        <div className="modal-overlay" onClick={() => setShowApprovalModal(false)}>
          <div className="modal-content animate-fade-in" style={{ maxWidth: '500px' }} onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between" style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
              <h2 style={{ fontSize: '1.25rem' }}>Confirm Approval: {activeScenarioObj.id}</h2>
              <button onClick={() => setShowApprovalModal(false)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            
            <div style={{ padding: '1.5rem' }}>
              <div style={{ background: 'var(--bg-surface-elevated)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Transition Date</span>
                    <p style={{ fontWeight: 500 }}>{activeScenarioObj.date}</p>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Est. Write-off</span>
                    <p style={{ fontWeight: 500, color: 'var(--status-danger)' }}>₹{activeScenarioObj.writeoff}L</p>
                  </div>
                </div>
              </div>

              {activeScenarioObj.serviceRisk > 25 && (
                <div className="form-group">
                  <label className="form-label" style={{ color: 'var(--status-danger)' }}>
                    <ShieldAlert size={16} /> Hard Constraint Violation Override
                  </label>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Service risk exceeds standard tolerance. A justification is required to proceed.</p>
                  <textarea 
                    className="form-textarea" 
                    placeholder="Enter justification for audit log..."
                    value={overrideReason}
                    onChange={e => setOverrideReason(e.target.value)}
                  />
                </div>
              )}

              <div className="alert-banner info" style={{ marginBottom: '1rem' }}>
                <FileText size={16} />
                <span style={{ fontSize: '0.75rem' }}>Approving will dispatch 4 tasks to respective owners and lock this scenario from further edits.</span>
              </div>
            </div>

            <div className="flex justify-end gap-3" style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', background: 'var(--bg-surface-elevated)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)' }}>
              <button className="btn btn-secondary" onClick={() => setShowApprovalModal(false)}>Cancel</button>
              <button 
                className="btn btn-primary" 
                disabled={activeScenarioObj.serviceRisk > 25 && !overrideReason}
                onClick={approveScenario}
              >
                Confirm & Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
