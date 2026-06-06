import React, { useState, useEffect, useCallback, useREf } from "react";

const COINS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "ripple", symbol: "XRP", name: "XRP" },
  { id: "cardano", symbol: "ADA", name: "Cardano" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  { id: "avalanche-2", symbol: "AVAX", name: "Avalanche" },
  { id: "polkadot", symbol: "DOT", name: "Polkadot" },
  { id: "chainlink", symbol: "LINK", name: "Chainlink" },
];

function formatPrice(price) {
  if (price >= 1000) return price.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  if (price >= 1) return price.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return price.toLocaleString("fr-FR", { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

function Ticker({ symbol, change }) {
  const isPos = change >= 0;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: "4px",
      color: isPos ? "#00e5a0" : "#ff4d6d",
      fontFamily: "'Space Mono', monospace",
      fontSize: "0.75rem",
      fontWeight: 700,
    }}>
      {isPos ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
    </span>
  );
}

function AlertBadge({ alerts, coinId }) {
  const count = alerts.filter(a => a.coinId === coinId).length;
  if (!count) return null;
  return (
    <span style={{
      background: "#f59e0b",
      color: "#000",
      borderRadius: "99px",
      padding: "1px 7px",
      fontSize: "0.65rem",
      fontWeight: 800,
      marginLeft: "6px",
    }}>{count}</span>
  );
}

export default function CryptoAlertApp() {
  const [prices, setPrices] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedCoin, setSelectedCoin] = useState(COINS[0]);
  const [threshold, setThreshold] = useState(5);
  const [direction, setDirection] = useState("both");
  const [lastRefresh, setLastRefresh] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPrices = useCallback(async () => {
    setRefreshing(true);
    try {
      const ids = COINS.map(c => c.id).join(",");
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
      );
      if (!res.ok) throw new Error("Erreur API");
      const data = await res.json();
      setPrices(data);
      setLastRefresh(new Date());
      setError(null);

      // Check alerts
      setAlerts(prev => {
        const triggered = [];
        prev.forEach(alert => {
          const coin = COINS.find(c => c.id === alert.coinId);
          const coinData = data[alert.coinId];
          if (!coinData) return;
          const change = coinData.usd_24h_change ?? 0;
          const abs = Math.abs(change);
          const isPos = change > 0;
          const isNeg = change < 0;
          let fire = false;
          if (alert.direction === "both" && abs >= alert.threshold) fire = true;
          if (alert.direction === "up" && isPos && abs >= alert.threshold) fire = true;
          if (alert.direction === "down" && isNeg && abs >= alert.threshold) fire = true;
          if (fire) {
            triggered.push({
              id: Date.now() + Math.random(),
              coinId: alert.coinId,
              symbol: coin.symbol,
              name: coin.name,
              change,
              threshold: alert.threshold,
              direction: alert.direction,
              price: coinData.usd,
              time: new Date(),
            });
          }
        });
        if (triggered.length > 0) {
          setNotifications(n => [...triggered, ...n].slice(0, 20));
        }
        return prev;
      });
    } catch (e) {
      setError("Impossible de récupérer les données. Veuillez réessayer.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const interval = setInterval(fetchPrices, 60000);
    return () => clearInterval(interval);
  }, [fetchPrices]);

  const addAlert = () => {
    if (alerts.find(a => a.coinId === selectedCoin.id && a.direction === direction && a.threshold === threshold)) return;
    setAlerts(prev => [...prev, {
      id: Date.now(),
      coinId: selectedCoin.id,
      threshold: Number(threshold),
      direction,
    }]);
  };

  const removeAlert = (id) => setAlerts(prev => prev.filter(a => a.id !== id));
  const clearNotifications = () => setNotifications([]);

  const dirLabel = { both: "±", up: "▲", down: "▼" };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#08090d",
      fontFamily: "'IBM Plex Mono', monospace",
      color: "#e8eaf2",
      padding: "0",
      overflowX: "hidden",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600;700&family=Space+Mono:wght@400;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #0d0f1a 0%, #10131f 100%)",
        borderBottom: "1px solid #1e2235",
        padding: "18px 28px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{
            width: 36, height: 36, borderRadius: "8px",
            background: "linear-gradient(135deg, #f59e0b, #ef4444)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.1rem",
          }}>⚡</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1.05rem", letterSpacing: "0.05em", color: "#fff" }}>CRYPTO ALERT</div>
            <div style={{ fontSize: "0.65rem", color: "#4b5270", letterSpacing: "0.12em" }}>SURVEILLANCE 24H EN TEMPS RÉEL</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {lastRefresh && (
            <span style={{ fontSize: "0.65rem", color: "#4b5270" }}>
              Màj {lastRefresh.toLocaleTimeString("fr-FR")}
            </span>
          )}
          <button onClick={fetchPrices} disabled={refreshing} style={{
            background: "#1a1d2e", border: "1px solid #2a2d40", borderRadius: "6px",
            color: refreshing ? "#4b5270" : "#e8eaf2", padding: "6px 12px",
            cursor: refreshing ? "not-allowed" : "pointer", fontSize: "0.72rem",
            fontFamily: "inherit", transition: "all 0.2s",
          }}>
            {refreshing ? "..." : "↻ Actualiser"}
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px", display: "grid", gap: "20px" }}>

        {error && (
          <div style={{
            background: "#1a0d0f", border: "1px solid #7f1d1d", borderRadius: "8px",
            padding: "12px 16px", color: "#fca5a5", fontSize: "0.8rem",
          }}>⚠ {error}</div>
        )}

        {/* Price Grid */}
        <div>
          <div style={{ fontSize: "0.65rem", color: "#4b5270", letterSpacing: "0.15em", marginBottom: "10px" }}>
            MARCHÉS — VARIATION 24H
          </div>
          {loading ? (
            <div style={{ color: "#4b5270", fontSize: "0.8rem", padding: "20px 0" }}>Chargement des cours...</div>
          ) : (
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))",
              gap: "10px",
            }}>
              {COINS.map(coin => {
                const data = prices[coin.id];
                const change = data?.usd_24h_change ?? 0;
                const isPos = change >= 0;
                return (
                  <div key={coin.id}
                    onClick={() => setSelectedCoin(coin)}
                    style={{
                      background: selectedCoin.id === coin.id ? "#13172a" : "#0e1020",
                      border: `1px solid ${selectedCoin.id === coin.id ? "#3b4fd4" : "#1a1d30"}`,
                      borderRadius: "8px", padding: "12px 14px",
                      cursor: "pointer", transition: "all 0.15s",
                      position: "relative",
                    }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#8892b0", letterSpacing: "0.08em" }}>
                        {coin.symbol}
                        <AlertBadge alerts={alerts} coinId={coin.id} />
                      </span>
                      {data && <Ticker symbol={coin.symbol} change={change} />}
                    </div>
                    <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff", fontFamily: "'Space Mono', monospace" }}>
                      {data ? `$${formatPrice(data.usd)}` : "—"}
                    </div>
                    <div style={{ fontSize: "0.62rem", color: "#4b5270", marginTop: "2px" }}>{coin.name}</div>
                    {/* bar indicator */}
                    {data && (
                      <div style={{
                        position: "absolute", bottom: 0, left: 0, right: 0,
                        height: "2px", borderRadius: "0 0 8px 8px",
                        background: isPos
                          ? `linear-gradient(90deg, transparent, #00e5a0 ${Math.min(Math.abs(change) * 8, 100)}%)`
                          : `linear-gradient(90deg, #ff4d6d ${Math.min(Math.abs(change) * 8, 100)}%, transparent)`,
                      }} />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>

          {/* Add Alert */}
          <div style={{
            background: "#0e1020", border: "1px solid #1a1d30", borderRadius: "10px", padding: "18px 20px",
          }}>
            <div style={{ fontSize: "0.65rem", color: "#4b5270", letterSpacing: "0.15em", marginBottom: "14px" }}>
              CRÉER UNE ALERTE
            </div>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ fontSize: "0.7rem", color: "#8892b0", display: "block", marginBottom: "5px" }}>Crypto</label>
              <select value={selectedCoin.id} onChange={e => setSelectedCoin(COINS.find(c => c.id === e.target.value))}
                style={{
                  width: "100%", background: "#131625", border: "1px solid #2a2d40",
                  borderRadius: "6px", color: "#e8eaf2", padding: "8px 10px",
                  fontFamily: "inherit", fontSize: "0.8rem", outline: "none",
                }}>
                {COINS.map(c => <option key={c.id} value={c.id}>{c.symbol} — {c.name}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ fontSize: "0.7rem", color: "#8892b0", display: "block", marginBottom: "5px" }}>
                Seuil de variation (%)
              </label>
              <input type="number" min="0.1" max="100" step="0.5" value={threshold}
                onChange={e => setThreshold(e.target.value)}
                style={{
                  width: "100%", background: "#131625", border: "1px solid #2a2d40",
                  borderRadius: "6px", color: "#e8eaf2", padding: "8px 10px",
                  fontFamily: "'Space Mono', monospace", fontSize: "0.9rem", outline: "none",
                  boxSizing: "border-box",
                }} />
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "0.7rem", color: "#8892b0", display: "block", marginBottom: "5px" }}>Direction</label>
              <div style={{ display: "flex", gap: "8px" }}>
                {[["both", "Les deux ±"], ["up", "Hausse ▲"], ["down", "Baisse ▼"]].map(([val, label]) => (
                  <button key={val} onClick={() => setDirection(val)} style={{
                    flex: 1, padding: "7px 4px", borderRadius: "6px", fontFamily: "inherit",
                    fontSize: "0.7rem", cursor: "pointer", transition: "all 0.15s",
                    background: direction === val ? (val === "up" ? "#00e5a020" : val === "down" ? "#ff4d6d20" : "#3b4fd420") : "#131625",
                    border: `1px solid ${direction === val ? (val === "up" ? "#00e5a0" : val === "down" ? "#ff4d6d" : "#3b4fd4") : "#2a2d40"}`,
                    color: direction === val ? (val === "up" ? "#00e5a0" : val === "down" ? "#ff4d6d" : "#6a7fff") : "#8892b0",
                  }}>{label}</button>
                ))}
              </div>
            </div>

            <button onClick={addAlert} style={{
              width: "100%", padding: "10px", borderRadius: "7px",
              background: "linear-gradient(135deg, #3b4fd4, #6a7fff)",
              border: "none", color: "#fff", fontFamily: "inherit",
              fontSize: "0.8rem", fontWeight: 700, cursor: "pointer",
              letterSpacing: "0.05em", transition: "opacity 0.2s",
            }}>
              ＋ AJOUTER L'ALERTE
            </button>
          </div>

          {/* Active Alerts */}
          <div style={{
            background: "#0e1020", border: "1px solid #1a1d30", borderRadius: "10px", padding: "18px 20px",
          }}>
            <div style={{ fontSize: "0.65rem", color: "#4b5270", letterSpacing: "0.15em", marginBottom: "14px" }}>
              ALERTES ACTIVES ({alerts.length})
            </div>
            {alerts.length === 0 ? (
              <div style={{ color: "#4b5270", fontSize: "0.75rem", paddingTop: "8px" }}>
                Aucune alerte configurée.<br />
                <span style={{ fontSize: "0.7rem" }}>Sélectionnez un coin et définissez un seuil.</span>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "220px", overflowY: "auto" }}>
                {alerts.map(alert => {
                  const coin = COINS.find(c => c.id === alert.coinId);
                  const dir = alert.direction;
                  return (
                    <div key={alert.id} style={{
                      background: "#131625", border: "1px solid #1e2235",
                      borderRadius: "6px", padding: "9px 12px",
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                    }}>
                      <div>
                        <span style={{ fontWeight: 700, color: "#fff", fontSize: "0.82rem" }}>{coin.symbol}</span>
                        <span style={{ color: "#4b5270", fontSize: "0.72rem", marginLeft: "6px" }}>
                          {dirLabel[dir]} {alert.threshold}%
                        </span>
                      </div>
                      <button onClick={() => removeAlert(alert.id)} style={{
                        background: "none", border: "none", color: "#4b5270",
                        cursor: "pointer", fontSize: "1rem", lineHeight: 1, padding: "0 2px",
                        transition: "color 0.15s",
                      }}>×</button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Notifications */}
        <div style={{
          background: "#0e1020", border: "1px solid #1a1d30", borderRadius: "10px", padding: "18px 20px",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
            <div style={{ fontSize: "0.65rem", color: "#4b5270", letterSpacing: "0.15em" }}>
              ALERTES DÉCLENCHÉES {notifications.length > 0 && <span style={{ color: "#f59e0b", marginLeft: 4 }}>({notifications.length})</span>}
            </div>
            {notifications.length > 0 && (
              <button onClick={clearNotifications} style={{
                background: "none", border: "none", color: "#4b5270", cursor: "pointer",
                fontSize: "0.68rem", fontFamily: "inherit", textDecoration: "underline",
              }}>Effacer tout</button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div style={{ color: "#4b5270", fontSize: "0.75rem" }}>
              Aucune alerte déclenchée. Les alertes apparaîtront ici lors des actualisations automatiques (toutes les 60s).
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "260px", overflowY: "auto" }}>
              {notifications.map(n => {
                const isPos = n.change >= 0;
                return (
                  <div key={n.id} style={{
                    background: isPos ? "#001a0f" : "#1a0008",
                    border: `1px solid ${isPos ? "#00e5a030" : "#ff4d6d30"}`,
                    borderRadius: "7px", padding: "10px 14px",
                    display: "flex", alignItems: "center", gap: "14px",
                  }}>
                    <div style={{
                      fontSize: "1.3rem", width: "32px", textAlign: "center",
                    }}>{isPos ? "🚀" : "📉"}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.85rem" }}>
                        {n.name} ({n.symbol})
                        <span style={{ marginLeft: "8px" }}>
                          <Ticker symbol={n.symbol} change={n.change} />
                        </span>
                      </div>
                      <div style={{ fontSize: "0.7rem", color: "#4b5270", marginTop: "2px" }}>
                        Prix : ${formatPrice(n.price)} · Seuil {n.threshold}% dépassé · {n.time.toLocaleTimeString("fr-FR")}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ fontSize: "0.6rem", color: "#2a2d40", textAlign: "center" }}>
          Données fournies par CoinGecko API · Actualisation automatique toutes les 60 secondes · À des fins informatives uniquement
        </div>
      </div>
    </div>
  );
}
