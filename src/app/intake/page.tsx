"use client";
import { useState, useEffect, useRef } from 'react';
import { 
  AlertTriangle, Info, CheckCircle2, RotateCw, Save, XCircle, Search, Calendar, RefreshCcw, AlertOctagon
} from 'lucide-react';

// Mock Data
const MOCK_SAP_DATA = [
  { code: '89010309', desc: 'Surf Excel Easy Wash 1kg', basePack: 'SURF_EXCEL_PWDR_1KG', status: 'Active' },
  { code: '89010310', desc: 'Surf Excel Easy Wash 1kg Promo', basePack: 'SURF_EXCEL_PWDR_1KG', status: 'Active' },
  { code: '89014500', desc: 'Lifebuoy Total 125g', basePack: 'LIFEBUOY_SOAP_125G', status: 'Active' },
  { code: '89014501', desc: 'Lifebuoy Total 100g', basePack: 'LIFEBUOY_SOAP_100G', status: 'Active' },
];

const FACTORIES = ['Haridwar', 'Silvassa', 'Khamgaon', 'Pune', 'Kolkata'];
const HARD_CONSTRAINTS = ['Regulatory deadline', 'Artwork readiness', 'Customer commitment', 'Board approval required'];

const CURRENT_DATE = new Date('2026-05-20T00:00:00Z');

