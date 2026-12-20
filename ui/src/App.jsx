
import { useEffect, useState } from "react";

const API_URL = "http://localhost:8080";

const css = `
*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#1e293b;font-family:Arial,sans-serif}.page{max-width:1050px;margin:auto;padding:25px}.nav{display:flex;justify-content:space-between;align-items:center;padding:18px 0;border-bottom:1px solid #e2e8f0}.brand{font-size:21px;font-weight:700}.brand span{color:#2563eb}.muted{color:#64748b;font-size:13px}.hero{padding:38px 0 25px}.hero h1{font-size:32px;margin:0 0 10px}.hero h1 span{color:#2563eb}.panel{background:white;border:1px solid #e2e8f0;border-radius:10px;padding:20px;margin-bottom:20px}.heading{font-size:17px;font-weight:700;margin:0 0 6px}.btn{background:#2563eb;color:white;border:0;padding:11px 16px;border-radius:6px;cursor:pointer;font-weight:600}.btn:hover{background:#1d4ed8}.btn:disabled{opacity:.5;cursor:not-allowed}.outline{background:white;color:#334155;border:1px solid #cbd5e1}.products{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:18px}.product{border:1px solid #e2e8f0;border-radius:8px;padding:16px}.product h3{font-size:15px}.price{font-size:21px;font-weight:700;color:#2563eb;margin:14px 0}.info{padding:12px;background:#eff6ff;color:#1d4ed8;border-radius:6px;font-size:13px;margin-top:15px;overflow-wrap:anywhere}.status{font-size:12px;padding:7px 11px;border-radius:20px;background:#eff6ff;color:#2563eb}.footer{border-top:1px solid #e2e8f0;padding:20px 0;color:#64748b;font-size:12px;display:flex;justify-content:space-between}@media(max-width:600px){.page{padding:16px}.products{grid-template-columns:1fr}.hero h1{font-size:27px}.nav{gap:10px}.footer{gap:10px;flex-direction:column}}
`;

export default function App() {
    const [token, setToken] = useState(() => localStorage.getItem("token") || "");
    const [products, setProducts] = useState([]);
    const [cacheInfo, setCacheInfo] = useState("");
    const [orderStatus, setOrderStatus] = useState("");

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const urlToken = params.get("token");
        if (urlToken) {
            localStorage.setItem("token", urlToken);
            setToken(urlToken);
            window.history.replaceState({}, document.title, "/");
        }
    }, []);

    const loadProducts = async () => {
        try {
            const start = performance.now();
            const res = await fetch(`${API_URL}/api/products`);
            const ms = (performance.now() - start).toFixed(1);
            if (!res.ok) {
                const errBody = await res.json().catch(() => ({}));
                setCacheInfo(`Failed to load products (${res.status}): ${errBody.error || res.statusText}`);
                return;
            }
            const json = await res.json();
            const cacheHeader = res.headers.get("X-Cache") || "N/A";
            const instanceHeader = res.headers.get("X-Instance-ID") || json.instance;
            setProducts(json.data || []);
            setCacheInfo(`Cache: ${cacheHeader} | Response: ${ms} ms | Instance: ${instanceHeader}`);
        } catch (err) {
            setCacheInfo(`Failed to reach product API: ${err.message}`);
        }
    };

    const buyProduct = async (productId) => {
        setOrderStatus("Placing order...");
        try {
            const res = await fetch(`${API_URL}/api/orders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ productId }),
            });
            const data = await res.json().catch(() => ({}));
            const instance = res.headers.get("X-Instance-ID") || "N/A";
            if (res.status === 429) {
                setOrderStatus(`429 RATE LIMITED: ${data.error}`);
            } else if (!res.ok) {
                setOrderStatus(`Error (${res.status}): ${data.error || res.statusText}`);
            } else {
                setOrderStatus(`Order #${data.order.id} confirmed | Container: ${instance}`);
            }
        } catch (err) {
            setOrderStatus(`Failed to reach order API: ${err.message}`);
        }
    };

    const handleLogout = async () => {
        try {
            const res = await fetch(`${API_URL}/api/auth/logout`, {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                credentials: "include",
            });
            if (!res.ok && res.status !== 401) {
                const data = await res.json().catch(() => ({}));
                setOrderStatus(`Logout failed (${res.status}): ${data.error || res.statusText}`);
                return;
            }
            localStorage.removeItem("token");
            setToken("");
            setOrderStatus(
                res.status === 401
                    ? "Session already expired. Logged out locally."
                    : "Logged out successfully."
            );
        } catch (err) {
            setOrderStatus(`Logout failed (backend unreachable): ${err.message}`);
        }
    };

    return (
        <div>
            <style>{css}</style>

            <main className="page">

                <nav className="nav">
                    <div>
                        <div className="brand">dev<span>@nkkr</span></div>
                        <div className="muted">FLASHSALE PROJECT</div>
                    </div>
                    {token ? (
                        <button className="btn outline" onClick={handleLogout}>Logout</button>
                    ) : (
                        <a href="http://localhost:4001/api/auth/google">
                            <button className="btn">Google Login</button>
                        </a>
                    )}
                </nav>

                <section className="hero">
                    <h1>FlashSale <span>Store</span></h1>
                    <p className="muted">
                        A microservices-based e-commerce application powered by Docker,
                        Nginx, Redis and PostgreSQL.
                    </p>
                </section>

                <section className="panel">
                    <div className="heading">Product Store</div>
                    <p className="muted">Explore products and test the product API.</p>

                    <button className="btn" onClick={loadProducts}>
                        Load Products
                    </button>

                    {cacheInfo && <div className="info">{cacheInfo}</div>}

                    <div className="products">
                        {products.map(p => (
                            <div className="product" key={p.id}>
                                <h3>{p.name}</h3>
                                <div className="price">₹{p.price}</div>
                                <button
                                    className="btn"
                                    disabled={!token}
                                    onClick={() => buyProduct(p.id)}
                                >
                                    {token ? "Buy Now" : "Login to Buy"}
                                </button>
                            </div>
                        ))}
                    </div>

                    {products.length === 0 && (
                        <p className="muted" style={{ marginTop: 20 }}>
                            No products loaded. Click Load Products to get started.
                        </p>
                    )}
                </section>

                {orderStatus && (
                    <section className="panel">
                        <div className="heading">Order Status</div>
                        <div className="info">{orderStatus}</div>
                    </section>
                )}

                <footer className="footer">
                    <span>Built by <b>dev@nkkr</b></span>
                    <span>FlashSale · DevOps Learning Project</span>
                </footer>

            </main>
        </div>
    );
}
