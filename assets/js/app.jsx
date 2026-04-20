const { useState, useEffect, useCallback, useRef } = React;

// ── CONFIG ──
const API = 'api/sneakers.php';

// ── UTILS ──
function api(action, params = {}) {
  const qs = new URLSearchParams({ action, ...params }).toString();
  return fetch(`${API}?${qs}`).then(r => r.json());
}

function apiPost(action, body) {
  return fetch(`${API}?action=${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(r => r.json());
}

function apiDelete(id) {
  return fetch(`${API}?id=${id}`, { method: 'DELETE' }).then(r => r.json());
}

function stockClass(n) {
  if (n === 0) return 'stock-empty';
  if (n < 5) return 'stock-low';
  return 'stock-ok';
}

// ── TOAST ──
function Toast({ msg, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, []);
  return <div className="toast">{msg}</div>;
}

// ── STATS BAR ──
function StatsBar({ stats }) {
  if (!stats) return null;
  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-label">Modèles</div>
        <div className="stat-value">{stats.total_modeles}</div>
        <div className="stat-sub">références actives</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Stock total</div>
        <div className="stat-value">{Number(stats.total_stock).toLocaleString('fr')}</div>
        <div className="stat-sub">unités en stock</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Marques</div>
        <div className="stat-value">{stats.marques}</div>
        <div className="stat-sub">marques différentes</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Prix moyen</div>
        <div className="stat-value">{stats.prix_moyen}€</div>
        <div className="stat-sub">sur tous les modèles</div>
      </div>
    </div>
  );
}

// ── SIDEBAR ──
function Sidebar({ stats, activeMarque, setActiveMarque, prixMax, setPrixMax }) {
  const par_marque = stats?.par_marque || [];
  return (
    <aside className="sidebar">
      <div className="filter-section">
        <h3>Marques</h3>
        <div
          className={`marque-item${!activeMarque ? ' active' : ''}`}
          onClick={() => setActiveMarque('')}
        >
          <span className="marque-name">Toutes</span>
          <span className="marque-count">{stats?.total_modeles ?? '–'}</span>
        </div>
        {par_marque.map(m => (
          <div
            key={m.marque}
            className={`marque-item${activeMarque === m.marque ? ' active' : ''}`}
            onClick={() => setActiveMarque(activeMarque === m.marque ? '' : m.marque)}
          >
            <span className="marque-name">{m.marque}</span>
            <span className="marque-count">{m.nb}</span>
          </div>
        ))}
      </div>

      <div className="filter-section">
        <h3>Prix max</h3>
        <div className="price-range">
          <input
            type="range"
            min="0" max="300" step="5"
            value={prixMax}
            onChange={e => setPrixMax(Number(e.target.value))}
          />
          <span className="price-val">{prixMax === 300 ? '∞' : prixMax + '€'}</span>
        </div>
      </div>
    </aside>
  );
}

// ── ADD FORM MODAL ──
function AddModal({ onClose, onAdded, couleurs, pointures }) {
  const [nom, setNom] = useState('');
  const [marque, setMarque] = useState('');
  const [prix, setPrix] = useState('');
  const [rows, setRows] = useState([{ couleur_id: '', pointure_id: '', stock: 0 }]);
  const [saving, setSaving] = useState(false);

  function addRow() {
    setRows(r => [...r, { couleur_id: '', pointure_id: '', stock: 0 }]);
  }

  function removeRow(i) {
    setRows(r => r.filter((_, idx) => idx !== i));
  }

  function updateRow(i, field, val) {
    setRows(r => r.map((row, idx) => idx === i ? { ...row, [field]: val } : row));
  }

  async function submit(e) {
    e.preventDefault();
    if (!nom || !marque || !prix) return;
    setSaving(true);
    const validRows = rows.filter(r => r.couleur_id && r.pointure_id);
    const res = await apiPost('add_chaussure', { nom, marque, prix: parseFloat(prix), stocks: validRows });
    setSaving(false);
    if (res.success) { onAdded(res); }
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-head">
          <div className="modal-title">NOUVELLE PAIRE</div>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <form onSubmit={submit}>
            <div className="form-grid">
              <div className="form-group">
                <label>Nom du modèle</label>
                <input className="input" value={nom} onChange={e => setNom(e.target.value)} placeholder="Air Max 1..." required />
              </div>
              <div className="form-group">
                <label>Marque</label>
                <input className="input" value={marque} onChange={e => setMarque(e.target.value)} placeholder="Nike..." required />
              </div>
              <div className="form-group full">
                <label>Prix (€)</label>
                <input className="input" type="number" step="0.01" min="0" value={prix} onChange={e => setPrix(e.target.value)} placeholder="129.99" required />
              </div>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Stock initial (optionnel)</label>
            </div>
            <div className="stock-rows">
              {rows.map((row, i) => (
                <div className="stock-row" key={i}>
                  <select className="select" value={row.couleur_id} onChange={e => updateRow(i, 'couleur_id', e.target.value)}>
                    <option value="">Couleur</option>
                    {couleurs.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                  </select>
                  <select className="select" value={row.pointure_id} onChange={e => updateRow(i, 'pointure_id', e.target.value)}>
                    <option value="">Pointure</option>
                    {pointures.map(p => <option key={p.id} value={p.id}>{p.valeur}</option>)}
                  </select>
                  <input className="input" type="number" min="0" value={row.stock}
                    onChange={e => updateRow(i, 'stock', parseInt(e.target.value) || 0)}
                    style={{ textAlign: 'center' }} />
                  <button type="button" className="icon-btn del" onClick={() => removeRow(i)}>✕</button>
                </div>
              ))}
              <button type="button" className="btn-add-row" onClick={addRow}>+ Ajouter une ligne</button>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={onClose}>Annuler</button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? '...' : '✓ Enregistrer'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// ── DETAIL MODAL ──
function DetailModal({ id, onClose, onUpdated }) {
  const [items, setItems] = useState([]);
  const [editStocks, setEditStocks] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('detail', { id }).then(r => {
      setItems(r.data || []);
      setLoading(false);
    });
  }, [id]);

  const info = items[0];

  // Group by couleur
  const byCouleur = {};
  items.forEach(row => {
    if (!byCouleur[row.couleur]) byCouleur[row.couleur] = [];
    byCouleur[row.couleur].push(row);
  });

  async function saveStock(stockId, newQte) {
    await apiPost('update_stock', { stock_id: stockId, stock: newQte });
    setItems(prev => prev.map(i => i.stock_id === stockId ? { ...i, qte: newQte } : i));
    setEditStocks(prev => { const n = { ...prev }; delete n[stockId]; return n; });
    onUpdated && onUpdated();
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 700 }}>
        <div className="modal-head">
          <div className="modal-title">DÉTAIL STOCK</div>
          <button className="icon-btn" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          {loading ? <div className="loading"><div className="spinner"></div>Chargement...</div> : (
            <>
              <div className="detail-header">
                <div className="detail-marque">{info?.marque}</div>
                <div className="detail-nom">{info?.nom}</div>
                <div className="detail-prix">{info?.prix} €</div>
              </div>

              {Object.entries(byCouleur).map(([couleur, rows]) => (
                <div key={couleur} style={{ marginBottom: 20 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
                    Couleur : <span style={{ color: 'var(--text)' }}>{couleur}</span>
                  </div>
                  <div className="stock-grid">
                    {rows.map(row => (
                      <div key={row.stock_id} className="stock-cell">
                        <div className="stock-cell-label">Pointure {row.pointure}</div>
                        <div className={`stock-cell-count ${stockClass(parseInt(row.qte))}`}>
                          {editStocks[row.stock_id] !== undefined ? editStocks[row.stock_id] : row.qte}
                        </div>
                        <div className="stock-cell-edit">
                          <input
                            type="number" min="0"
                            value={editStocks[row.stock_id] !== undefined ? editStocks[row.stock_id] : row.qte}
                            onChange={e => setEditStocks(p => ({ ...p, [row.stock_id]: parseInt(e.target.value) || 0 }))}
                            onFocus={() => setEditStocks(p => ({ ...p, [row.stock_id]: parseInt(row.qte) }))}
                          />
                          <button
                            className="icon-btn"
                            style={{ fontSize: 10 }}
                            onClick={() => saveStock(row.stock_id, editStocks[row.stock_id] ?? parseInt(row.qte))}
                          >✓</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── MAIN APP ──
function App() {
  const [sneakers, setSneakers] = useState([]);
  const [stats, setStats] = useState(null);
  const [couleurs, setCouleurs] = useState([]);
  const [pointures, setPointures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeMarque, setActiveMarque] = useState('');
  const [prixMax, setPrixMax] = useState(300);
  const [showAdd, setShowAdd] = useState(false);
  const [detailId, setDetailId] = useState(null);
  const [toast, setToast] = useState(null);
  const debounceRef = useRef(null);

  function showToast(msg) {
    setToast(msg);
  }

  async function loadStats() {
    const r = await api('stats');
    if (r.success) setStats(r.data);
  }

  async function loadMeta() {
    const [c, p] = await Promise.all([api('couleurs'), api('pointures')]);
    if (c.success) setCouleurs(c.data);
    if (p.success) setPointures(p.data);
  }

  async function doSearch() {
    setLoading(true);
    const params = { q: search };
    if (activeMarque) params.marque = activeMarque;
    if (prixMax < 300) params.prix_max = prixMax;
    const r = await api('search', params);
    setSneakers(r.data || []);
    setLoading(false);
  }

  // Debounce search
  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(doSearch, 300);
    return () => clearTimeout(debounceRef.current);
  }, [search, activeMarque, prixMax]);

  useEffect(() => {
    loadStats();
    loadMeta();
  }, []);

  async function handleDelete(id, nom) {
    if (!confirm(`Supprimer "${nom}" ?`)) return;
    const r = await apiDelete(id);
    if (r.success) {
      showToast('Chaussure supprimée');
      doSearch();
      loadStats();
    }
  }

  async function handleAdded(res) {
    setShowAdd(false);
    showToast('Chaussure ajoutée avec succès !');
    doSearch();
    loadStats();
  }

  return (
    <>
      <header className="header">
        <div className="logo">
          SneakVault
          <span>GESTION DE STOCK</span>
        </div>
        <nav className="nav">
          <button className="nav-btn active">Catalogue</button>
        </nav>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Nouvelle paire</button>
      </header>

      <div className="layout">
        <Sidebar
          stats={stats}
          activeMarque={activeMarque}
          setActiveMarque={setActiveMarque}
          prixMax={prixMax}
          setPrixMax={setPrixMax}
        />

        <main className="main">
          <StatsBar stats={stats} />

          <div className="search-bar">
            <input
              className="input"
              placeholder="🔍  Rechercher un modèle, une marque..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="result-info">
            <span>{sneakers.length}</span> résultat{sneakers.length !== 1 ? 's' : ''}
            {activeMarque && <> · Marque : <span>{activeMarque}</span></>}
            {prixMax < 300 && <> · Prix max : <span>{prixMax} €</span></>}
          </div>

          <div className="table-wrap">
            <div className="table-header">
              <div className="table-title">Inventaire</div>
            </div>

            {loading ? (
              <div className="loading"><div className="spinner"></div>Chargement...</div>
            ) : sneakers.length === 0 ? (
              <div className="empty">
                <div className="empty-icon">👟</div>
                <p>Aucune sneaker trouvée</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Modèle</th>
                    <th>Marque</th>
                    <th>Prix</th>
                    <th>Couleurs</th>
                    <th>Pointures</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sneakers.map(s => (
                    <tr key={s.id}>
                      <td className="td-nom">{s.nom}</td>
                      <td className="td-marque">{s.marque}</td>
                      <td className="td-prix">{parseFloat(s.prix).toFixed(2)} €</td>
                      <td>
                        <div className="td-tags">
                          {(s.couleurs || '').split(', ').filter(Boolean).map(c => (
                            <span key={c} className="tag">{c}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="td-tags">
                          {(s.pointures || '').split(', ').filter(Boolean).map(p => (
                            <span key={p} className="tag">{p}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className={`stock-badge ${stockClass(parseInt(s.stock_total))}`}>
                          {parseInt(s.stock_total).toLocaleString('fr')}
                        </span>
                      </td>
                      <td>
                        <div className="td-actions">
                          <button className="icon-btn" title="Voir le stock" onClick={() => setDetailId(s.id)}>📦</button>
                          <button className="icon-btn del" title="Supprimer" onClick={() => handleDelete(s.id, s.nom)}>🗑</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </main>
      </div>

      {showAdd && (
        <AddModal
          onClose={() => setShowAdd(false)}
          onAdded={handleAdded}
          couleurs={couleurs}
          pointures={pointures}
        />
      )}

      {detailId && (
        <DetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onUpdated={() => { doSearch(); loadStats(); showToast('Stock mis à jour'); }}
        />
      )}

      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
