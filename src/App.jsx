import React, { useState, useEffect, useCallback } from 'react';
import { 
  Pizza, 
  Trash2, 
  CheckCircle2, 
  AlertCircle, 
  History, 
  Users, 
  Clock, 
  CornerDownRight,
  ShieldCheck,
  RefreshCcw,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// --- MOCK CONSTANTS ---
const APPROVAL_EXPIRY_MS = 15000; // 15 seconds for demo purposes
const CONCURRENCY_DELAY_MS = 2000; // 2 seconds to simulate race condition

const INITIAL_INVENTORY = [
  {
    id: 'f1-pizza-alex',
    name: 'Pepperoni Pizza',
    owner: 'Alex',
    totalPercentage: 25,
    icon: <Pizza className="text-orange-400" />,
    addedAt: '2026-04-10 14:00'
  },
  {
    id: 'k1-heinz-1',
    name: 'Heinz Ketchup',
    owner: 'Jordan',
    totalPercentage: 100,
    icon: <RefreshCcw className="text-red-500" />,
    addedAt: '2026-04-11 09:00'
  },
  {
    id: 'k1-heinz-2',
    name: 'Heinz Ketchup',
    owner: 'Casey',
    totalPercentage: 100,
    icon: <RefreshCcw className="text-red-500" />,
    addedAt: '2026-04-11 11:30'
  },
  {
    id: 'j1-oj-phantom',
    name: 'Orange Juice',
    owner: 'Sam',
    totalPercentage: 100,
    icon: <Zap className="text-yellow-400" />,
    addedAt: '2026-04-11 08:20'
  }
];

function App() {
  // --- ENFORCER STATE GUARD ---
  // This logic ensures that no two roommates can claim the same physical item 
  // simultaneously by using atomic-like state updates and processing delay simulation.
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [approvals, setApprovals] = useState([]);
  const [logs, setLogs] = useState([
    { id: 1, text: 'System Initialized. Laws of the Fridge are active.', type: 'info', time: 'Just now' }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [notification, setNotification] = useState(null);

  // --- LOGGING UTILITY ---
  const addLog = (text, type = 'info') => {
    setLogs(prev => [{ id: `${Date.now()}-${Math.random()}`, text, type, time: new Date().toLocaleTimeString() }, ...prev]);
  };

  const showNotify = (msg, type = 'info') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  // --- SCENARIO 1: CONCURRENCY COLLISION SIMULATOR ---
  const requestPortion = async (itemId, requester, amount = 25) => {
    setIsProcessing(true);
    addLog(`${requester} is requesting ${amount}% of ${itemId.split('-')[1]}...`, 'pending');

    // Simulate "Server Processing" delay where race conditions happen
    await new Promise(resolve => setTimeout(resolve, CONCURRENCY_DELAY_MS));

    setInventory(prevInv => {
      const itemIndex = prevInv.findIndex(i => i.id === itemId);
      const item = prevInv[itemIndex];

      if (!item || item.totalPercentage < amount) {
        addLog(`CONCURRENCY BLOCK: ${requester}'s request failed. Insufficient quantity!`, 'error');
        showNotify(`Collision Avoided! ${requester} was too slow.`, 'error');
        setIsProcessing(false);
        return prevInv;
      }

      // Success Path
      const newInventory = [...prevInv];
      newInventory[itemIndex] = { ...item, totalPercentage: item.totalPercentage - amount };
      
      const newApproval = {
        id: `app-${Date.now()}-${Math.random()}-${requester}`,
        itemId,
        itemName: item.name,
        requester,
        amount,
        createdAt: Date.now(),
        status: 'approved'
      };

      setApprovals(prev => [...prev, newApproval]);
      addLog(`Request Successful: ${requester} granted ${amount}% of ${item.name}.`, 'success');
      showNotify(`Portion Locked for ${requester}!`, 'success');
      setIsProcessing(false);
      return newInventory;
    });
  };

  // --- SCENARIO 2: SPOILAGE GHOST (Timer Based) ---
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setApprovals(currentApprovals => {
        const expired = currentApprovals.filter(a => a.status === 'approved' && (now - a.createdAt > APPROVAL_EXPIRY_MS));
        
        if (expired.length > 0) {
          expired.forEach(a => {
            addLog(`GHOST DETECTED: ${a.requester}'s portion of ${a.itemName} expired and returned to fridge.`, 'warning');
            // Return portion to inventory
            setInventory(currentInv => {
              const itemIdx = currentInv.findIndex(i => i.id === a.itemId);
              if (itemIdx === -1) return currentInv;
              const nextInv = [...currentInv];
              nextInv[itemIdx] = { ...nextInv[itemIdx], totalPercentage: Math.min(100, nextInv[itemIdx].totalPercentage + a.amount) };
              return nextInv;
            });
          });
          return currentApprovals.filter(a => !(a.status === 'approved' && (now - a.createdAt > APPROVAL_EXPIRY_MS)));
        }
        return currentApprovals;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // --- SCENARIO 4: PHANTOM EATER (Audit) ---
  const reportMissing = (itemId) => {
    setInventory(prev => prev.map(item => {
      if (item.id === itemId) {
        addLog(`REALITY CHECK: ${item.name} reported missing. Syncing digital state to 0%.`, 'error');
        showNotify(`Reality Resynced: ${item.name} is indeed gone.`, 'warning');
        return { ...item, totalPercentage: 0 };
      }
      return item;
    }));
  };

  const consumePortion = (approvalId) => {
    setApprovals(prev => prev.filter(a => a.id !== approvalId));
    addLog(`Consumption Confirmed. Cost split finalized.`, 'success');
    showNotify('Enjoy your meal!', 'success');
  };

  return (
    <div className="container">
      <header>
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <h1>FridgePolice</h1>
          <p className="subtitle">Enforcing Digital Order on Physical Chaos</p>
        </motion.div>
      </header>

      <section className="inventory">
        <div className="grid">
          {inventory.map((item) => (
            <motion.div 
              layout
              key={item.id} 
              className="card glass"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="badge badge-owner">
                <Users size={12} style={{marginRight: 4}} />
                Owned by {item.owner}
              </div>
              
              <div style={{display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16}}>
                {item.icon}
                <div className="item-name">{item.name}</div>
              </div>

              <div className="item-quantity">
                Volume: {item.totalPercentage}%
              </div>

              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${item.totalPercentage}%` }}
                ></div>
              </div>

              <div className="actions">
                <button 
                  className="btn-primary" 
                  onClick={() => requestPortion(item.id, 'Resident B')}
                  disabled={isProcessing || item.totalPercentage <= 0}
                >
                  <ShieldCheck size={18} />
                  Request 25%
                </button>
                <button 
                  className="btn-outline" 
                  onClick={() => reportMissing(item.id)}
                  disabled={item.totalPercentage <= 0}
                >
                  <AlertCircle size={18} />
                  Item Physically Gone?
                </button>
              </div>

              <div className="status-indicator">
                <div className={`dot ${item.totalPercentage > 0 ? 'dot-active' : 'dot-expired'}`}></div>
                {item.totalPercentage > 0 ? 'AVAILABLE' : 'GONE'}
              </div>
              
              <div style={{fontSize: '0.65rem', color: 'var(--text-dim)', marginTop: 12}}>
                UID: {item.id}
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="history glass" style={{ marginTop: 40, padding: 24 }}>
        <h2><Clock size={20} style={{marginRight: 8, verticalAlign: 'middle'}} /> Active Approvals (Expiring Soon)</h2>
        <div className="approvals-list" style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
          <AnimatePresence>
            {approvals.map(app => (
              <motion.div 
                key={app.id} 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="glass pulse" 
                style={{ padding: '12px 16px', borderRadius: 12, borderLeft: '4px solid var(--secondary)'}}
              >
                <div style={{fontWeight: 600, fontSize: '0.9rem'}}>{app.requester}</div>
                <div style={{fontSize: '0.75rem', color: 'var(--text-dim)'}}>{app.amount}% {app.itemName}</div>
                <button 
                  className="btn-primary" 
                  style={{marginTop: 8, padding: '4px 8px', fontSize: '0.7rem'}}
                  onClick={() => consumePortion(app.id)}
                >
                  Confirm Consumption
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
          {approvals.length === 0 && <p style={{color: 'var(--text-dim)', fontSize: '0.875rem'}}>No pending consumption.</p>}
        </div>
      </section>

      <section className="history">
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
          <h2><History size={20} style={{marginRight: 8, verticalAlign: 'middle'}} /> Enforcer Log</h2>
          <div style={{fontSize: '0.75rem', color: '#' + Math.random().toString(16).slice(2, 8)}}>STATION: FRIDGE-ALPHA</div>
        </div>
        <div className="glass" style={{ maxHeight: 300, overflowY: 'auto' }}>
          {logs.map(log => (
            <div key={log.id} className="log-entry">
              <span style={{ color: log.type === 'error' ? '#ef4444' : log.type === 'warning' ? '#f59e0b' : log.type === 'success' ? '#22c55e' : 'inherit' }}>
                {log.type === 'pending' && <RefreshCcw size={12} className="pulse" style={{marginRight: 6}} />}
                {log.text}
              </span>
              <span className="log-time">{log.time}</span>
            </div>
          ))}
        </div>
      </section>

      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className={`overlay`}
            style={{background: 'none', pointerEvents: 'none'}}
          >
            <div className="glass notification" style={{
              padding: '16px 32px', 
              borderLeft: `6px solid ${notification.type === 'error' ? '#ef4444' : '#22c55e'}`,
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
              pointerEvents: 'auto'
            }}>
              {notification.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      
      {isProcessing && (
        <div className="overlay">
          <div className="glass modal text-center" style={{textAlign: 'center'}}>
            <RefreshCcw size={48} className="pulse" style={{color: 'var(--primary)', marginBottom: 20}} />
            <h3>Processing Transaction...</h3>
            <p>The Fridge Enforcer is verifying physical stocks and resolving potential collisions.</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
