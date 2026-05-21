"use client";
import { useState, useMemo } from 'react';
import { 
  ChevronRight, AlertTriangle, AlertOctagon, CheckCircle2, Lock, ArrowRight,
  TrendingUp, RefreshCcw, Info, Box, Factory, DollarSign, Target, Settings
} from 'lucide-react';

// --- MOCK DATA ---

const FACTORY_DATA = [
  { id: 'F1', name: 'Haridwar Plant', location: 'North', role: 'Old Producer', newRole: 'Not Impacted', prodChange: 'Y', trial: 'Completed', capacity: '1200T', iut: 'N', selected: true },
  { id: 'F2', name: 'Silvassa Plant', location: 'West', role: 'Dual Run', newRole: 'Dual Run', prodChange: 'N', trial: 'N/A', capacity: '800T', iut: 'Y', selected: true },
  { id: 'F3', name: 'Kolkata Plant', location: 'East', role: 'Not Impacted', newRole: 'New Producer', prodChange: 'Y', trial: 'Pending', capacity: '1500T', iut: 'Y', selected: true },
];

const DC_DATA = [
  { id: 'DC1', name: 'Delhi RDC', region: 'North', stock: 15000, weeks: 8, flag: 'Depletion needed' },
  { id: 'DC2', name: 'Mumbai RDC', region: 'West', stock: 8000, weeks: 4, flag: '' },
  { id: 'DC3', name: 'Chennai RDC', region: 'South', stock: 2000, weeks: 1, flag: 'Risk of gap' },
];

const PM_DATA = [
  { id: 'PM-8901', desc: '1kg Wrapper (Old)', type: 'Unique', stock: 50000, po: 20000, transit: 0, exposed: 70000, usage: 10, producible: 7000, shelfFlag: false, writeoff: 140000 },
  { id: 'PM-8902', desc: 'Outer Carton', type: 'Common', stock: 12000, po: 0, transit: 5000, exposed: 17000, usage: 1, producible: 17000, shelfFlag: false, writeoff: 0 },
  { id: 'PM-8903', desc: 'Promo Insert', type: 'Regulatory Blocked', stock: 15000, po: 0, transit: 0, exposed: 15000, usage: 10, producible: 0, shelfFlag: true, writeoff: 45000 },
];

const RM_DATA = [
  { id: 'RM-2201', desc: 'Surfactant Alpha', needed: 8000, available: 6000, pmAtRisk: 20000, writeoffRisk: 40000 },
  { id: 'RM-2205', desc: 'Perfume Blue', needed: 3000, available: 5000, pmAtRisk: 0, writeoffRisk: 0 },
];