export default function IntakePage() {
  // Main Form State
  const [formData, setFormData] = useState({
    transitionType: 'CBU to CBU',
    oldCode: '',
    newCode: '',
    basePack: '',
    targetDate: '',
    dateFlexibility: 'Fixed',
    flexibleWeeks: 1,
    oldFgSubstitutable: false,
    versionsSubstitutable: false,
    productMargin: '',
    marginInr: '',
    factories: FACTORIES, // All selected by default
    constraints: [] as string[],
    additionalNotes: '',
    artworkChange: false,
    regulatorySubmission: false,
    submissionDate: ''
  });

  // UI State
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [showDraftPrompt, setShowDraftPrompt] = useState(false);
  const [sapLoading, setSapLoading] = useState<'old' | 'new' | null>(null);
  const [sapError, setSapError] = useState<string | null>(null);
  
  // Validation State
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [proceedAnywayReason, setProceedAnywayReason] = useState('');
  
  // Search Autocomplete State
  const [oldSearch, setOldSearch] = useState('');
  const [newSearch, setNewSearch] = useState('');
  const [showOldDropdown, setShowOldDropdown] = useState(false);
  const [showNewDropdown, setShowNewDropdown] = useState(false);
  const [selectedOldObj, setSelectedOldObj] = useState<any>(null);
  const [selectedNewObj, setSelectedNewObj] = useState<any>(null);

  // Initialize & Load Draft
  useEffect(() => {
    const draft = localStorage.getItem('intake_draft');
    if (draft) {
      setShowDraftPrompt(true);
    }
  }, []);

  const handleResumeDraft = () => {
    const draft = localStorage.getItem('intake_draft');
    if (draft) {
      setFormData(JSON.parse(draft));
      setLastSaved(new Date().toLocaleTimeString());
    }
    setShowDraftPrompt(false);
  };

  const handleDiscardDraft = () => {
    if (confirm("Are you sure you want to discard your saved draft?")) {
      localStorage.removeItem('intake_draft');
      setShowDraftPrompt(false);
    }
  };

  // Auto-save logic
  useEffect(() => {
    if (!showDraftPrompt) {
      const timer = setTimeout(() => {
        localStorage.setItem('intake_draft', JSON.stringify(formData));
        setLastSaved(new Date().toLocaleTimeString());
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [formData, showDraftPrompt]);

  const updateField = (field: string, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      
      // Conditional Logic
      if (field === 'transitionType' && value === 'Renovation') {
        updated.versionsSubstitutable = false;
      }
      return updated;
    });
  };

  const toggleFactory = (factory: string) => {
    setFormData(prev => ({
      ...prev,
      factories: prev.factories.includes(factory) 
        ? prev.factories.filter(f => f !== factory)
        : [...prev.factories, factory]
    }));
  };

  const toggleConstraint = (constraint: string) => {
    setFormData(prev => ({
      ...prev,
      constraints: prev.constraints.includes(constraint) 
        ? prev.constraints.filter(c => c !== constraint)
        : [...prev.constraints, constraint]
    }));
  };

  // SAP Simulation
  const simulateSapFetch = (type: 'old' | 'new', codeStr: string) => {
    if (codeStr === 'fail' || codeStr === 'FAIL') {
      setSapError(`SAP Connection Failed at ${new Date().toLocaleTimeString()}`);
      return;
    }
    setSapError(null);
    setSapLoading(type);
    
    setTimeout(() => {
      setSapLoading(null);
      const match = MOCK_SAP_DATA.find(item => item.code.includes(codeStr) || item.desc.toLowerCase().includes(codeStr.toLowerCase()));
      
      if (type === 'old') {
        if (match) {
          setSelectedOldObj(match);
          setOldSearch(`${match.code} - ${match.desc}`);
          updateField('oldCode', match.code);
          updateField('basePack', match.basePack);
        }
        setShowOldDropdown(false);
      } else {
        if (match) {
          setSelectedNewObj(match);
          setNewSearch(`${match.code} - ${match.desc}`);
          updateField('newCode', match.code);
          if (!formData.basePack) updateField('basePack', match.basePack);
        }
        setShowNewDropdown(false);
      }

      // Check duplicate transition mock condition
      if (match && ((formData.oldCode === '89010309' && match.code === '89010310') || 
          (type === 'old' && match.code === '89010309' && formData.newCode === '89010310'))) {
        setDuplicateWarning(true);
      } else {
        setDuplicateWarning(false);
      }

    }, 800);
  };

  // Validations
  const isTargetDatePast = formData.targetDate ? new Date(formData.targetDate) < CURRENT_DATE : false;
  const isTargetDateWithin7Days = formData.targetDate ? 
    (new Date(formData.targetDate).getTime() - CURRENT_DATE.getTime()) / (1000 * 3600 * 24) <= 7 && !isTargetDatePast : false;
  
  const isBasePackMismatch = selectedOldObj && selectedNewObj && selectedOldObj.basePack !== selectedNewObj.basePack;
  const isOldNewSame = formData.oldCode && formData.newCode && formData.oldCode === formData.newCode;

  const isFormValid = () => {
    if (!formData.oldCode || !formData.newCode || isOldNewSame || !formData.targetDate || isTargetDatePast) return false;
    if (formData.factories.length === 0) return false;
    if (duplicateWarning && !proceedAnywayReason) return false;
    if (formData.transitionType === 'Renovation' && formData.regulatorySubmission && !formData.submissionDate) return false;
    return true;
  };

  return (
    <div className="flex flex-col gap-6 animate-fade-in" style={{ paddingBottom: '4rem' }}>
      
      <div className="flex items-center justify-between">
        <div>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Transition Intake</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Initiate a new product transition</p>
        </div>
      </div>

      {showDraftPrompt && (
        <div className="alert-banner info">
          <Info size={18} />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 500, marginBottom: '0.25rem' }}>Draft Recovered</p>
            <p style={{ color: 'var(--text-secondary)' }}>We found an unsaved draft from a previous session.</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary" onClick={handleDiscardDraft} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Discard</button>
            <button className="btn btn-primary" onClick={handleResumeDraft} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>Resume Draft</button>
          </div>
        </div>
      )}

      {sapError && (
        <div className="alert-banner danger">
          <XCircle size={18} />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 500 }}>{sapError}</p>
          </div>
          <button className="btn btn-secondary" onClick={() => simulateSapFetch('old', oldSearch)} style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}>
            <RotateCw size={14} /> Retry Connection
          </button>
        </div>
      )}

      {/* Section 1: Transition Identity */}
      <div className="card glass-panel" style={{ padding: 0, overflow: 'visible' }}>
        <div className="form-section">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'var(--brand-primary)', color: 'white', borderRadius: '50%', fontSize: '0.875rem', fontWeight: 600 }}>1</span>
            Transition Identity
          </h2>

          <div className="form-group">
            <label className="form-label">Transition Type</label>
            <div className="radio-group">
              {['CBU to CBU', 'Planning Version Change', 'Renovation'].map(type => (
                <label key={type} className="radio-label">
                  <input 
                    type="radio" 
                    name="transitionType" 
                    className="radio-input" 
                    checked={formData.transitionType === type}
                    onChange={() => updateField('transitionType', type)}
                  />
                  {type}
                </label>
              ))}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="form-group autocomplete-container">
              <label className="form-label">Old Planning Code <span className="text-danger">*</span></label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Search SAP..." 
                  value={oldSearch}
                  style={{ paddingLeft: '2.25rem' }}
                  onChange={e => {
                    setOldSearch(e.target.value);
                    setShowOldDropdown(true);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') simulateSapFetch('old', oldSearch);
                  }}
                />
                {sapLoading === 'old' && <RefreshCcw size={16} className="text-muted" style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', animation: 'spin 1s linear infinite' }} />}
              </div>
              {showOldDropdown && oldSearch.length > 1 && (
                <div className="autocomplete-dropdown">
                  {MOCK_SAP_DATA.map(item => (
                    <div key={item.code} className="autocomplete-item" onClick={() => { simulateSapFetch('old', item.code); }}>
                      <div style={{ fontWeight: 500 }}>{item.code}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.desc} • {item.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group autocomplete-container">
              <label className="form-label">New Planning Code <span className="text-danger">*</span></label>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Search SAP..." 
                  value={newSearch}
                  style={{ paddingLeft: '2.25rem', borderColor: isOldNewSame ? 'var(--status-danger)' : '' }}
                  onChange={e => {
                    setNewSearch(e.target.value);
                    setShowNewDropdown(true);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') simulateSapFetch('new', newSearch);
                  }}
                />
                {sapLoading === 'new' && <RefreshCcw size={16} className="text-muted" style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', animation: 'spin 1s linear infinite' }} />}
              </div>
              {isOldNewSame && <span style={{ fontSize: '0.75rem', color: 'var(--status-danger)', marginTop: '0.25rem' }}>New Planning Code cannot be the same as Old Planning Code.</span>}
              {showNewDropdown && newSearch.length > 1 && (
                <div className="autocomplete-dropdown">
                  {MOCK_SAP_DATA.map(item => (
                    <div key={item.code} className="autocomplete-item" onClick={() => { simulateSapFetch('new', item.code); }}>
                      <div style={{ fontWeight: 500 }}>{item.code}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.desc} • {item.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {isBasePackMismatch && (
            <div className="alert-banner warning" style={{ marginBottom: '1.25rem' }}>
              <AlertTriangle size={18} />
              <div>
                <p style={{ fontWeight: 500 }}>Base Pack Mismatch</p>
                <p style={{ color: 'var(--text-secondary)' }}>The selected old code ({selectedOldObj.basePack}) and new code ({selectedNewObj.basePack}) belong to different base packs.</p>
              </div>
            </div>
          )}

          <div className="form-group" style={{ maxWidth: '50%' }}>
            <label className="form-label">Base Pack / Mother Code</label>
            <input 
              type="text" 
              className="form-input" 
              value={formData.basePack} 
              onChange={e => updateField('basePack', e.target.value)}
              placeholder="Auto-populated from SAP"
              disabled={!!(selectedOldObj && selectedNewObj && !isBasePackMismatch)} // Editable if ambiguous
            />
            {isBasePackMismatch && <span style={{ fontSize: '0.75rem', color: 'var(--status-warning)' }}>SAP data ambiguous. Please manually correct the base pack if needed.</span>}
          </div>
        </div>

        {/* Section 2: Transition Parameters */}
        <div className="form-section">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'var(--brand-primary)', color: 'white', borderRadius: '50%', fontSize: '0.875rem', fontWeight: 600 }}>2</span>
            Transition Parameters
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">
                Target Transition Date <span className="text-danger">*</span>
                <span title="Earliest Feasible Date: Calculated based on RMPM lead times and factory frozen horizon." style={{ cursor: 'help', color: 'var(--brand-secondary)' }}><Info size={14}/></span>
              </label>
              <div style={{ position: 'relative' }}>
                <Calendar size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input 
                  type="date" 
                  className="form-input" 
                  style={{ paddingLeft: '2.25rem', borderColor: isTargetDatePast ? 'var(--status-danger)' : isTargetDateWithin7Days ? 'var(--status-warning)' : '' }}
                  value={formData.targetDate}
                  onChange={e => updateField('targetDate', e.target.value)}
                />
              </div>
              {isTargetDatePast && <span style={{ fontSize: '0.75rem', color: 'var(--status-danger)', marginTop: '0.25rem' }}>Past dates are not allowed.</span>}
              {isTargetDateWithin7Days && <span style={{ fontSize: '0.75rem', color: 'var(--status-warning)', marginTop: '0.25rem' }}>Warning: Target date is within the frozen horizon (7 days).</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Date Flexibility</label>
              <div className="radio-group" style={{ height: '40px' }}>
                <label className="radio-label">
                  <input type="radio" className="radio-input" checked={formData.dateFlexibility === 'Fixed'} onChange={() => updateField('dateFlexibility', 'Fixed')} /> Fixed
                </label>
                <label className="radio-label">
                  <input type="radio" className="radio-input" checked={formData.dateFlexibility === 'Flexible'} onChange={() => updateField('dateFlexibility', 'Flexible')} /> Flexible
                </label>
              </div>
              {formData.dateFlexibility === 'Flexible' && (
                <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>Window (weeks):</span>
                  <input type="number" min="1" max="8" className="form-input" style={{ width: '80px', padding: '0.25rem 0.5rem' }} value={formData.flexibleWeeks} onChange={e => updateField('flexibleWeeks', parseInt(e.target.value) || 1)} />
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginTop: '0.5rem' }}>
            <div className="form-group">
              <label className="form-label">Old FG Substitutable After Transition?</label>
              <label className="toggle-switch">
                <input type="checkbox" checked={formData.oldFgSubstitutable} onChange={e => updateField('oldFgSubstitutable', e.target.checked)} />
                <span className="toggle-slider"></span>
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Old/New Versions Substitutable?</label>
              <label className="toggle-switch">
                <input 
                  type="checkbox" 
                  checked={formData.versionsSubstitutable} 
                  disabled={formData.transitionType === 'Renovation'}
                  onChange={e => updateField('versionsSubstitutable', e.target.checked)} 
                />
                <span className="toggle-slider"></span>
              </label>
              {formData.transitionType === 'Renovation' && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Locked to No for Renovations.</span>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div className="form-group">
              <label className="form-label">Product Margin</label>
              <div className="flex gap-2">
                <select className="form-select" value={formData.productMargin} onChange={e => updateField('productMargin', e.target.value)}>
                  <option value="">Category Average (Default)</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <input type="number" className="form-input" placeholder="INR/unit (opt)" value={formData.marginInr} onChange={e => updateField('marginInr', e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Factories in Scope <span className="text-danger">*</span></label>
              <div className="flex" style={{ flexWrap: 'wrap', gap: '0.5rem' }}>
                {FACTORIES.map(factory => {
                  const isSelected = formData.factories.includes(factory);
                  return (
                    <div 
                      key={factory} 
                      className={`filter-chip ${isSelected ? 'active' : ''}`}
                      onClick={() => toggleFactory(factory)}
                      style={{ padding: '0.25rem 0.75rem', fontSize: '0.75rem' }}
                    >
                      {factory}
                    </div>
                  );
                })}
              </div>
              {formData.factories.length === 0 && <span style={{ fontSize: '0.75rem', color: 'var(--status-danger)' }}>At least one factory must be selected.</span>}
            </div>
          </div>
        </div>

        {/* Section 3: Constraints and Business Rules */}
        <div className="form-section">
          <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'var(--brand-primary)', color: 'white', borderRadius: '50%', fontSize: '0.875rem', fontWeight: 600 }}>3</span>
            Constraints and Business Rules
          </h2>

          <div className="form-group">
            <label className="form-label">Hard Constraints</label>
            <div className="flex" style={{ flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
              {HARD_CONSTRAINTS.map(constraint => {
                const isSelected = formData.constraints.includes(constraint);
                return (
                  <div 
                    key={constraint} 
                    className={`filter-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => toggleConstraint(constraint)}
                    style={{ borderColor: isSelected ? 'var(--status-warning)' : '', background: isSelected ? 'rgba(224, 175, 104, 0.2)' : '', color: isSelected ? 'var(--status-warning)' : '' }}
                  >
                    {constraint}
                  </div>
                );
              })}
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Selected constraints will be surfaced as warning flags in scenarios.</p>
          </div>

          <div className="form-group">
            <label className="form-label">Additional Notes</label>
            <textarea 
              className="form-textarea" 
              placeholder="Any other business context..."
              value={formData.additionalNotes}
              onChange={e => {
                if (e.target.value.length <= 500) updateField('additionalNotes', e.target.value);
              }}
            />
            <div style={{ textAlign: 'right', fontSize: '0.75rem', color: formData.additionalNotes.length === 500 ? 'var(--status-danger)' : 'var(--text-muted)' }}>
              {formData.additionalNotes.length}/500
            </div>
          </div>
        </div>

        {/* Section 4: Renovation Details */}
        {formData.transitionType === 'Renovation' && (
          <div className="form-section animate-fade-in" style={{ background: 'var(--bg-surface-elevated)' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'var(--brand-primary)', color: 'white', borderRadius: '50%', fontSize: '0.875rem', fontWeight: 600 }}>4</span>
              Renovation Details
            </h2>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">New BOM Material Count</label>
                <input type="text" className="form-input" value="14 materials" disabled />
              </div>

              <div className="form-group">
                <label className="form-label">Artwork Change Required?</label>
                <label className="toggle-switch">
                  <input type="checkbox" checked={formData.artworkChange} onChange={e => updateField('artworkChange', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="form-group">
                <label className="form-label">Regulatory Submission Required?</label>
                <label className="toggle-switch">
                  <input type="checkbox" checked={formData.regulatorySubmission} onChange={e => updateField('regulatorySubmission', e.target.checked)} />
                  <span className="toggle-slider"></span>
                </label>
              </div>

              {formData.regulatorySubmission && (
                <div className="form-group animate-fade-in">
                  <label className="form-label">Submission Date <span className="text-danger">*</span></label>
                  <input 
                    type="date" 
                    className="form-input" 
                    value={formData.submissionDate}
                    onChange={e => updateField('submissionDate', e.target.value)}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Duplicate Warning Override */}
        {duplicateWarning && (
          <div className="form-section" style={{ background: 'rgba(247, 118, 142, 0.05)', borderTop: '2px solid var(--status-danger)' }}>
            <div className="flex items-start gap-3">
              <AlertOctagon size={24} color="var(--status-danger)" />
              <div style={{ flex: 1 }}>
                <h3 style={{ color: 'var(--status-danger)', fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>Active Transition Detected</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                  An active transition already exists for {formData.oldCode} ➔ {formData.newCode}. 
                  <a href="#" style={{ color: 'var(--brand-primary)', marginLeft: '0.5rem', textDecoration: 'underline' }}>View Existing TXN-3092</a>
                </p>
                
                <div className="form-group">
                  <label className="form-label">Reason to Proceed Anyway <span className="text-danger">*</span></label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="Provide justification to bypass duplicate check..."
                    value={proceedAnywayReason}
                    onChange={e => setProceedAnywayReason(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Actions */}
        <div className="form-section flex justify-between items-center" style={{ background: 'var(--bg-surface-elevated)', borderRadius: '0 0 var(--radius-lg) var(--radius-lg)' }}>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {lastSaved ? `Draft auto-saved at ${lastSaved}` : 'Editing new transition...'}
          </div>
          <div className="flex gap-4">
            <button className="btn btn-secondary" onClick={() => alert('Draft saved manually!')}>
              <Save size={18} /> Save Draft
            </button>
            <button className="btn btn-primary" disabled={!isFormValid()} onClick={() => alert('Impact Assessment Started!')}>
              Run Impact Assessment
            </button>
          </div>
        </div>

      </div>

      {/* Auto-save Corner Banner */}
      {lastSaved && !showDraftPrompt && (
        <div className="autosave-banner">
          <CheckCircle2 size={16} color="var(--status-success)" />
          <span>Draft saved</span>
        </div>
      )}
    </div>
  );
}
