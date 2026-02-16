import React, { useEffect, useState } from 'react';
import './ParxViewer.css';
import ParxHandler, { loadParx } from '../utils/parx';
import { decryptWithPassphrase, encryptWithPassphrase } from '../utils/parxCrypto';
import { Card } from '../components/Card';
import { Button } from '../components/Button';

export const ParxViewer: React.FC = () => {
  const [keys, setKeys] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [parsed, setParsed] = useState<unknown | null>(null);
  const [passphrase, setPassphrase] = useState<string>('');
  const [decryptError, setDecryptError] = useState<string | null>(null);

  useEffect(() => {
    refreshKeys();
  }, []);

  function refreshKeys() {
    const ks: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('parx:')) ks.push(k);
    }
    setKeys(ks);
    if (!ks.includes(selected || '')) setSelected(null);
  }

  function inspectKey(k: string) {
    setSelected(k);
    const keyName = k.replace(/^parx:/, '');
    // Prefer ParxHandler rich format
    const viaHandler = ParxHandler.loadFromLocalStorage(keyName);
    if (viaHandler) {
      setParsed({ via: 'ParxHandler', data: viaHandler });
      return;
    }

    // Try legacy simple format
    const simple = loadParx(keyName);
    if (simple) {
      setParsed({ via: 'simple', data: simple });
      return;
    }

    // Fallback: show raw base64
    const raw = localStorage.getItem(k);
    setParsed({ via: 'raw', data: raw });
    setDecryptError(null);
  }

  async function tryDecryptSelected() {
    if (!selected) return;
    const raw = localStorage.getItem(selected);
    if (!raw) return;
    try {
      const obj = await decryptWithPassphrase(raw, passphrase);
      setParsed({ via: 'encrypted', data: obj });
      setDecryptError(null);
    } catch (e: unknown) {
      setDecryptError(e instanceof Error ? e.message : String(e));
    }
  }

  async function exportEncrypted(k: string) {
    // encrypt parsed.data if present
    const keyName = k.replace(/^parx:/, '');
    const raw = localStorage.getItem(k);
    if (!raw) return;
    // try to obtain object to encrypt
    let obj: unknown = null;
    const viaHandler = ParxHandler.loadFromLocalStorage(keyName);
    if (viaHandler) obj = viaHandler;
    else obj = loadParx(keyName) || raw;
    const encrypted = await encryptWithPassphrase(obj, passphrase || '');
    const blob = new Blob([encrypted], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = keyName + '.parx.enc.b64';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function exportKey(k: string) {
    const val = localStorage.getItem(k);
    if (!val) return;
    const blob = new Blob([val], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = k.replace(/^parx:/, '') + '.parx.b64';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function removeKey(k: string) {
    localStorage.removeItem(k);
    refreshKeys();
    setParsed(null);
  }

  return (
    <div className="parx-viewer page-container">
      <h2>PARX Viewer</h2>
      <div className="pv-grid">
        <div className="pv-list">
          <Card className="pv-card">
            <div className="pv-list-inner">
              {keys.length === 0 && <div className="muted">No parx entries found in localStorage.</div>}
              {keys.map((k) => (
                <div key={k} className={`pv-key ${selected === k ? 'active' : ''}`} onClick={() => inspectKey(k)}>
                  <div className="pv-key-name">{k}</div>
                  <div className="pv-key-actions">
                    <Button size="sm" onClick={() => exportKey(k)}>Export</Button>
                    <Button size="sm" onClick={() => removeKey(k)}>Remove</Button>
                  </div>
                </div>
              ))}
              <div className="pv-actions">
                <Button onClick={refreshKeys}>Refresh</Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="pv-detail">
          <Card className="pv-card">
            <div className="pv-detail-inner">
              {!selected && <div className="muted">Select a key to inspect</div>}
              <div className="pv-decrypt-controls">
                <input
                  type="password"
                  placeholder="passphrase"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                />
                <Button onClick={tryDecryptSelected}>Decrypt</Button>
                {selected && (
                  <Button onClick={() => exportEncrypted(selected)}>Export Encrypted</Button>
                )}
              </div>

              {selected && parsed !== null && (
                <div>
                  <h3>{selected}</h3>
                  <pre className="pv-json">{JSON.stringify(parsed, null, 2)}</pre>
                </div>
              )}
              {decryptError && <div className="pv-error">{decryptError}</div>}
              {selected && !parsed && <div className="muted">Unable to parse entry.</div>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ParxViewer;
