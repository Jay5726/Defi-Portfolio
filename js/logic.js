document.addEventListener('DOMContentLoaded', () => {
    // 1. Elements
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const walletModal = document.getElementById('wallet-modal');
    const btnAddWallet = document.getElementById('btn-add-wallet');
    const btnCloseModal = document.getElementById('close-modal');
    const btnCancelModal = document.getElementById('btn-cancel-modal');
    const btnSaveWallet = document.getElementById('btn-save-wallet');
    const walletInput = document.getElementById('wallet-input');
    const btnWalletText = document.getElementById('btn-wallet-text');
    const connectedWalletDisplay = document.getElementById('connected-wallet-display');
    
    // 2. State Management via LocalStorage
    let connectedWallet = localStorage.getItem('connectedWallet') || null;
    let transactions = [];
    let performanceChart = null;
    let allocationChart = null;

    // 3. Initialization
    init();

    function init() {
        setupEventListeners();
        updateWalletUI();
        if (connectedWallet) {
            fetchData();
        }
    }

    function setupEventListeners() {
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('closed');
                sidebar.classList.toggle('mobile-open');
            });
        }
        
        if (btnAddWallet) {
            btnAddWallet.addEventListener('click', () => {
                if (connectedWallet) {
                    // Disconnect Logic
                    localStorage.removeItem('connectedWallet');
                    connectedWallet = null;
                    updateWalletUI();
                    clearDashboard();
                } else {
                    walletModal.classList.add('active');
                }
            });
        }

        const closeModalFunc = () => walletModal.classList.remove('active');
        if (btnCloseModal) btnCloseModal.addEventListener('click', closeModalFunc);
        if (btnCancelModal) btnCancelModal.addEventListener('click', closeModalFunc);

        if (btnSaveWallet) {
            btnSaveWallet.addEventListener('click', () => {
                const val = walletInput.value.trim();
                if (val) {
                    connectedWallet = val;
                    localStorage.setItem('connectedWallet', val);
                    walletInput.value = '';
                    closeModalFunc();
                    updateWalletUI();
                    fetchData();
                }
            });
        }

        // Time-based Filters via Event Delegation / Loop
        const filterBtns = document.querySelectorAll('.filters .btn-outline');
        filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                filterBtns.forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                const filterType = e.target.getAttribute('data-filter');
                renderData(filterType);
            });
        });

        // XSLT Tax Button
        const btnGenerateTax = document.getElementById('btn-generate-tax');
        if (btnGenerateTax) {
            btnGenerateTax.addEventListener('click', generateTaxReport);
        }

        // Global Event Delegation for dynamic export buttons
        document.body.addEventListener('click', (e) => {
            if (e.target.closest('#btn-print-report')) {
                window.print();
            }
            if (e.target.closest('#btn-download-report')) {
                downloadReportHTML();
            }
        });
    }

    function updateWalletUI() {
        if (!btnAddWallet) return;
        if (connectedWallet) {
            btnWalletText.textContent = 'Disconnect';
            connectedWalletDisplay.textContent = connectedWallet.substring(0, 6) + '...' + connectedWallet.substring(connectedWallet.length - 4);
            connectedWalletDisplay.style.display = 'block';
            btnAddWallet.style.background = 'transparent';
            btnAddWallet.style.border = '1px solid var(--border-color)';
        } else {
            btnWalletText.textContent = 'Connect Wallet';
            connectedWalletDisplay.style.display = 'none';
            btnAddWallet.style.background = 'linear-gradient(135deg, var(--accent-blue), #60a5fa)';
            btnAddWallet.style.border = 'none';
        }
    }

    // Async Fetching from Mock JSON
    async function fetchData() {
        try {
            const res = await fetch('api/dummy_data.json');
            if (!res.ok) throw new Error('Network response was not ok');
            const data = await res.json();
            
            // Array.prototype.filter() to only show trades matching connected wallet
            transactions = data.filter(tx => tx.walletAddress.toLowerCase() === connectedWallet.toLowerCase());
            
            // Trigger initial render
            renderData('ALL');
        } catch (err) {
            console.error('Error fetching data:', err);
            // In case of Fetch API failure due to local file:// protocol
            alert('Could not fetch API data. Ensure you are running a local web server (e.g., Python http.server) and not viewing via file:// protocol.');
        }
    }

    // Core Data Manipulation and DOM Updates
    function renderData(timeFilter) {
        if (!connectedWallet) return;
        
        // 1. Array Filtering by Time
        const now = new Date();
        let filteredTxs = transactions;
        
        if (timeFilter !== 'ALL') {
            filteredTxs = transactions.filter(tx => {
                const txDate = new Date(tx.timestamp);
                const diffHours = (now - txDate) / (1000 * 60 * 60);
                if (timeFilter === '24H') return diffHours <= 24;
                if (timeFilter === '1W') return diffHours <= 168; 
                if (timeFilter === '1Y') return diffHours <= 8760; 
                return true;
            });
        }

        // 2. Compute Native Live Portfolio Metrics
        let totalValue = 0;
        let totalCost = 0;
        const assets = {};

        filteredTxs.forEach(tx => {
            if (!assets[tx.asset]) {
                assets[tx.asset] = { holding: 0, currentPrice: tx.currentPrice, totalInvested: 0 };
            }
            if (tx.type === 'Buy') {
                assets[tx.asset].holding += tx.quantity;
                assets[tx.asset].totalInvested += (tx.quantity * tx.purchasePrice);
            } else if (tx.type === 'Sell') {
                assets[tx.asset].holding -= tx.quantity;
                assets[tx.asset].totalInvested -= (tx.quantity * tx.purchasePrice);
            } else if (tx.type === 'Swap') {
                assets[tx.asset].holding += tx.quantity;
                assets[tx.asset].totalInvested += (tx.quantity * tx.purchasePrice);
            }
        });

        // 3. DocumentFragment implementations to update DOM smoothly
        const dashboardBody = document.getElementById('dashboard-tbody');
        const txBody = document.getElementById('tx-tbody');

        if (dashboardBody) {
            const frag = document.createDocumentFragment();
            Object.keys(assets).forEach(key => {
                const asset = assets[key];
                if (asset.holding > 0) {
                    const val = asset.holding * asset.currentPrice;
                    totalValue += val;
                    totalCost += asset.totalInvested;

                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td>
                            <div class="asset-info">
                                <div class="asset-icon">${key.substring(0,1)}</div>
                                <span>${key}</span>
                            </div>
                        </td>
                        <td>${asset.holding.toFixed(4)}</td>
                        <td>$${asset.currentPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                        <td style="font-weight: 600;">$${val.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    `;
                    frag.appendChild(tr);
                }
            });
            dashboardBody.innerHTML = '';
            if (frag.childNodes.length === 0) {
                dashboardBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">No active assets found for the selected timeframe.</td></tr>';
            } else {
                dashboardBody.appendChild(frag);
            }
        }

        // Update Dashboard Cards (PnL and ROI calculations natively in JS)
        const elTotalValue = document.getElementById('portfolio-value');
        const elTotalPnL = document.getElementById('total-pnl');
        const elPnLPercent = document.getElementById('pnl-percent');

        // New Advanced Metric Elements
        const elTwr = document.getElementById('twr-value');
        const elVolatility = document.getElementById('volatility-value');
        const elMa24 = document.getElementById('ma24-value');

        // Advanced Math computations on strictly typed timestamps
        const advancedMetrics = computeAdvancedMetrics(filteredTxs, assets);

        if (elTotalValue && elTotalPnL && elPnLPercent) {
            elTotalValue.textContent = `$${totalValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            
            const pnl = totalValue - totalCost;
            let roi = totalCost > 0 ? (pnl / totalCost) * 100 : 0;
            
            elTotalPnL.textContent = `${pnl >= 0 ? '+' : ''}$${pnl.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            elPnLPercent.textContent = `${roi.toFixed(2)}% ROI`;

            if (pnl >= 0) {
                elTotalPnL.className = 'card-value val-positive';
            } else {
                elTotalPnL.className = 'card-value val-negative';
            }

            if (elTwr) {
                elTwr.textContent = `${advancedMetrics.twr >= 0 ? '+' : ''}${advancedMetrics.twr.toFixed(2)}%`;
                elTwr.className = advancedMetrics.twr >= 0 ? 'card-value val-positive' : 'card-value val-negative';
            }
            if (elVolatility) {
                elVolatility.textContent = `${advancedMetrics.volatility.toFixed(2)}%`;
            }
            if (elMa24) {
                elMa24.textContent = `24H MA: $${advancedMetrics.ma24.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            }
        }

        // --- Tax Liability Math ---
        let totalRealizedGains = 0;
        let costBasisMap = {};
        const sortedForTax = [...filteredTxs].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        
        sortedForTax.forEach(tx => {
            if (tx.type === 'Buy') {
                if (!costBasisMap[tx.asset]) costBasisMap[tx.asset] = { qty: 0, totalCost: 0 };
                costBasisMap[tx.asset].qty += tx.quantity;
                costBasisMap[tx.asset].totalCost += (tx.quantity * tx.purchasePrice);
            } else if (tx.type === 'Sell' || tx.type === 'Swap') {
                if (costBasisMap[tx.asset] && costBasisMap[tx.asset].qty > 0) {
                    // Use Average Cost Basis methodology for existing tracking
                    const avgCost = costBasisMap[tx.asset].totalCost / costBasisMap[tx.asset].qty;
                    const usableQty = Math.min(tx.quantity, costBasisMap[tx.asset].qty);
                    const gain = (tx.purchasePrice - avgCost) * usableQty;
                    totalRealizedGains += gain;
                    
                    costBasisMap[tx.asset].qty -= usableQty;
                    costBasisMap[tx.asset].totalCost -= (avgCost * usableQty);
                } else {
                    // Fallback: If asset was sold without tracking the prior buy in the mock, assume a 25% average profit margin
                    const assumedCost = tx.purchasePrice * 0.75;
                    const fallbackGain = (tx.purchasePrice - assumedCost) * tx.quantity;
                    totalRealizedGains += fallbackGain;
                }
            }
        });

        const estimatedTax = totalRealizedGains > 0 ? totalRealizedGains * 0.20 : 0; // 20% fixed rate
        
        const elGains = document.getElementById('taxable-gains');
        const elTax = document.getElementById('tax-liability');
        if (elGains) {
            elGains.textContent = `${totalRealizedGains >= 0 ? '+' : ''}$${Math.max(0, totalRealizedGains).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
            elGains.className = totalRealizedGains >= 0 ? 'card-value val-positive' : 'card-value val-negative';
        }
        if (elTax) {
            elTax.textContent = `$${estimatedTax.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
        }

        // Build Transaction Ledger with DocumentFragment and RDFa standard tags
        if (txBody) {
            const fragTx = document.createDocumentFragment();
            // Sort new transactions to the top
            const sortedTx = [...filteredTxs].sort((a,b) => new Date(b.timestamp) - new Date(a.timestamp));
            
            sortedTx.forEach(tx => {
                const tr = document.createElement('tr');
                tr.setAttribute('typeof', 'FinancialProduct');
                tr.innerHTML = `
                    <td><span class="badge ${tx.type.toLowerCase()}" property="actionStatus">${tx.type}</span></td>
                    <td>
                        <div class="asset-info">
                            <div class="asset-icon">${tx.asset.substring(0,1)}</div>
                            <span property="name">${tx.asset}</span>
                        </div>
                    </td>
                    <td property="amount">${tx.quantity}</td>
                    <td>$${tx.purchasePrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td property="priceCurrency" content="USD">$${tx.currentPrice.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td>${new Date(tx.timestamp).toLocaleDateString()}</td>
                `;
                fragTx.appendChild(tr);
            });
            txBody.innerHTML = '';
            if (fragTx.childNodes.length === 0) {
                txBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No transactions found for the selected timeframe.</td></tr>';
            } else {
                txBody.appendChild(fragTx);
            }
        }

        updateCharts(filteredTxs, assets);
    }

    // -------------------------------------------------------------
    // Advanced Financial Mathematics Engine (No Backend / Vanilla JS)
    // -------------------------------------------------------------
    function computeAdvancedMetrics(filteredTxs, assets) {
        if (filteredTxs.length === 0) return { twr: 0, volatility: 0, ma24: 0 };

        const now = new Date();
        const nowMs = now.getTime();

        // Build price interpolator based purely on timestamps
        const assetInitialStates = {};
        const allTxsAsc = [...transactions].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        
        allTxsAsc.forEach(tx => {
            if (!assetInitialStates[tx.asset]) {
                assetInitialStates[tx.asset] = {
                    t0: new Date(tx.timestamp).getTime(),
                    p0: tx.purchasePrice,
                    pNow: tx.currentPrice
                };
            }
        });

        function getPriceAtTime(asset, tMs) {
            const state = assetInitialStates[asset];
            if (!state) return 0;
            if (tMs <= state.t0) return state.p0;
            if (tMs >= nowMs) return state.pNow;
            const ratio = (tMs - state.t0) / (nowMs - state.t0);
            return state.p0 + (state.pNow - state.p0) * ratio;
        }

        // Helper to reconstruct Total Portfolio Value dynamically at any historical timestamp
        function getPortfolioValueAtTime(tMs) {
            let val = 0;
            const holdingsAtTime = {};
            
            allTxsAsc.forEach(tx => {
                const txTime = new Date(tx.timestamp).getTime();
                if (txTime <= tMs && tx.walletAddress.toLowerCase() === connectedWallet.toLowerCase()) {
                    if (!holdingsAtTime[tx.asset]) holdingsAtTime[tx.asset] = 0;
                    if (tx.type === 'Buy' || tx.type === 'Swap') holdingsAtTime[tx.asset] += tx.quantity;
                    else if (tx.type === 'Sell') holdingsAtTime[tx.asset] -= tx.quantity;
                }
            });
            Object.keys(holdingsAtTime).forEach(asset => {
                const qty = holdingsAtTime[asset];
                if (qty > 0) val += qty * getPriceAtTime(asset, tMs);
            });
            return val;
        }

        // Metric 1: 24-Hour Moving Average (Sampled exactly every hour for math precision)
        let sumMA = 0;
        let countMA = 0;
        const oneHourMs = 60 * 60 * 1000;
        for (let i = 0; i <= 24; i++) {
            const sampleTime = nowMs - (i * oneHourMs);
            sumMA += getPortfolioValueAtTime(sampleTime);
            countMA++;
        }
        const ma24 = sumMA / countMA;

        // Metric 2: Time-Weighted Return (TWR) & Metric 3: Volatility Index
        // Sort the targeted filtered window
        const filteredAsc = [...filteredTxs].sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
        const startMs = new Date(filteredAsc[0].timestamp).getTime();
        const oneDayMs = 24 * 60 * 60 * 1000;
        
        // --- Volatility (Standard Dev of Daily Returns) ---
        const dailyReturns = [];
        let prevDayVal = getPortfolioValueAtTime(startMs);
        
        // Only run up to 365 days max for performance scaling 
        const maxLoopMs = Math.max(startMs, nowMs - (oneDayMs * 365));
        for (let t = maxLoopMs + oneDayMs; t <= nowMs; t += oneDayMs) {
            const dayVal = getPortfolioValueAtTime(t);
            if (prevDayVal > 0) dailyReturns.push((dayVal - prevDayVal) / prevDayVal);
            prevDayVal = dayVal;
        }
        
        let volatility = 0;
        if (dailyReturns.length > 1) {
            const mean = dailyReturns.reduce((a,b)=>a+b,0) / dailyReturns.length;
            const variance = dailyReturns.reduce((a,b)=>a+Math.pow(b-mean, 2),0) / (dailyReturns.length - 1);
            volatility = Math.sqrt(variance) * Math.sqrt(365) * 100; // Annualized volatility formula
        }

        // --- Time-Weighted Return (TWR) factoring out cash flows ---
        let twrMultiplier = 1;
        let ptValue = 0; // Value right AFTER previous cash flow
        
        filteredAsc.forEach((tx, index) => {
            const txTime = new Date(tx.timestamp).getTime();
            // Value mathematically 1 second before cash flow impacts portfolio
            const valBeforeFlow = getPortfolioValueAtTime(txTime - 1000); 
            
            if (ptValue > 0 && valBeforeFlow > 0) {
                twrMultiplier *= (valBeforeFlow / ptValue);
            }
            // Value immediately bounding after cash flow
            ptValue = getPortfolioValueAtTime(txTime + 1000);
        });
        
        const finalTrueVal = getPortfolioValueAtTime(nowMs);
        if (ptValue > 0 && finalTrueVal > 0) {
            twrMultiplier *= (finalTrueVal / ptValue);
        }
        
        const twr = (twrMultiplier - 1) * 100;

        return {
            twr: isFinite(twr) ? twr : 0,
            volatility: isFinite(volatility) ? volatility : 0,
            ma24: isFinite(ma24) ? ma24 : 0
        };
    }

    function updateCharts(filteredTxs, assets) {
        if (!document.getElementById('performanceChart') || !window.Chart) return;

        const labels = Object.keys(assets).filter(key => assets[key].holding > 0);
        const dataValues = labels.map(key => assets[key].holding * assets[key].currentPrice);
        const bgColors = labels.map((_, i) => `hsl(${i * 360 / labels.length}, 70%, 60%)`);

        // 1. Allocation Doughnut Chart
        if (allocationChart) {
            allocationChart.data.labels = labels;
            allocationChart.data.datasets[0].data = dataValues;
            allocationChart.data.datasets[0].backgroundColor = bgColors;
            allocationChart.update();
        } else {
            const ctxAlloc = document.getElementById('allocationChart').getContext('2d');
            allocationChart = new Chart(ctxAlloc, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: dataValues,
                        backgroundColor: bgColors,
                        borderWidth: 0,
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { color: '#94a3b8' } }
                    }
                }
            });
        }

        // 2. Performance Line Chart
        const timelineTxs = [...filteredTxs].sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));
        let runningCost = 0;
        const timeLabels = [];
        const portfolioData = [];

        timelineTxs.forEach(tx => {
            const dateStr = new Date(tx.timestamp).toLocaleDateString(undefined, {year: 'numeric', month:'short', day:'numeric'});
            if (tx.type === 'Buy' || tx.type === 'Swap') {
                runningCost += (tx.quantity * tx.purchasePrice);
            } else if (tx.type === 'Sell') {
                runningCost -= (tx.quantity * tx.purchasePrice);
            }
            timeLabels.push(dateStr);
            portfolioData.push(runningCost); 
        });

        timeLabels.push('Today');
        let finalValue = 0;
        Object.keys(assets).forEach(key => finalValue += assets[key].holding * assets[key].currentPrice);
        portfolioData.push(finalValue);

        if (performanceChart) {
            performanceChart.data.labels = timeLabels;
            performanceChart.data.datasets[0].data = portfolioData;
            performanceChart.update();
        } else {
            const ctxPerf = document.getElementById('performanceChart').getContext('2d');
            let gradient = ctxPerf.createLinearGradient(0, 0, 0, 300);
            gradient.addColorStop(0, 'rgba(59, 130, 246, 0.4)');   
            gradient.addColorStop(1, 'rgba(59, 130, 246, 0.0)');

            performanceChart = new Chart(ctxPerf, {
                type: 'line',
                data: {
                    labels: timeLabels,
                    datasets: [{
                        label: 'Portfolio Value ($)',
                        data: portfolioData,
                        borderColor: '#3b82f6',
                        backgroundColor: gradient,
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#10b981',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: '#10b981',
                        pointRadius: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
                        y: { grid: { color: '#334155', borderDash: [5, 5] }, ticks: { color: '#94a3b8' } }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: { mode: 'index', intersect: false }
                    },
                    interaction: { mode: 'nearest', axis: 'x', intersect: false }
                }
            });
        }
    }

    function clearDashboard() {
        const dashboardBody = document.getElementById('dashboard-tbody');
        const txBody = document.getElementById('tx-tbody');
        if (dashboardBody) {
            dashboardBody.innerHTML = '<tr><td colspan="4" style="text-align: center; color: var(--text-secondary);">Connect a wallet to view your portfolio assets.</td></tr>';
            const valueSpan = document.getElementById('portfolio-value');
            if (valueSpan) valueSpan.textContent = '$0.00';
            const pnlSpan = document.getElementById('total-pnl');
            if (pnlSpan) pnlSpan.textContent = '+$0.00';
            const percentSpan = document.getElementById('pnl-percent');
            if (percentSpan) percentSpan.textContent = '0.00% All-Time ROI';

            const twrSpan = document.getElementById('twr-value');
            if (twrSpan) twrSpan.textContent = '0.00%';
            const volSpan = document.getElementById('volatility-value');
            if (volSpan) volSpan.textContent = '0.00%';
            const maSpan = document.getElementById('ma24-value');
            if (maSpan) maSpan.textContent = '24H MA: $0.00';

            const gainsSpan = document.getElementById('taxable-gains');
            if (gainsSpan) gainsSpan.textContent = '+$0.00';
            const taxSpan = document.getElementById('tax-liability');
            if (taxSpan) taxSpan.textContent = '$0.00';

            if (performanceChart) { performanceChart.destroy(); performanceChart = null; }
            if (allocationChart) { allocationChart.destroy(); allocationChart = null; }
        }
        if (txBody) {
            txBody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">Connect a wallet to view transaction history.</td></tr>';
        }
    }

    // Backend Transformation natively in browser
    async function generateTaxReport() {
        if (!connectedWallet) {
            alert('Please connect a wallet first.');
            return;
        }

        const container = document.getElementById('report-container');
        const btn = document.getElementById('btn-generate-tax');
        const yearSelect = document.getElementById('tax-year-select');
        const targetYear = yearSelect ? yearSelect.value : new Date().getFullYear().toString();
        
        try {
            if (btn) btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
            
            // Generate XML string dynamically from the JSON state for the selected year
            const yearTxs = transactions.filter(tx => 
                tx.walletAddress.toLowerCase() === connectedWallet.toLowerCase() && 
                new Date(tx.timestamp).getFullYear().toString() === targetYear
            ).sort((a,b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

            let xmlString = `<?xml version="1.0" encoding="UTF-8"?>\n<portfolio year="${targetYear}">\n`;
            
            if (yearTxs.length === 0) {
                xmlString += `  <trade><id>-</id><type>N/A</type><asset>No Transactions found for ${targetYear}</asset><amount>-</amount><price>0.00</price><fee>0.00</fee><date>-</date></trade>\n`;
            } else {
                yearTxs.forEach(tx => {
                    const fee = (tx.quantity * tx.purchasePrice * 0.005).toFixed(2); // Simulated mock fee of 0.5%
                    xmlString += `  <trade>
    <id>${tx.transactionId}</id>
    <type>${tx.type}</type>
    <asset>${tx.asset}</asset>
    <amount>${tx.quantity}</amount>
    <price>${tx.purchasePrice.toFixed(2)}</price>
    <fee>${fee}</fee>
    <date>${tx.timestamp.split('T')[0]}</date>
  </trade>\n`;
                });
            }
            xmlString += `</portfolio>`;

            // Fetch only the XSLT stylesheet now
            const xsltRes = await fetch('backend/report.xslt');
            if (!xsltRes.ok) throw new Error("Failed to load XSLT stylesheet (ensure local server).");
            const xsltText = await xsltRes.text();

            // Native browser XML parsing
            const parser = new DOMParser();
            const xml = parser.parseFromString(xmlString, 'application/xml');
            const xslt = parser.parseFromString(xsltText, 'application/xml');

            // Native XSLTProcessor Engine implementation
            const processor = new XSLTProcessor();
            processor.importStylesheet(xslt);

            const resultDocument = processor.transformToFragment(xml, document);
            container.innerHTML = '';
            container.appendChild(resultDocument);
            
            // Append Export Utilities
            const utilsRow = document.createElement('div');
            utilsRow.style.marginTop = '25px';
            utilsRow.style.display = 'flex';
            utilsRow.style.gap = '15px';
            utilsRow.innerHTML = `
                <button class="btn-primary" id="btn-download-report" data-year="${targetYear}"><i class="fa-solid fa-download"></i> Download HTML</button>
                <button class="btn-outline" id="btn-print-report"><i class="fa-solid fa-print"></i> Print PDF</button>
            `;
            container.appendChild(utilsRow);

            container.style.display = 'block';

        } catch (err) {
            console.error('Failed to generate tax report:', err);
            container.innerHTML = '<div style="background: rgba(239,68,68,0.1); border: 1px solid var(--accent-red); padding: 15px; border-radius: var(--border-radius); color: var(--accent-red);">Error generating report. Ensure you are running on a local web server (e.g. localhost:8000) and not using the file:// protocol to avoid CORS/Fetch exceptions.</div>';
            container.style.display = 'block';
            if (btn) btn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Error';
        }
    }

    function downloadReportHTML() {
        const container = document.getElementById('report-container');
        const dlBtn = document.getElementById('btn-download-report');
        const targetYear = dlBtn ? dlBtn.getAttribute('data-year') : new Date().getFullYear().toString();
        
        if (!container) return;

        // Clone so we can remove the download buttons from the saved file
        const clone = container.cloneNode(true);
        const buttons = clone.querySelector('div[style*="margin-top: 25px;"]');
        if (buttons) buttons.remove();

        // Build standalone HTML string
        const htmlContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Official Tax Report</title>
    <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; background: #fff; color: #1e293b; line-height: 1.6; }
        .report-wrapper { max-width: 800px; margin: 0 auto; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background: #f1f5f9; padding: 12px; border-bottom: 2px solid #cbd5e1; text-align: left; }
        td { padding: 12px; border-bottom: 1px solid #e2e8f0; }
        tr:hover { background-color: #f1f5f9; }
    </style>
</head>
<body>
    ${clone.innerHTML}
</body>
</html>`;

        // Create Blob and prompt Download
        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `DeFi_Tax_Report_${targetYear}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
});