export default function ImpactMapWizard() {
  const [activeStep, setActiveStep] = useState('S-03a'); // S-03a, S-03b, S-03c, S-03d
  
  // State S-03a
  const [selectedFactories, setSelectedFactories] = useState<string[]>(['F1', 'F2', 'F3']);
  const [dcFilter, setDcFilter] = useState<'all'|'high'|'normal'|'low'>('all');
  
  // State S-03d
  const [rmResolutions, setRmResolutions] = useState<Record<string, string>>({ 'RM-2201': 'IUT' });
  const [overrideReason, setOverrideReason] = useState('');
  
  // State S-03c
  const [resolveWhatIf, setResolveWhatIf] = useState(false);

  // Derived S-03a
  const hasSourceChange = FACTORY_DATA.some(f => f.role !== f.newRole && selectedFactories.includes(f.id));
  const activeDCs = DC_DATA.filter(dc => {
    if (dcFilter === 'high') return dc.weeks > 6;
    if (dcFilter === 'low') return dc.weeks < 2;
    if (dcFilter === 'normal') return dc.weeks >= 2 && dc.weeks <= 6;
    return true;
  });

  // Derived S-03b
  const totalPmExposureInr = PM_DATA.reduce((acc, pm) => acc + pm.writeoff, 0);
  const rmShortfalls = RM_DATA.filter(rm => rm.needed > rm.available);
  const typeA = rmShortfalls.length === 0;

  // Render Functions for Steps
  const renderS03a = () => (
    <div className="animate-fade-in flex flex-col gap-6">
      <div className="card glass-panel flex justify-between items-center" style={{ padding: '1rem 1.5rem' }}>
        <div className="flex gap-8">
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Factories Impacted</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>{selectedFactories.length}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>IUT Sources</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 600, color: 'var(--status-success)' }}>2</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>DCs Impacted</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>{DC_DATA.length}</p>
          </div>
        </div>
        <div className="badge" style={{ background: 'var(--bg-surface)', border: '1px solid var(--brand-primary)', color: 'var(--brand-primary)', padding: '0.5rem 1rem' }}>
          National Scope
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.5rem' }}>
        <div className="card glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Factory List</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th><input type="checkbox" checked={selectedFactories.length === FACTORY_DATA.length} readOnly /></th>
                <th>Factory Name</th>
                <th>Current Role</th>
                <th>New Role</th>
                <th>Trial Status</th>
              </tr>
            </thead>
            <tbody>
              {FACTORY_DATA.map(f => {
                const isSelected = selectedFactories.includes(f.id);
                return (
                  <tr key={f.id} style={{ opacity: isSelected ? 1 : 0.4 }}>
                    <td>
                      <input 
                        type="checkbox" 
                        checked={isSelected}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedFactories([...selectedFactories, f.id]);
                          else setSelectedFactories(selectedFactories.filter(id => id !== f.id));
                        }}
                      />
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{f.name}</div>
                      {f.role !== f.newRole && isSelected && (
                        <div style={{ fontSize: '0.7rem', color: 'var(--status-danger)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <AlertTriangle size={12}/> Source Changing
                        </div>
                      )}
                    </td>
                    <td>{f.role}</td>
                    <td>{f.newRole}</td>
                    <td>{f.trial}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="card glass-panel flex flex-col gap-4">
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>DC Summary</h3>
          <div>
            <div className="segment-bar cursor-pointer">
              <div onClick={() => setDcFilter('high')} style={{ width: '33%', background: 'var(--status-warning)' }} title="High Stock (>6 weeks)"></div>
              <div onClick={() => setDcFilter('normal')} style={{ width: '33%', background: 'var(--status-success)' }} title="Normal"></div>
              <div onClick={() => setDcFilter('low')} style={{ width: '34%', background: 'var(--status-danger)' }} title="Low Stock (<2 weeks)"></div>
            </div>
            <div className="flex justify-between" style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              <span>High (1)</span>
              <span>Normal (1)</span>
              <span>Low (1)</span>
            </div>
          </div>

          <div style={{ background: '#ecfeff', padding: '0.75rem', borderRadius: '4px', borderLeft: '3px solid var(--status-info)' }}>
            <p style={{ fontSize: '0.875rem', color: 'var(--status-info)' }}>Uneven DC stock detected — phased cutover may reduce write-off. Scenario E will be generated.</p>
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {activeDCs.map(dc => (
              <div key={dc.id} style={{ padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '4px', marginBottom: '0.5rem', background: dc.weeks > 6 ? 'rgba(224, 175, 104, 0.05)' : dc.weeks < 2 ? 'rgba(247, 118, 142, 0.05)' : '' }}>
                <div className="flex justify-between items-center">
                  <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{dc.name}</span>
                  <span style={{ fontSize: '0.875rem', color: dc.weeks > 6 ? 'var(--status-warning)' : dc.weeks < 2 ? 'var(--status-danger)' : 'var(--text-muted)' }}>{dc.weeks} weeks</span>
                </div>
                {dc.flag && <div style={{ fontSize: '0.75rem', color: dc.weeks < 2 ? 'var(--status-danger)' : 'var(--status-warning)', marginTop: '4px' }}>{dc.flag}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <div className="flex justify-end mt-4">
        <button className="btn btn-primary" onClick={() => setActiveStep('S-03b')}>Confirm Scope <ArrowRight size={16}/></button>
      </div>
    </div>
  );

  const renderS03b = () => (
    <div className="animate-fade-in flex flex-col gap-6">
      <div className="card glass-panel flex justify-between items-center" style={{ padding: '1rem 1.5rem' }}>
        <div className="flex gap-8">
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>PMs Impacted</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>3</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Total PM Exposure</p>
            <p style={{ fontSize: '1.5rem', fontWeight: 600 }}>₹{totalPmExposureInr.toLocaleString()}</p>
          </div>
        </div>
        {rmShortfalls.length > 0 && (
          <div className="alert-banner danger" style={{ margin: 0, padding: '0.5rem 1rem' }}>
            <AlertOctagon size={16} /> RM shortfall on {rmShortfalls.length} materials.
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem' }}>
        <div className="card glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1rem', borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>PM Exposure</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>PM Code</th>
                <th>Exposed</th>
                <th>FG Producible</th>
                <th>Write-off</th>
              </tr>
            </thead>
            <tbody>
              {PM_DATA.map(pm => (
                <tr key={pm.id} style={{ background: pm.type === 'Regulatory Blocked' ? 'rgba(247, 118, 142, 0.05)' : pm.type === 'Common' ? 'transparent' : '' }}>
                  <td>
                    <div style={{ fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {pm.id} 
                      {pm.type === 'Regulatory Blocked' && <Lock size={12} color="var(--status-danger)" />}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{pm.desc}</div>
                    {pm.id === 'PM-8901' && <span style={{ fontSize: '0.65rem', background: 'var(--status-info)', color: '#000', padding: '2px 4px', borderRadius: '2px', marginTop: '4px', display: 'inline-block' }}>Bottleneck</span>}
                  </td>
                  <td>{pm.exposed}</td>
                  <td>{pm.producible}</td>
                  <td>₹{pm.writeoff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card glass-panel flex flex-col gap-4">
          <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>RM Coverage</h3>
          <div className="flex flex-col gap-4">
            {RM_DATA.map(rm => {
              const shortfall = Math.max(0, rm.needed - rm.available);
              const ratio = Math.min(100, (rm.available / rm.needed) * 100);
              return (
                <div key={rm.id}>
                  <div className="flex justify-between" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                    <span style={{ fontWeight: 500 }}>{rm.id}</span>
                    <span style={{ color: shortfall > 0 ? 'var(--status-danger)' : 'var(--status-success)' }}>
                      {ratio.toFixed(0)}%
                    </span>
                  </div>
                  <div className="fill-bar-container">
                    <div className="fill-bar-green" style={{ width: `${ratio}%` }}></div>
                    {shortfall > 0 && <div className="fill-bar-red" style={{ width: `${100 - ratio}%` }}></div>}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Needed: {rm.needed} | Avail: {rm.available}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      
      <div className="flex justify-end mt-4">
        {typeA ? (
          <button className="btn btn-success" onClick={() => setActiveStep('S-03c')}>No Shortfall - Next <ArrowRight size={16}/></button>
        ) : (
          <button className="btn btn-primary" onClick={() => setActiveStep('S-03d')}>RM Resolution Required <ArrowRight size={16}/></button>
        )}
      </div>
    </div>
  );

  const renderS03d = () => (
    <div className="animate-fade-in flex flex-col gap-6">
      <div className="card glass-panel" style={{ padding: '1rem 1.5rem', borderLeft: '4px solid var(--status-danger)' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--status-danger)' }}>RM Shortfall Detected</h3>
        <p style={{ color: 'var(--text-secondary)' }}>You must select a resolution path for each RM before proceeding to scenario generation.</p>
      </div>

      <div className="flex flex-col gap-4">
        {rmShortfalls.map(rm => (
          <div key={rm.id} className="card glass-panel" style={{ padding: '1.5rem' }}>
            <h4 style={{ fontSize: '1.125rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              {rm.id} — {rm.desc} <span style={{ fontSize: '0.875rem', color: 'var(--status-danger)', marginLeft: '1rem' }}>Shortfall: {rm.needed - rm.available} units</span>
            </h4>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
              {/* Option 1: IUT */}
              <div 
                className={`resolution-card ${rmResolutions[rm.id] === 'IUT' ? 'selected' : ''}`}
                onClick={() => setRmResolutions({ ...rmResolutions, [rm.id]: 'IUT' })}
              >
                <div className="badge badge-executing" style={{ position: 'absolute', top: '-10px', right: '10px' }}>Recommended</div>
                <h5 style={{ fontWeight: 600, color: 'var(--brand-primary)', marginBottom: '0.5rem' }}>IUT Transfer</h5>
                <ul style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '1rem', marginBottom: '1rem' }}>
                  <li>Source: Silvassa (800 avail)</li>
                  <li>Lead time: 4 days (Feasible)</li>
                </ul>
                <div className="flex justify-between items-center" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem' }}>Net Saving</span>
                  <span style={{ fontWeight: 600, color: 'var(--status-success)' }}>+₹35,000</span>
                </div>
              </div>

              {/* Option 2: PO */}
              <div 
                className={`resolution-card ${rmResolutions[rm.id] === 'PO' ? 'selected' : ''}`}
                onClick={() => setRmResolutions({ ...rmResolutions, [rm.id]: 'PO' })}
              >
                <h5 style={{ fontWeight: 600, marginBottom: '0.5rem' }}>Raise PO</h5>
                <ul style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', paddingLeft: '1rem', marginBottom: '1rem' }}>
                  <li>MOQ: 5000 units</li>
                  <li>Residual created: 3000 units</li>
                </ul>
                <div className="flex justify-between items-center" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem' }}>Net Financial</span>
                  <span style={{ fontWeight: 600, color: 'var(--status-danger)' }}>-₹12,000</span>
                </div>
              </div>

              {/* Option 3: Avoid */}
              <div 
                className={`resolution-card ${rmResolutions[rm.id] === 'Avoid' ? 'selected' : ''}`}
                onClick={() => setRmResolutions({ ...rmResolutions, [rm.id]: 'Avoid' })}
              >
                <h5 style={{ fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Accept Shortfall</h5>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '1.6rem' }}>
                  Baseline. No action taken. PM write-off will be realized.
                </p>
                <div className="flex justify-between items-center" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                  <span style={{ fontSize: '0.75rem' }}>Write-off</span>
                  <span style={{ fontWeight: 600, color: 'var(--text-muted)' }}>₹40,000</span>
                </div>
              </div>
            </div>

            {rmResolutions[rm.id] !== 'IUT' && (
              <div className="form-group" style={{ marginTop: '1.5rem' }}>
                <label className="form-label text-warning">Override Justification Required</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="You selected a non-recommended option. Provide reason..."
                  value={overrideReason}
                  onChange={e => setOverrideReason(e.target.value)}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-end mt-4">
        <button 
          className="btn btn-primary" 
          disabled={rmShortfalls.some(rm => rmResolutions[rm.id] !== 'IUT') && !overrideReason}
          onClick={() => setActiveStep('S-03c')}
        >
          Confirm Resolutions & Calculate FG <ArrowRight size={16}/>
        </button>
      </div>
    </div>
  );

  const renderS03c = () => (
    <div className="animate-fade-in flex flex-col gap-6">
      
      <div className="card glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
        <h3 style={{ fontSize: '1.25rem', marginBottom: '2rem' }}>Constraint Cascade Chart</h3>
        
        {/* Mock Custom Waterfall using flex */}
        <div className="flex items-end justify-center gap-2" style={{ height: '150px', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
          <div className="flex flex-col items-center justify-end h-full w-24">
            <div style={{ height: '100%', width: '100%', background: 'var(--status-success)', borderRadius: '4px 4px 0 0', opacity: 0.8 }} title="PM Producible: 17,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>PM</span>
          </div>
          <div className="flex flex-col items-center justify-end h-full w-24">
            <div style={{ height: '80%', width: '100%', background: 'var(--status-success)', borderRadius: '4px 4px 0 0', opacity: 0.8 }} title="RM Producible: 15,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>RM</span>
          </div>
          <div className="flex flex-col items-center justify-end h-full w-24">
            <div style={{ height: '70%', width: '100%', background: 'var(--status-success)', borderRadius: '4px 4px 0 0', opacity: 0.8 }} title="Shelf-life: 12,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>Shelf</span>
          </div>
          <div className="flex flex-col items-center justify-end h-full w-24">
            <div style={{ height: '90%', width: '100%', background: 'var(--status-success)', borderRadius: '4px 4px 0 0', opacity: 0.8 }} title="Demand: 16,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>Demand</span>
          </div>
          <div className="flex flex-col items-center justify-end h-full w-24">
            <div style={{ height: '40%', width: '100%', background: 'var(--status-danger)', borderRadius: '4px 4px 0 0' }} title="Capacity Constrained: 7,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: 'var(--text-muted)' }}>Capacity</span>
          </div>
          <div className="flex flex-col items-center justify-end h-full w-24" style={{ marginLeft: '1rem' }}>
            <div style={{ height: '40%', width: '100%', background: 'var(--brand-primary)', borderRadius: '4px 4px 0 0' }} title="True Producible: 7,000 cases"></div>
            <span style={{ fontSize: '0.75rem', marginTop: '0.5rem', fontWeight: 600 }}>True FG</span>
          </div>
        </div>

        <div style={{ background: 'var(--bg-surface-elevated)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'inline-block', textAlign: 'left', minWidth: '400px' }}>
          <div className="flex items-center gap-2 mb-2">
            <Target size={20} color="var(--brand-primary)" />
            <span style={{ fontWeight: 600, fontSize: '1.125rem' }}>Bottleneck: Capacity — 7,000 cases</span>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Resolving this unlocks 5,000 additional cases and reduces write-off by ₹45,000.</p>
          <button className="btn btn-secondary mt-2" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => setResolveWhatIf(!resolveWhatIf)}>
            {resolveWhatIf ? 'Remove What-If' : 'What-if I resolve this?'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        <div className="card glass-panel flex flex-col gap-2">
          <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.5rem' }}>Residual Waste Breakdown</h3>
          <div className="flex justify-between items-center" style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Current Write-off</span>
            <span style={{ fontWeight: 600, color: 'var(--status-danger)' }}>₹140,000</span>
          </div>
          {resolveWhatIf && (
            <div className="flex justify-between items-center" style={{ padding: '0.5rem', borderBottom: '1px solid var(--border-color)', background: '#f0fdf4' }}>
              <span style={{ color: 'var(--status-success)' }}>If Resolved</span>
              <span style={{ fontWeight: 600, color: 'var(--status-success)' }}>₹95,000 (▼ ₹45,000)</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <button className="btn btn-primary">Generate Scenarios <ArrowRight size={16}/></button>
      </div>

    </div>
  );

  return (
    <div className="flex flex-col" style={{ paddingBottom: '4rem' }}>
      
      <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Network Impact Map</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Analyze scope, RM coverage, and constraints.</p>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="stepper-nav">
        <div className={`stepper-step ${activeStep === 'S-03a' ? 'active' : 'completed'}`} onClick={() => setActiveStep('S-03a')}>
          {activeStep !== 'S-03a' ? <CheckCircle2 size={16}/> : <div style={{width: 8, height: 8, borderRadius: '50%', background: 'var(--brand-primary)'}}></div>}
          Impact Map
        </div>
        <ChevronRight size={16} color="var(--text-muted)" />
        <div className={`stepper-step ${activeStep === 'S-03b' ? 'active' : (['S-03c','S-03d'].includes(activeStep) ? 'completed' : '')}`} onClick={() => setActiveStep('S-03b')}>
          {['S-03c','S-03d'].includes(activeStep) ? <CheckCircle2 size={16}/> : <div style={{width: 8, height: 8, borderRadius: '50%', background: activeStep === 'S-03b' ? 'var(--brand-primary)' : 'var(--text-muted)'}}></div>}
          PM/RM Coverage
        </div>
        <ChevronRight size={16} color="var(--text-muted)" />
        <div className={`stepper-step ${activeStep === 'S-03d' ? 'active' : (activeStep === 'S-03c' ? 'completed' : '')}`} onClick={() => {if(['S-03c','S-03d'].includes(activeStep)) setActiveStep('S-03d')}}>
           {activeStep === 'S-03c' ? <CheckCircle2 size={16}/> : <div style={{width: 8, height: 8, borderRadius: '50%', background: activeStep === 'S-03d' ? 'var(--brand-primary)' : 'var(--text-muted)'}}></div>}
          RM Resolution
        </div>
        <ChevronRight size={16} color="var(--text-muted)" />
        <div className={`stepper-step ${activeStep === 'S-03c' ? 'active' : ''}`} onClick={() => {if(activeStep === 'S-03c') setActiveStep('S-03c')}}>
           <div style={{width: 8, height: 8, borderRadius: '50%', background: activeStep === 'S-03c' ? 'var(--brand-primary)' : 'var(--text-muted)'}}></div>
          Producible FG
        </div>
      </div>

      {/* Dynamic Content */}
      {activeStep === 'S-03a' && renderS03a()}
      {activeStep === 'S-03b' && renderS03b()}
      {activeStep === 'S-03d' && renderS03d()}
      {activeStep === 'S-03c' && renderS03c()}

    </div>
  );
}
