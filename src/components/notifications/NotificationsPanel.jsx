import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../../api/axios';
import { useNotifications } from '../../context/NotificationContext';
import { notificationTarget } from '../../utils/notificationTarget';

// Desktop preview panel: latest 10 only; full history lives at /notifications.
// Disclosure pattern (links, not role=menu): Esc/outside click close + focus return.
export default function NotificationsPanel({ open, onClose, anchorRef }) {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const panelRef = useRef(null); const { refresh } = useNotifications();
  const load = useCallback(async () => { setLoading(true); setError(''); try { const r = await api.get('/notifications', { params: { limit: 10 } }); setItems((r.data.notifications || []).slice(0, 10)); } catch { setError('Could not load notifications.'); } finally { setLoading(false); } }, []);
  useEffect(() => { if (open) load(); }, [open, load]);
  useEffect(() => { if (!open) return undefined; const down = (e) => { if (!panelRef.current?.contains(e.target) && !anchorRef?.current?.contains(e.target)) onClose(); }; const key = (e) => { if (e.key === 'Escape') { onClose(); anchorRef?.current?.focus?.(); } }; document.addEventListener('pointerdown', down); document.addEventListener('keydown', key); return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); }; }, [open, onClose, anchorRef]);
  if (!open || typeof document === 'undefined') return null;
  const openItem = async (n) => { const href = notificationTarget(n); try { if (n.unread ?? !n.is_read) await api.post(`/notifications/${n.id}/read`); } catch {} refresh?.(); onClose(); if (href) window.location.assign(href); };
  const markAll = async () => { setItems(p => p.map(n => ({ ...n, unread: false, is_read: true }))); try { await api.post('/notifications/read-all'); } catch { load(); } refresh?.(); };
  return createPortal(<div ref={panelRef} role="dialog" aria-label="Notifications" style={{ position:'fixed', top:72, right:16, width:'min(420px,calc(100vw - 32px))', maxHeight:'calc(100vh - 88px)', zIndex:130, display:'flex', flexDirection:'column', background:'var(--surface)', color:'var(--text)', border:'1px solid var(--border)', borderRadius:16, boxShadow:'0 24px 70px rgba(0,0,0,.28)', overflow:'hidden' }}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'14px 16px',borderBottom:'1px solid var(--border)',flex:'none'}}><strong>Notifications</strong><button type="button" onClick={markAll} style={{background:'none',border:0,color:'var(--green)',fontWeight:700,cursor:'pointer'}}>Mark all as read</button></div>
    <div style={{overflowY:'auto',overscrollBehavior:'contain',minHeight:0}}>
      {loading && <p style={{padding:16}}>Loading…</p>}
      {error && <p role="alert" style={{padding:16}}>{error} <button type="button" onClick={load}>Retry</button></p>}
      {!loading && !error && items.length===0 && <p style={{padding:16}}>You’re all caught up.</p>}
      {items.map(n=>{const unread=n.unread ?? !n.is_read; return <button key={n.id} type="button" onClick={()=>openItem(n)} style={{display:'flex',gap:10,width:'100%',textAlign:'left',padding:'12px 16px',background:unread?'var(--s2)':'transparent',border:0,borderBottom:'1px solid var(--border)',color:'inherit',cursor:'pointer',fontWeight:unread?700:400}}>{unread&&<span aria-label="Unread" style={{width:8,height:8,borderRadius:'50%',background:'var(--green)',marginTop:6,flex:'none'}}/>}<span>{n.message || 'New notification'}<br/><small style={{color:'var(--sub)'}}>{new Date(n.created_at).toLocaleString('en-IN')}</small></span></button>})}
    </div>
    <a href="/notifications" onClick={onClose} style={{padding:'13px 16px',textAlign:'center',fontWeight:800,color:'var(--green)',borderTop:'1px solid var(--border)',flex:'none'}}>View all notifications</a>
  </div>, document.body);
}
