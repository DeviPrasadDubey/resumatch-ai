import { NavLink } from 'react-router-dom';
import { useUIStore } from '../../store/uiStore.js';

/* ─── Design tokens (gold palette replaces cyan) ──────────────────────────── */
const C = {
  gold:       '#F5C842',
  goldDim10:  '#F5C84210',
  goldDim15:  '#F5C84215',
  goldDim25:  '#F5C84225',
  goldDim30:  '#F5C84230',
  goldDeep:   '#E8A020',
  ink:        '#0D0D0D',
  surface:    '#111111',
  border:     '#1E1E1E',
  textMuted:  '#888888',
  textBase:   '#CCCCCC',
};

/* ─── Inline style blocks ─────────────────────────────────────────────────── */
const styles = {
  header: {
    display:         'flex',
    alignItems:      'center',
    justifyContent:  'space-between',
    padding:         '0 24px',
    height:          '60px',
    background:      C.surface,
    borderBottom:    `1px solid ${C.border}`,
    position:        'sticky',
    top:             0,
    zIndex:          100,
  },

  left: {
    display:    'flex',
    alignItems: 'center',
    gap:        '12px',
  },

  menuBtn: {
    background:   'transparent',
    border:       'none',
    color:        C.textMuted,
    fontSize:     '18px',
    cursor:       'pointer',
    padding:      '6px 8px',
    borderRadius: '6px',
    lineHeight:   1,
    transition:   'color 0.2s',
  },

  brand: {
    display:        'flex',
    alignItems:     'center',
    gap:            '8px',
    textDecoration: 'none',
    fontSize:       '18px',
    fontWeight:     700,
    color:          C.textBase,
    letterSpacing:  '-0.3px',
  },

  logoIcon: {
    display:        'flex',
    alignItems:     'center',
    justifyContent: 'center',
    width:          '32px',
    height:         '32px',
    borderRadius:   '8px',
    background:     `linear-gradient(135deg, ${C.gold}, ${C.goldDeep})`,
    fontSize:       '16px',
    color:          C.ink,
    fontWeight:     900,
    flexShrink:     0,
    boxShadow:      `0 0 12px ${C.goldDim30}`,
  },

  accent: {
    color: C.gold,
  },

  nav: {
    display:    'flex',
    alignItems: 'center',
    gap:        '4px',
  },

  // Applied to <NavLink> — base state
  navLink: {
    textDecoration: 'none',
    color:          C.textMuted,
    fontSize:       '14px',
    fontWeight:     500,
    padding:        '6px 12px',
    borderRadius:   '6px',
    border:         '1px solid transparent',
    transition:     'all 0.18s ease',
  },

  // Returned by NavLink's className fn when route is active
  navLinkActive: {
    color:      C.gold,
    background: C.goldDim10,
    border:     `1px solid ${C.goldDim25}`,
  },

  right: {
    display:    'flex',
    alignItems: 'center',
    gap:        '12px',
  },

  tryFreeBtn: {
    background:     C.gold,
    color:          C.ink,
    border:         'none',
    borderRadius:   '7px',
    padding:        '7px 16px',
    fontSize:       '13px',
    fontWeight:     700,
    cursor:         'pointer',
    letterSpacing:  '0.2px',
    transition:     'opacity 0.18s, box-shadow 0.18s',
    textDecoration: 'none',
    display:        'inline-flex',
    alignItems:     'center',
    boxShadow:      `0 0 0 0 ${C.goldDim30}`,
  },
};

/* ─── Component ───────────────────────────────────────────────────────────── */

/**
 * Top navigation bar — gold palette (#F5C842 / #E8A020).
 */
export default function Navbar() {
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);

  /** Return merged style for a NavLink based on its active state. */
  const navLinkStyle = ({ isActive }) =>
    isActive
      ? { ...styles.navLink, ...styles.navLinkActive }
      : styles.navLink;

  return (
    <header style={styles.header}>
      {/* ── Left ── */}
      <div style={styles.left}>
        <button
          type="button"
          style={styles.menuBtn}
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          onMouseEnter={(e) => (e.currentTarget.style.color = C.gold)}
          onMouseLeave={(e) => (e.currentTarget.style.color = C.textMuted)}
        >
          ☰
        </button>

        <NavLink to="/" style={styles.brand} end>
          {/* Logo diamond with gold gradient */}
          <span style={styles.logoIcon} aria-hidden="true">◆</span>
          ResuMatch&nbsp;<span style={styles.accent}>AI</span>
        </NavLink>
      </div>

      {/* ── Centre nav ── */}
      <nav style={styles.nav} aria-label="Main navigation">
        <NavLink to="/analyzer" style={navLinkStyle}>
          Analyzer
        </NavLink>
        <NavLink to="/dashboard" style={navLinkStyle}>
          Dashboard
        </NavLink>
        <NavLink to="/report" style={navLinkStyle}>
          Report
        </NavLink>
      </nav>

      {/* ── Right ── */}
      <div style={styles.right}>
        <NavLink
          to="/analyzer"
          style={styles.tryFreeBtn}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = '0.88';
            e.currentTarget.style.boxShadow = `0 0 16px ${C.goldDim30}`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '1';
            e.currentTarget.style.boxShadow = `0 0 0 0 ${C.goldDim30}`;
          }}
        >
          Try Free
        </NavLink>
      </div>
    </header>
  );
}
