export const PRO_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

  :root {
    --bg:       #f0f2f7;
    --white:    #ffffff;
    --surface:  #f8f9fc;
    --border:   #e4e7ef;
    --border2:  #d0d5e8;
    --accent:   #3b5bdb;
    --accent-h: #2f4ac4;
    --accent-s: #eef1fd;
    --text:     #1a1d2e;
    --sub:      #5c6280;
    --muted:    #9da3be;
    --success:  #12b886;
    --success-s:#e6faf4;
    --warn:     #f59f00;
    --warn-s:   #fff9e6;
    --danger:   #f03e3e;
    --danger-s: #fff0f0;
    --info:     #1c7ed6;
    --info-s:   #e8f4fd;
    --radius:   12px;
    --radius-sm:8px;
    --shadow:   0 1px 3px rgba(26,29,46,0.08), 0 4px 16px rgba(26,29,46,0.06);
    --shadow-sm:0 1px 2px rgba(26,29,46,0.06);
  }

  /* ── Base ── */
  .pro * { font-family: 'Plus Jakarta Sans', sans-serif !important; box-sizing: border-box; }
  .pro { background: var(--bg); min-height: 100vh; padding: 28px 24px; }

  /* ── Page Header ── */
  .pro-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 28px; gap: 16px; flex-wrap: wrap; }
  .pro-eyebrow { font-size: 11px; font-weight: 700; letter-spacing: 2px; text-transform: uppercase; color: var(--accent); margin-bottom: 4px; }
  .pro-title { font-size: 24px; font-weight: 800; color: var(--text); margin: 0; line-height: 1.2; }
  .pro-subtitle { font-size: 13px; color: var(--sub); margin-top: 3px; }

  /* ── Buttons ── */
  .btn-primary { display: inline-flex; align-items: center; gap: 7px; background: var(--accent); color: #fff; border: none; padding: 9px 18px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.18s; text-decoration: none; white-space: nowrap; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .btn-primary:hover { background: var(--accent-h); color: #fff; box-shadow: 0 4px 12px rgba(59,91,219,0.3); transform: translateY(-1px); }
  .btn-secondary { display: inline-flex; align-items: center; gap: 7px; background: var(--white); color: var(--sub); border: 1px solid var(--border2); padding: 9px 18px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.18s; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .btn-secondary:hover { border-color: var(--accent); color: var(--accent); background: var(--accent-s); }
  .btn-ghost { display: inline-flex; align-items: center; gap: 7px; background: transparent; color: var(--sub); border: 1px solid var(--border); padding: 8px 16px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 500; cursor: pointer; transition: all 0.18s; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .btn-ghost:hover { color: var(--text); border-color: var(--border2); background: var(--surface); }

  /* ── Stat Pills ── */
  .pro-stats { display: flex; gap: 10px; margin-bottom: 20px; flex-wrap: wrap; }
  .stat-chip { background: var(--white); border: 1px solid var(--border); border-radius: 100px; padding: 6px 14px; font-size: 12px; color: var(--sub); display: flex; align-items: center; gap: 5px; box-shadow: var(--shadow-sm); }
  .stat-chip strong { color: var(--text); font-weight: 700; }

  /* ── Search ── */
  .pro-search-bar { display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }
  .pro-input-wrap { position: relative; flex: 1; min-width: 200px; max-width: 360px; }
  .pro-input-wrap .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 13px; pointer-events: none; }
  .pro-search-input { width: 100%; background: var(--white); border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text); padding: 9px 12px 9px 36px; font-size: 13px; outline: none; transition: all 0.18s; box-shadow: var(--shadow-sm); font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .pro-search-input::placeholder { color: var(--muted); }
  .pro-search-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(59,91,219,0.1); }

  /* ── Card / Table container ── */
  .pro-card { background: var(--white); border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow); }
  .pro-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .pro-table thead { background: var(--surface); border-bottom: 2px solid var(--border); }
  .pro-table thead th { padding: 11px 16px; text-align: left; font-weight: 700; color: var(--sub); font-size: 11px; letter-spacing: 0.7px; text-transform: uppercase; white-space: nowrap; }
  .pro-table tbody tr { border-bottom: 1px solid var(--border); transition: background 0.12s; }
  .pro-table tbody tr:last-child { border-bottom: none; }
  .pro-table tbody tr:hover { background: #f5f7ff; }
  .pro-table td { padding: 13px 16px; color: var(--text); vertical-align: middle; }

  /* ── Avatar ── */
  .pro-avatar { width: 34px; height: 34px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; font-weight: 800; font-size: 12px; color: #fff; margin-right: 10px; flex-shrink: 0; }
  .pro-name-cell { display: flex; align-items: center; }
  .pro-name { font-weight: 700; color: var(--text); font-size: 13px; }
  .pro-name-sub { font-size: 11px; color: var(--muted); margin-top: 1px; }

  /* ── ID badge ── */
  .id-tag { font-size: 11px; background: var(--accent-s); color: var(--accent); border: 1px solid #c5cff7; padding: 2px 8px; border-radius: 5px; font-weight: 600; letter-spacing: 0.3px; }

  /* ── Status badges ── */
  .badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 100px; font-size: 11px; font-weight: 700; letter-spacing: 0.2px; }
  .badge::before { content: ''; width: 5px; height: 5px; border-radius: 50%; }
  .badge-success { background: var(--success-s); color: #0c9e74; border: 1px solid #b2eed9; }
  .badge-success::before { background: var(--success); }
  .badge-warn { background: var(--warn-s); color: #c98300; border: 1px solid #ffdea0; }
  .badge-warn::before { background: var(--warn); }
  .badge-danger { background: var(--danger-s); color: #c92a2a; border: 1px solid #ffcfcf; }
  .badge-danger::before { background: var(--danger); }
  .badge-info { background: var(--info-s); color: #1864ab; border: 1px solid #b8d9f5; }
  .badge-info::before { background: var(--info); }
  .badge-neutral { background: var(--surface); color: var(--sub); border: 1px solid var(--border2); }
  .badge-neutral::before { background: var(--muted); }

  /* ── Action buttons ── */
  .pro-actions { display: flex; gap: 5px; }
  .btn-act { width: 30px; height: 30px; border-radius: 7px; border: 1px solid transparent; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 12px; transition: all 0.15s; text-decoration: none; }
  .btn-act.view { background: var(--info-s); color: var(--info); border-color: #b8d9f5; }
  .btn-act.view:hover { background: #d0eaf9; }
  .btn-act.edit { background: var(--warn-s); color: var(--warn); border-color: #ffdea0; }
  .btn-act.edit:hover { background: #fff0c0; }
  .btn-act.del { background: var(--danger-s); color: var(--danger); border-color: #ffcfcf; }
  .btn-act.del:hover { background: #ffe4e4; }
  .btn-act.pay { background: var(--success-s); color: var(--success); border-color: #b2eed9; }
  .btn-act.pay:hover { background: #c5f5e5; }

  /* ── Table footer / pagination ── */
  .pro-footer { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-top: 1px solid var(--border); flex-wrap: wrap; gap: 10px; background: var(--surface); }
  .pro-count { font-size: 12px; color: var(--sub); }
  .pro-pages { display: flex; gap: 3px; }
  .pg-btn { min-width: 30px; height: 30px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--border2); background: var(--white); color: var(--sub); font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.15s; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .pg-btn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); background: var(--accent-s); }
  .pg-btn.active { background: var(--accent); border-color: var(--accent); color: #fff; }
  .pg-btn:disabled { opacity: 0.35; cursor: not-allowed; }

  /* ── Empty state ── */
  .pro-empty { padding: 56px 0; text-align: center; color: var(--muted); }
  .pro-empty svg { font-size: 38px; opacity: 0.25; display: block; margin: 0 auto 12px; }
  .pro-empty p { margin: 0; font-size: 13px; }

  /* ── Modal ── */
  .pro-overlay { position: fixed; inset: 0; background: rgba(15,17,35,0.45); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 16px; backdrop-filter: blur(3px); }
  .pro-modal { background: var(--white); border: 1px solid var(--border); border-radius: var(--radius); width: 100%; max-width: 580px; max-height: 92vh; overflow-y: auto; box-shadow: 0 20px 60px rgba(15,17,35,0.2); }
  .pro-modal.lg { max-width: 700px; }
  .pro-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 18px 22px; border-bottom: 1px solid var(--border); }
  .pro-modal-title { font-size: 16px; font-weight: 800; color: var(--text); margin: 0; }
  .pro-modal-close { background: var(--surface); border: 1px solid var(--border); color: var(--sub); width: 28px; height: 28px; border-radius: 7px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 16px; line-height: 1; transition: all 0.15s; }
  .pro-modal-close:hover { background: var(--danger-s); color: var(--danger); border-color: #ffcfcf; }
  .pro-modal-body { padding: 22px; }
  .pro-modal-footer { padding: 14px 22px; border-top: 1px solid var(--border); display: flex; justify-content: flex-end; gap: 8px; background: var(--surface); border-radius: 0 0 var(--radius) var(--radius); }

  /* ── Form ── */
  .pro-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .pro-grid .full { grid-column: 1 / -1; }
  .pro-field label { display: block; font-size: 11px; font-weight: 700; color: var(--sub); text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 5px; }
  .pro-field label span.req { color: var(--danger); }
  .pro-input { width: 100%; background: var(--white); border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text); padding: 8px 11px; font-size: 13px; outline: none; transition: all 0.18s; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .pro-input::placeholder { color: var(--muted); }
  .pro-input:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(59,91,219,0.1); }
  .pro-select { width: 100%; background: var(--white); border: 1px solid var(--border2); border-radius: var(--radius-sm); color: var(--text); padding: 8px 11px; font-size: 13px; outline: none; cursor: pointer; transition: all 0.18s; font-family: 'Plus Jakarta Sans', sans-serif !important; appearance: none; background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%239da3be' d='M6 8L1 3h10z'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 10px center; padding-right: 28px; }
  .pro-select:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(59,91,219,0.1); }
  .pro-hint { font-size: 11px; color: var(--muted); margin-top: 4px; }

  /* ── Info table (StudentView detail rows) ── */
  .info-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .info-table tr { border-bottom: 1px solid var(--border); }
  .info-table tr:last-child { border-bottom: none; }
  .info-table td { padding: 11px 16px; }
  .info-table .info-label { width: 36%; font-weight: 700; color: var(--sub); font-size: 12px; text-transform: uppercase; letter-spacing: 0.4px; background: var(--surface); }
  .info-table .info-value { color: var(--text); font-weight: 500; }

  /* ── Section header inside card ── */
  .card-section-header { padding: 14px 18px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; }
  .card-section-title { font-size: 13px; font-weight: 800; color: var(--text); text-transform: uppercase; letter-spacing: 0.5px; }
  .card-section-sub { font-size: 12px; color: var(--sub); }

  /* ── Loading ── */
  .pro-loading { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 50vh; gap: 12px; }
  .pro-spinner { width: 32px; height: 32px; border: 2.5px solid var(--border2); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.75s linear infinite; }
  .pro-loading p { font-size: 13px; color: var(--sub); margin: 0; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Fee amounts ── */
  .fee-total { color: var(--text); font-weight: 700; }
  .fee-paid-text { color: var(--success); font-weight: 700; }
  .fee-pending-text { color: var(--danger); font-weight: 700; }

  /* ── Radio group ── */
  .radio-group { display: flex; gap: 6px; flex-wrap: wrap; }
  .radio-option input[type=radio] { display: none; }
  .radio-option label { display: inline-flex; align-items: center; gap: 5px; background: var(--white); border: 1px solid var(--border2); border-radius: 100px; padding: 6px 14px; font-size: 12px; font-weight: 600; color: var(--sub); cursor: pointer; transition: all 0.15s; }
  .radio-option input[type=radio]:checked + label { background: var(--accent-s); border-color: #aab4f0; color: var(--accent); }

  /* ── Download buttons ── */
  .btn-dl { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: var(--radius-sm); font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.15s; border: 1px solid; font-family: 'Plus Jakarta Sans', sans-serif !important; }
  .btn-dl.receipt { background: var(--danger-s); color: var(--danger); border-color: #ffcfcf; }
  .btn-dl.receipt:hover { background: #ffe4e4; }
  .btn-dl.cert { background: var(--warn-s); color: #c98300; border-color: #ffdea0; }
  .btn-dl.cert:hover { background: #fff0c0; }
  .btn-dl:disabled { opacity: 0.5; cursor: not-allowed; }

  /* ── Inline payment info ── */
  .pay-info { font-size: 11px; color: var(--sub); margin-top: 2px; }

  @media (max-width: 640px) {
    .pro { padding: 16px 12px; }
    .pro-grid { grid-template-columns: 1fr; }
    .pro-grid .full { grid-column: auto; }
    .pro-header { flex-direction: column; }
  }
`;