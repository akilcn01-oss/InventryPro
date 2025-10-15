// InventoryPro Dashboard JavaScript
class InventoryDashboard {
    constructor() {
        this.baseURL = window.location.origin;
        this.currentPage = 'dashboard';
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadDashboardData();
        this.setupNavigation();
    }

    setupEventListeners() {
        // Sidebar toggle
        document.getElementById('sidebarToggle')?.addEventListener('click', () => {
            this.toggleSidebar();
        });

        // Refresh data
        document.getElementById('refreshData')?.addEventListener('click', () => {
            this.refreshAllData();
        });

        // Quick add button
        document.getElementById('quickAdd')?.addEventListener('click', () => {
            this.showAddProductModal();
        });

        // Modal close on backdrop click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });

        // Stock out product change
        document.getElementById('stockOutProduct')?.addEventListener('change', (e) => {
            this.updateAvailableStock(e.target.value);
        });
    }

    setupNavigation() {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.loadPage(page);
            });
        });
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const mainContent = document.getElementById('mainContent');
        
        sidebar.classList.toggle('collapsed');
        mainContent.classList.toggle('expanded');
    }

    async loadDashboardData() {
        try {
            await Promise.all([
                this.loadStats(),
                this.loadRecentTransactions(),
                this.loadLowStockAlerts(),
                this.loadSuppliers()
            ]);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
            this.showAlert('Error loading dashboard data', 'danger');
        }
    }

    async loadStats() {
        try {
            const [products, suppliers, inventory] = await Promise.all([
                this.apiCall('/api/products'),
                this.apiCall('/api/suppliers'),
                this.apiCall('/api/inventory/status')
            ]);

            // Update stats
            document.getElementById('totalProducts').textContent = products.length;
            document.getElementById('totalSuppliers').textContent = suppliers.length;
            document.getElementById('lowStockCount').textContent = inventory.lowStockCount || 0;

            // Calculate total value
            const totalValue = products.reduce((sum, product) => {
                return sum + (parseFloat(product.price || 0) * parseInt(product.stockQuantity || 0));
            }, 0);
            document.getElementById('totalValue').textContent = `$${totalValue.toLocaleString('en-US', {minimumFractionDigits: 2})}`;

        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    async loadRecentTransactions() {
        try {
            const transactions = await this.apiCall('/api/transactions');
            const recentTransactions = transactions.slice(-5).reverse();
            
            const container = document.getElementById('recentTransactions');
            if (recentTransactions.length === 0) {
                container.innerHTML = '<div class="text-center text-muted">No transactions yet</div>';
                return;
            }

            container.innerHTML = recentTransactions.map(transaction => `
                <div class="d-flex justify-between items-center p-3" style="border-bottom: 1px solid var(--border-color);">
                    <div>
                        <div class="font-weight-600">${transaction.product?.name || 'Unknown Product'}</div>
                        <div class="text-muted" style="font-size: 0.875rem;">
                            ${transaction.type === 'in' ? 'Stock In' : 'Stock Out'} • ${this.formatDate(transaction.date)}
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="badge ${transaction.type === 'in' ? 'badge-success' : 'badge-warning'}">
                            ${transaction.type === 'in' ? '+' : '-'}${transaction.quantity}
                        </div>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading recent transactions:', error);
            document.getElementById('recentTransactions').innerHTML = 
                '<div class="text-center text-muted">Error loading transactions</div>';
        }
    }

    async loadLowStockAlerts() {
        try {
            const lowStockItems = await this.apiCall('/api/inventory/low-stock');
            
            const container = document.getElementById('lowStockAlerts');
            const badge = document.getElementById('lowStockBadge');
            
            badge.textContent = lowStockItems.length;
            
            if (lowStockItems.length === 0) {
                container.innerHTML = '<div class="text-center text-success"><i class="fas fa-check-circle"></i> All items well stocked</div>';
                return;
            }

            container.innerHTML = lowStockItems.map(item => `
                <div class="alert alert-warning" style="margin-bottom: 0.5rem; padding: 0.75rem;">
                    <div class="d-flex justify-between items-center">
                        <div>
                            <strong>${item.name}</strong>
                            <div class="text-muted" style="font-size: 0.875rem;">
                                Stock: ${item.stockQuantity} • Threshold: ${item.threshold}
                            </div>
                        </div>
                        <button class="btn btn-warning btn-sm" onclick="dashboard.quickRestock(${item.productId})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error loading low stock alerts:', error);
            document.getElementById('lowStockAlerts').innerHTML = 
                '<div class="text-center text-muted">Error loading alerts</div>';
        }
    }

    async loadSuppliers() {
        try {
            const suppliers = await this.apiCall('/api/suppliers');
            const supplierSelect = document.getElementById('productSupplier');
            
            if (supplierSelect) {
                supplierSelect.innerHTML = '<option value="">No Supplier</option>' +
                    suppliers.map(supplier => 
                        `<option value="${supplier.id}">${supplier.name}</option>`
                    ).join('');
            }
        } catch (error) {
            console.error('Error loading suppliers:', error);
        }
    }

    async loadProducts() {
        try {
            const products = await this.apiCall('/api/products');
            
            // Update stock in/out product selects
            const stockInSelect = document.getElementById('stockInProduct');
            const stockOutSelect = document.getElementById('stockOutProduct');
            
            const productOptions = products.map(product => 
                `<option value="${product.id}">${product.name} (Stock: ${product.stockQuantity})</option>`
            ).join('');

            if (stockInSelect) {
                stockInSelect.innerHTML = '<option value="">Select Product</option>' + productOptions;
            }
            if (stockOutSelect) {
                stockOutSelect.innerHTML = '<option value="">Select Product</option>' + productOptions;
            }

            return products;
        } catch (error) {
            console.error('Error loading products:', error);
            return [];
        }
    }

    async updateAvailableStock(productId) {
        if (!productId) {
            document.getElementById('availableStock').textContent = '0';
            return;
        }

        try {
            const product = await this.apiCall(`/api/products/${productId}`);
            document.getElementById('availableStock').textContent = product.stockQuantity || 0;
        } catch (error) {
            console.error('Error loading product stock:', error);
            document.getElementById('availableStock').textContent = '0';
        }
    }

    // Modal Functions
    async showAddProductModal() {
        await this.loadSuppliers();
        this.showModal('addProductModal');
    }

    async showStockInModal() {
        await this.loadProducts();
        this.showModal('stockInModal');
    }

    async showStockOutModal() {
        await this.loadProducts();
        this.showModal('stockOutModal');
    }

    showAddSupplierModal() {
        this.showModal('addSupplierModal');
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('show');
        document.body.style.overflow = 'auto';
        
        // Reset forms
        const form = document.querySelector(`#${modalId} form`);
        if (form) form.reset();
    }

    // CRUD Operations
    async addProduct() {
        const form = document.getElementById('addProductForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const productData = {
            name: document.getElementById('productName').value.trim(),
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            stockQuantity: parseInt(document.getElementById('productStock').value) || 0,
            threshold: parseInt(document.getElementById('productThreshold').value) || 10,
            supplierId: document.getElementById('productSupplier').value || null
        };

        try {
            this.showLoading('Adding product...');
            await this.apiCall('/api/products', 'POST', productData);
            this.closeModal('addProductModal');
            this.showAlert('Product added successfully!', 'success');
            this.refreshAllData();
        } catch (error) {
            console.error('Error adding product:', error);
            this.showAlert('Error adding product. Please try again.', 'danger');
        } finally {
            this.hideLoading();
        }
    }

    async addSupplier() {
        const form = document.getElementById('addSupplierForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const supplierData = {
            name: document.getElementById('supplierName').value.trim(),
            contactInfo: document.getElementById('supplierContact').value.trim()
        };

        try {
            this.showLoading('Adding supplier...');
            await this.apiCall('/api/suppliers', 'POST', supplierData);
            this.closeModal('addSupplierModal');
            this.showAlert('Supplier added successfully!', 'success');
            this.refreshAllData();
        } catch (error) {
            console.error('Error adding supplier:', error);
            this.showAlert('Error adding supplier. Please try again.', 'danger');
        } finally {
            this.hideLoading();
        }
    }

    async processStockIn() {
        const form = document.getElementById('stockInForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const stockData = {
            productId: parseInt(document.getElementById('stockInProduct').value),
            quantity: parseInt(document.getElementById('stockInQuantity').value)
        };

        try {
            this.showLoading('Processing stock in...');
            await this.apiCall('/api/transactions/stock-in', 'POST', stockData);
            this.closeModal('stockInModal');
            this.showAlert('Stock added successfully!', 'success');
            this.refreshAllData();
        } catch (error) {
            console.error('Error processing stock in:', error);
            this.showAlert('Error processing stock in. Please try again.', 'danger');
        } finally {
            this.hideLoading();
        }
    }

    async processStockOut() {
        const form = document.getElementById('stockOutForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const stockData = {
            productId: parseInt(document.getElementById('stockOutProduct').value),
            quantity: parseInt(document.getElementById('stockOutQuantity').value)
        };

        try {
            this.showLoading('Processing stock out...');
            await this.apiCall('/api/transactions/stock-out', 'POST', stockData);
            this.closeModal('stockOutModal');
            this.showAlert('Stock removed successfully!', 'success');
            this.refreshAllData();
        } catch (error) {
            console.error('Error processing stock out:', error);
            this.showAlert('Error processing stock out. Please try again.', 'danger');
        } finally {
            this.hideLoading();
        }
    }

    async quickRestock(productId) {
        try {
            const product = await this.apiCall(`/api/products/${productId}`);
            
            // Pre-fill stock in modal
            document.getElementById('stockInProduct').value = productId;
            document.getElementById('stockInQuantity').value = product.threshold * 2; // Suggest double the threshold
            
            this.showModal('stockInModal');
        } catch (error) {
            console.error('Error loading product for restock:', error);
            this.showAlert('Error loading product details', 'danger');
        }
    }

    // Page Navigation
    loadPage(page) {
        // Update active nav
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-page="${page}"]`).classList.add('active');

        // Update header title
        const titles = {
            dashboard: 'Dashboard',
            products: 'Products Management',
            suppliers: 'Suppliers Management',
            transactions: 'Transaction History',
            inventory: 'Inventory Status',
            analytics: 'Analytics & Reports',
            reports: 'Reports',
            settings: 'Settings'
        };
        
        document.querySelector('.header-title').textContent = titles[page] || 'Dashboard';

        // Show/hide content
        if (page === 'dashboard') {
            document.getElementById('dashboardContent').style.display = 'block';
            document.getElementById('dynamicContent').style.display = 'none';
            this.loadDashboardData();
        } else {
            document.getElementById('dashboardContent').style.display = 'none';
            document.getElementById('dynamicContent').style.display = 'block';
            this.loadPageContent(page);
        }

        this.currentPage = page;
    }

    async loadPageContent(page) {
        const container = document.getElementById('dynamicContent');
        
        try {
            switch (page) {
                case 'products':
                    container.innerHTML = await this.getProductsPageHTML();
                    await this.loadProductsTable();
                    break;
                case 'suppliers':
                    container.innerHTML = await this.getSuppliersPageHTML();
                    await this.loadSuppliersTable();
                    break;
                case 'transactions':
                    container.innerHTML = await this.getTransactionsPageHTML();
                    await this.loadTransactionsTable();
                    break;
                case 'inventory':
                    container.innerHTML = await this.getInventoryPageHTML();
                    await this.loadInventoryData();
                    break;
                case 'analytics':
                    container.innerHTML = this.getAnalyticsPageHTML();
                    await this.loadAnalyticsData();
                    break;
                case 'reports':
                    container.innerHTML = this.getReportsPageHTML();
                    break;
                case 'settings':
                    container.innerHTML = this.getSettingsPageHTML();
                    break;
                default:
                    container.innerHTML = '<div class="text-center">Page not found</div>';
            }
        } catch (error) {
            console.error(`Error loading ${page} page:`, error);
            container.innerHTML = '<div class="alert alert-danger">Error loading page content</div>';
        }
    }

    // Utility Functions
    async apiCall(endpoint, method = 'GET', data = null) {
        const config = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (data) {
            config.body = JSON.stringify(data);
        }

        const response = await fetch(this.baseURL + endpoint, config);
        
        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`HTTP ${response.status}: ${errorText}`);
        }

        return await response.json();
    }

    showAlert(message, type = 'info') {
        // Remove existing alerts
        document.querySelectorAll('.alert-toast').forEach(alert => alert.remove());

        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-toast`;
        alert.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 10000;
            min-width: 300px;
            animation: slideInRight 0.3s ease;
        `;
        alert.innerHTML = `
            <div class="d-flex justify-between items-center">
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" style="background: none; border: none; font-size: 1.2rem; cursor: pointer;">&times;</button>
            </div>
        `;

        document.body.appendChild(alert);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (alert.parentElement) {
                alert.remove();
            }
        }, 5000);
    }

    showLoading(message = 'Loading...') {
        // Remove existing loading
        document.querySelectorAll('.loading-toast').forEach(loading => loading.remove());

        const loading = document.createElement('div');
        loading.className = 'loading-toast';
        loading.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(255, 255, 255, 0.95);
            padding: 2rem;
            border-radius: 12px;
            box-shadow: var(--shadow-xl);
            z-index: 10001;
            text-align: center;
        `;
        loading.innerHTML = `
            <div class="loading" style="margin: 0 auto 1rem;"></div>
            <div>${message}</div>
        `;

        document.body.appendChild(loading);
    }

    hideLoading() {
        document.querySelectorAll('.loading-toast').forEach(loading => loading.remove());
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD'
        }).format(amount);
    }

    refreshAllData() {
        this.showLoading('Refreshing data...');
        this.loadDashboardData().finally(() => {
            this.hideLoading();
            this.showAlert('Data refreshed successfully!', 'success');
        });
    }

    // Export and Report Functions
    generateReport() {
        this.showAlert('Report generation feature coming soon!', 'info');
    }

    exportData() {
        this.showAlert('Data export feature coming soon!', 'info');
    }

    refreshChart() {
        this.showAlert('Chart refresh feature coming soon!', 'info');
    }

    exportChart() {
        this.showAlert('Chart export feature coming soon!', 'info');
    }

    // Table Loading Functions
    async loadProductsTable() {
        try {
            const products = await this.apiCall('/api/products');
            const tbody = document.getElementById('productsTableBody');
            
            if (products.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">No products found</td></tr>';
                return;
            }

            tbody.innerHTML = products.map(product => {
                const status = product.stockQuantity <= product.threshold ? 
                    '<span class="badge badge-warning">Low Stock</span>' : 
                    '<span class="badge badge-success">In Stock</span>';
                
                return `
                    <tr>
                        <td>${product.id}</td>
                        <td>${product.name}</td>
                        <td>${product.category}</td>
                        <td>$${parseFloat(product.price || 0).toFixed(2)}</td>
                        <td>${product.stockQuantity}</td>
                        <td>${product.threshold}</td>
                        <td>${status}</td>
                        <td>
                            <button class="btn btn-outline btn-sm" onclick="dashboard.editProduct(${product.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="btn btn-danger btn-sm" onclick="dashboard.deleteProduct(${product.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (error) {
            console.error('Error loading products table:', error);
            document.getElementById('productsTableBody').innerHTML = 
                '<tr><td colspan="8" class="text-center text-danger">Error loading products</td></tr>';
        }
    }

    async loadSuppliersTable() {
        try {
            const suppliers = await this.apiCall('/api/suppliers');
            const tbody = document.getElementById('suppliersTableBody');
            
            if (suppliers.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No suppliers found</td></tr>';
                return;
            }

            tbody.innerHTML = suppliers.map(supplier => `
                <tr>
                    <td>${supplier.id}</td>
                    <td>${supplier.name}</td>
                    <td>${supplier.contactInfo}</td>
                    <td>
                        <button class="btn btn-outline btn-sm" onclick="dashboard.editSupplier(${supplier.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="dashboard.deleteSupplier(${supplier.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Error loading suppliers table:', error);
            document.getElementById('suppliersTableBody').innerHTML = 
                '<tr><td colspan="4" class="text-center text-danger">Error loading suppliers</td></tr>';
        }
    }

    async loadTransactionsTable() {
        try {
            const transactions = await this.apiCall('/api/transactions');
            const tbody = document.getElementById('transactionsTableBody');
            
            if (transactions.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">No transactions found</td></tr>';
                return;
            }

            tbody.innerHTML = transactions.map(transaction => `
                <tr>
                    <td>${transaction.id}</td>
                    <td>${transaction.product?.name || 'Unknown'}</td>
                    <td>
                        <span class="badge ${transaction.type === 'in' ? 'badge-success' : 'badge-warning'}">
                            ${transaction.type === 'in' ? 'Stock In' : 'Stock Out'}
                        </span>
                    </td>
                    <td>${transaction.quantity}</td>
                    <td>${this.formatDate(transaction.date)}</td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Error loading transactions table:', error);
            document.getElementById('transactionsTableBody').innerHTML = 
                '<tr><td colspan="5" class="text-center text-danger">Error loading transactions</td></tr>';
        }
    }

    async loadInventoryData() {
        try {
            const [products, inventory] = await Promise.all([
                this.apiCall('/api/products'),
                this.apiCall('/api/inventory/status')
            ]);

            // Load inventory summary
            const summaryContainer = document.getElementById('inventorySummary');
            const totalValue = products.reduce((sum, p) => sum + (p.price * p.stockQuantity), 0);
            
            summaryContainer.innerHTML = `
                <div class="d-flex justify-between items-center p-3" style="border-bottom: 1px solid var(--border-color);">
                    <span>Total Products</span>
                    <strong>${products.length}</strong>
                </div>
                <div class="d-flex justify-between items-center p-3" style="border-bottom: 1px solid var(--border-color);">
                    <span>Total Stock Value</span>
                    <strong>$${totalValue.toFixed(2)}</strong>
                </div>
                <div class="d-flex justify-between items-center p-3">
                    <span>Low Stock Items</span>
                    <strong class="text-warning">${inventory.lowStockCount || 0}</strong>
                </div>
            `;

            // Load inventory table
            const tbody = document.getElementById('inventoryTableBody');
            tbody.innerHTML = products.map(product => {
                const status = product.stockQuantity <= product.threshold ? 
                    '<span class="badge badge-warning">Low Stock</span>' : 
                    '<span class="badge badge-success">In Stock</span>';
                const value = (product.price * product.stockQuantity).toFixed(2);
                
                return `
                    <tr>
                        <td>${product.name}</td>
                        <td>${product.category}</td>
                        <td>${product.stockQuantity}</td>
                        <td>${product.threshold}</td>
                        <td>${status}</td>
                        <td>$${value}</td>
                        <td>
                            <button class="btn btn-success btn-sm" onclick="dashboard.quickRestock(${product.id})">
                                <i class="fas fa-plus"></i> Restock
                            </button>
                        </td>
                    </tr>
                `;
            }).join('');

            // Load alerts
            const lowStockItems = products.filter(p => p.stockQuantity <= p.threshold);
            const alertsContainer = document.getElementById('inventoryAlerts');
            
            if (lowStockItems.length === 0) {
                alertsContainer.innerHTML = '<div class="text-center text-success"><i class="fas fa-check-circle"></i> All items well stocked</div>';
            } else {
                alertsContainer.innerHTML = lowStockItems.map(item => `
                    <div class="alert alert-warning" style="margin-bottom: 0.5rem; padding: 0.75rem;">
                        <div class="d-flex justify-between items-center">
                            <div>
                                <strong>${item.name}</strong>
                                <div class="text-muted" style="font-size: 0.875rem;">
                                    Stock: ${item.stockQuantity} • Threshold: ${item.threshold}
                                </div>
                            </div>
                            <button class="btn btn-warning btn-sm" onclick="dashboard.quickRestock(${item.id})">
                                <i class="fas fa-plus"></i>
                            </button>
                        </div>
                    </div>
                `).join('');
            }
        } catch (error) {
            console.error('Error loading inventory data:', error);
        }
    }

    async loadAnalyticsData() {
        try {
            const [products, transactions] = await Promise.all([
                this.apiCall('/api/products'),
                this.apiCall('/api/transactions')
            ]);

            this.analyticsData = { products, transactions };
            
            // Load analytics stats
            await this.loadAnalyticsStats(products, transactions);
            
            // Load charts
            await this.loadStockLevelsChart(products);
            await this.loadCategoryChart(products);
            await this.loadStockValueChart(products);
            
            // Load restock alerts
            await this.loadRestockAlerts(products);
            
            // Load analytics table
            await this.loadAnalyticsTable(products, transactions);
            
        } catch (error) {
            console.error('Error loading analytics data:', error);
            this.showAlert('Error loading analytics data', 'danger');
        }
    }

    async loadAnalyticsStats(products, transactions) {
        // Calculate total stock value
        const totalValue = products.reduce((sum, p) => sum + (p.price * p.stockQuantity), 0);
        document.getElementById('analyticsStockValue').textContent = this.formatCurrency(totalValue);
        
        // Calculate restock alerts
        const lowStockItems = products.filter(p => p.stockQuantity <= p.threshold);
        document.getElementById('analyticsRestockAlerts').textContent = lowStockItems.length;
        
        // Find top category
        const categoryStats = {};
        products.forEach(p => {
            categoryStats[p.category] = (categoryStats[p.category] || 0) + 1;
        });
        const topCategory = Object.keys(categoryStats).reduce((a, b) => 
            categoryStats[a] > categoryStats[b] ? a : b, 'None');
        document.getElementById('analyticsTopCategory').textContent = topCategory;
        
        // Calculate stock turnover (transactions in last period)
        const recentTransactions = transactions.filter(t => {
            const transactionDate = new Date(t.date);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return transactionDate >= thirtyDaysAgo;
        });
        document.getElementById('analyticsStockTurnover').textContent = recentTransactions.length;
        
        // Update change indicators
        document.getElementById('analyticsValueChange').innerHTML = `
            <i class="fas fa-arrow-up"></i>
            <span>${products.length} products tracked</span>
        `;
        document.getElementById('analyticsRestockChange').innerHTML = `
            <i class="fas fa-${lowStockItems.length > 0 ? 'arrow-up' : 'check'}"></i>
            <span>${lowStockItems.length > 0 ? 'Attention needed' : 'All good'}</span>
        `;
        document.getElementById('analyticsCategoryChange').innerHTML = `
            <i class="fas fa-arrow-up"></i>
            <span>${categoryStats[topCategory]} products</span>
        `;
        document.getElementById('analyticsTurnoverChange').innerHTML = `
            <i class="fas fa-arrow-up"></i>
            <span>Last 30 days</span>
        `;
    }

    async loadStockLevelsChart(products) {
        const ctx = document.getElementById('stockLevelsChart');
        if (!ctx) return;

        // Destroy existing chart if it exists
        if (this.stockChart) {
            this.stockChart.destroy();
        }

        const chartData = {
            labels: products.map(p => p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name),
            datasets: [
                {
                    label: 'Current Stock',
                    data: products.map(p => p.stockQuantity),
                    backgroundColor: products.map(p => 
                        p.stockQuantity <= p.threshold ? 'rgba(245, 158, 11, 0.7)' : 'rgba(34, 197, 94, 0.7)'
                    ),
                    borderColor: products.map(p => 
                        p.stockQuantity <= p.threshold ? 'rgba(245, 158, 11, 1)' : 'rgba(34, 197, 94, 1)'
                    ),
                    borderWidth: 2
                },
                {
                    label: 'Threshold',
                    data: products.map(p => p.threshold),
                    type: 'line',
                    borderColor: 'rgba(239, 68, 68, 1)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    fill: false,
                    pointBackgroundColor: 'rgba(239, 68, 68, 1)',
                    pointBorderColor: 'rgba(239, 68, 68, 1)',
                    pointRadius: 4
                }
            ]
        };

        this.stockChart = new Chart(ctx, {
            type: 'bar',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Stock Levels vs Thresholds'
                    },
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Quantity'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'Products'
                        }
                    }
                }
            }
        });
    }

    async loadCategoryChart(products) {
        const ctx = document.getElementById('categoryChart');
        if (!ctx) return;

        if (this.categoryChart) {
            this.categoryChart.destroy();
        }

        const metric = document.getElementById('categoryMetric')?.value || 'count';
        const categoryData = {};

        products.forEach(p => {
            if (!categoryData[p.category]) {
                categoryData[p.category] = { count: 0, value: 0, quantity: 0 };
            }
            categoryData[p.category].count++;
            categoryData[p.category].value += p.price * p.stockQuantity;
            categoryData[p.category].quantity += p.stockQuantity;
        });

        const labels = Object.keys(categoryData);
        const data = labels.map(category => categoryData[category][metric]);
        const colors = [
            'rgba(37, 99, 235, 0.8)',
            'rgba(34, 197, 94, 0.8)',
            'rgba(245, 158, 11, 0.8)',
            'rgba(239, 68, 68, 0.8)',
            'rgba(168, 85, 247, 0.8)',
            'rgba(6, 182, 212, 0.8)'
        ];

        this.categoryChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: colors.slice(0, labels.length),
                    borderColor: colors.slice(0, labels.length).map(color => color.replace('0.8', '1')),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: `Categories ${metric === 'count' ? 'by Count' : metric === 'value' ? 'by Value' : 'by Quantity'}`
                    },
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }

    async loadStockValueChart(products) {
        const ctx = document.getElementById('stockValueChart');
        if (!ctx) return;

        if (this.valueChart) {
            this.valueChart.destroy();
        }

        const sortedProducts = products
            .map(p => ({ ...p, value: p.price * p.stockQuantity }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 10); // Top 10 by value

        this.valueChart = new Chart(ctx, {
            type: 'horizontalBar',
            data: {
                labels: sortedProducts.map(p => p.name.length > 20 ? p.name.substring(0, 20) + '...' : p.name),
                datasets: [{
                    label: 'Stock Value ($)',
                    data: sortedProducts.map(p => p.value),
                    backgroundColor: 'rgba(37, 99, 235, 0.7)',
                    borderColor: 'rgba(37, 99, 235, 1)',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'Top Products by Stock Value'
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        title: {
                            display: true,
                            text: 'Value ($)'
                        }
                    }
                }
            }
        });
    }

    async loadRestockAlerts(products) {
        const lowStockItems = products.filter(p => p.stockQuantity <= p.threshold);
        const container = document.getElementById('restockAlertsPanel');
        const badge = document.getElementById('restockAlertsCount');
        
        badge.textContent = lowStockItems.length;
        
        if (lowStockItems.length === 0) {
            container.innerHTML = `
                <div class="text-center text-success">
                    <i class="fas fa-check-circle" style="font-size: 2rem; margin-bottom: 1rem;"></i>
                    <h5>All Good!</h5>
                    <p class="text-muted">No items need restocking</p>
                </div>
            `;
            return;
        }

        container.innerHTML = lowStockItems.map(item => {
            const urgency = item.stockQuantity === 0 ? 'critical' : 
                           item.stockQuantity <= item.threshold * 0.5 ? 'high' : 'medium';
            const urgencyClass = urgency === 'critical' ? 'danger' : 
                               urgency === 'high' ? 'warning' : 'info';
            
            return `
                <div class="alert alert-${urgencyClass}" style="margin-bottom: 1rem; padding: 1rem;">
                    <div class="d-flex justify-between items-center">
                        <div>
                            <strong>${item.name}</strong>
                            <div class="text-muted" style="font-size: 0.875rem;">
                                Stock: ${item.stockQuantity} / Threshold: ${item.threshold}
                            </div>
                            <div class="badge badge-${urgencyClass}" style="margin-top: 0.5rem;">
                                ${urgency.toUpperCase()} PRIORITY
                            </div>
                        </div>
                        <button class="btn btn-${urgencyClass} btn-sm" onclick="dashboard.quickRestock(${item.id})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    async loadAnalyticsTable(products, transactions) {
        const tbody = document.getElementById('analyticsTableBody');
        if (!tbody) return;

        // Calculate trends based on recent transactions
        const productTrends = {};
        transactions.forEach(t => {
            if (!productTrends[t.product?.id]) {
                productTrends[t.product?.id] = { in: 0, out: 0 };
            }
            if (t.type === 'in') productTrends[t.product.id].in += t.quantity;
            else productTrends[t.product.id].out += t.quantity;
        });

        this.analyticsTableData = products.map(product => {
            const value = product.price * product.stockQuantity;
            const ratio = product.threshold > 0 ? (product.stockQuantity / product.threshold) : 0;
            const trend = productTrends[product.id] || { in: 0, out: 0 };
            const trendDirection = trend.in > trend.out ? 'up' : trend.out > trend.in ? 'down' : 'stable';
            
            return {
                ...product,
                value: value,
                ratio: ratio,
                trend: trendDirection,
                trendData: trend
            };
        });

        this.renderAnalyticsTable();
    }

    renderAnalyticsTable() {
        const tbody = document.getElementById('analyticsTableBody');
        if (!tbody || !this.analyticsTableData) return;

        const searchTerm = document.getElementById('analyticsSearch')?.value.toLowerCase() || '';
        const filter = document.getElementById('analyticsFilter')?.value || 'all';

        let filteredData = this.analyticsTableData.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm) || 
                                item.category.toLowerCase().includes(searchTerm);
            
            let matchesFilter = true;
            switch (filter) {
                case 'low':
                    matchesFilter = item.stockQuantity <= item.threshold;
                    break;
                case 'normal':
                    matchesFilter = item.stockQuantity > item.threshold;
                    break;
                case 'high':
                    matchesFilter = item.value > 1000; // High value items
                    break;
            }
            
            return matchesSearch && matchesFilter;
        });

        tbody.innerHTML = filteredData.map(item => {
            const status = item.stockQuantity <= item.threshold ? 
                '<span class="badge badge-warning">Low Stock</span>' : 
                '<span class="badge badge-success">In Stock</span>';
            
            const trendIcon = item.trend === 'up' ? 'fa-arrow-up text-success' :
                            item.trend === 'down' ? 'fa-arrow-down text-danger' :
                            'fa-minus text-muted';
            
            const ratioColor = item.ratio < 1 ? 'text-danger' : 
                             item.ratio < 2 ? 'text-warning' : 'text-success';
            
            return `
                <tr>
                    <td>${item.name}</td>
                    <td>${item.category}</td>
                    <td>${item.stockQuantity}</td>
                    <td>${item.threshold}</td>
                    <td>$${item.value.toFixed(2)}</td>
                    <td class="${ratioColor}">${item.ratio.toFixed(2)}x</td>
                    <td>${status}</td>
                    <td>
                        <i class="fas ${trendIcon}"></i>
                        <small class="text-muted">${item.trendData.in}↑ ${item.trendData.out}↓</small>
                    </td>
                    <td>
                        <button class="btn btn-outline btn-sm" onclick="dashboard.viewProductAnalytics(${item.id})">
                            <i class="fas fa-chart-line"></i>
                        </button>
                        <button class="btn btn-success btn-sm" onclick="dashboard.quickRestock(${item.id})">
                            <i class="fas fa-plus"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // Additional CRUD functions
    async editProduct(id) {
        this.showAlert('Edit product feature coming soon!', 'info');
    }

    async deleteProduct(id) {
        if (!confirm('Are you sure you want to delete this product?')) return;
        
        try {
            await this.apiCall(`/api/products/${id}`, 'DELETE');
            this.showAlert('Product deleted successfully!', 'success');
            this.loadProductsTable();
            this.loadDashboardData();
        } catch (error) {
            console.error('Error deleting product:', error);
            this.showAlert('Error deleting product', 'danger');
        }
    }

    async editSupplier(id) {
        this.showAlert('Edit supplier feature coming soon!', 'info');
    }

    async deleteSupplier(id) {
        if (!confirm('Are you sure you want to delete this supplier?')) return;
        
        try {
            await this.apiCall(`/api/suppliers/${id}`, 'DELETE');
            this.showAlert('Supplier deleted successfully!', 'success');
            this.loadSuppliersTable();
            this.loadDashboardData();
        } catch (error) {
            console.error('Error deleting supplier:', error);
            this.showAlert('Error deleting supplier', 'danger');
        }
    }

    exportProducts() {
        this.showAlert('Export products feature coming soon!', 'info');
    }

    // Analytics-specific methods
    refreshStockChart() {
        if (this.analyticsData?.products) {
            this.loadStockLevelsChart(this.analyticsData.products);
            this.showAlert('Stock chart refreshed!', 'success');
        }
    }

    exportStockChart() {
        if (this.stockChart) {
            const link = document.createElement('a');
            link.download = 'stock-levels-chart.png';
            link.href = this.stockChart.toBase64Image();
            link.click();
            this.showAlert('Chart exported successfully!', 'success');
        }
    }

    updateCategoryChart() {
        if (this.analyticsData?.products) {
            this.loadCategoryChart(this.analyticsData.products);
        }
    }

    refreshValueChart() {
        if (this.analyticsData?.products) {
            this.loadStockValueChart(this.analyticsData.products);
            this.showAlert('Value chart refreshed!', 'success');
        }
    }

    filterAnalyticsTable() {
        this.renderAnalyticsTable();
    }

    sortAnalyticsTable(column) {
        if (!this.analyticsTableData) return;

        // Toggle sort direction
        if (this.sortColumn === column) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortColumn = column;
            this.sortDirection = 'asc';
        }

        this.analyticsTableData.sort((a, b) => {
            let valueA, valueB;
            
            switch (column) {
                case 'name':
                    valueA = a.name.toLowerCase();
                    valueB = b.name.toLowerCase();
                    break;
                case 'category':
                    valueA = a.category.toLowerCase();
                    valueB = b.category.toLowerCase();
                    break;
                case 'stock':
                    valueA = a.stockQuantity;
                    valueB = b.stockQuantity;
                    break;
                case 'threshold':
                    valueA = a.threshold;
                    valueB = b.threshold;
                    break;
                case 'value':
                    valueA = a.value;
                    valueB = b.value;
                    break;
                case 'ratio':
                    valueA = a.ratio;
                    valueB = b.ratio;
                    break;
                default:
                    return 0;
            }

            if (valueA < valueB) return this.sortDirection === 'asc' ? -1 : 1;
            if (valueA > valueB) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        this.renderAnalyticsTable();

        // Update sort indicators
        document.querySelectorAll('#analyticsTable th i').forEach(icon => {
            icon.className = 'fas fa-sort';
        });
        
        const currentHeader = document.querySelector(`#analyticsTable th[onclick*="${column}"] i`);
        if (currentHeader) {
            currentHeader.className = `fas fa-sort-${this.sortDirection === 'asc' ? 'up' : 'down'}`;
        }
    }

    viewProductAnalytics(productId) {
        this.showAlert('Detailed product analytics coming soon!', 'info');
    }

    async generateInsights() {
        if (!this.analyticsData) {
            this.showAlert('Please wait for analytics data to load', 'warning');
            return;
        }

        const { products, transactions } = this.analyticsData;
        const container = document.getElementById('performanceInsights');
        
        this.showLoading('Generating insights...');

        // Simulate analysis time
        setTimeout(() => {
            const insights = this.calculateInsights(products, transactions);
            
            container.innerHTML = `
                <div class="row">
                    <div class="col-md-6">
                        <h5><i class="fas fa-lightbulb text-warning"></i> Key Insights</h5>
                        ${insights.keyInsights.map(insight => `
                            <div class="alert alert-${insight.type}" style="margin-bottom: 1rem;">
                                <strong>${insight.title}</strong><br>
                                ${insight.description}
                            </div>
                        `).join('')}
                    </div>
                    <div class="col-md-6">
                        <h5><i class="fas fa-chart-pie text-info"></i> Performance Metrics</h5>
                        <div class="card">
                            <div class="card-body">
                                ${insights.metrics.map(metric => `
                                    <div class="d-flex justify-between items-center p-2" style="border-bottom: 1px solid var(--border-color);">
                                        <span>${metric.label}</span>
                                        <strong class="text-${metric.color}">${metric.value}</strong>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 2rem;">
                    <h5><i class="fas fa-recommendations text-success"></i> Recommendations</h5>
                    <div class="row">
                        ${insights.recommendations.map(rec => `
                            <div class="col-md-4">
                                <div class="card">
                                    <div class="card-body text-center">
                                        <i class="fas ${rec.icon}" style="font-size: 2rem; color: var(--${rec.color}-color); margin-bottom: 1rem;"></i>
                                        <h6>${rec.title}</h6>
                                        <p class="text-muted" style="font-size: 0.875rem;">${rec.description}</p>
                                        <button class="btn btn-${rec.color} btn-sm" onclick="${rec.action}">
                                            ${rec.buttonText}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
            
            this.hideLoading();
            this.showAlert('Insights generated successfully!', 'success');
        }, 2000);
    }

    calculateInsights(products, transactions) {
        const totalValue = products.reduce((sum, p) => sum + (p.price * p.stockQuantity), 0);
        const lowStockItems = products.filter(p => p.stockQuantity <= p.threshold);
        const highValueItems = products.filter(p => (p.price * p.stockQuantity) > 1000);
        const recentTransactions = transactions.filter(t => {
            const date = new Date(t.date);
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            return date >= sevenDaysAgo;
        });

        // Category analysis
        const categoryStats = {};
        products.forEach(p => {
            if (!categoryStats[p.category]) {
                categoryStats[p.category] = { count: 0, value: 0 };
            }
            categoryStats[p.category].count++;
            categoryStats[p.category].value += p.price * p.stockQuantity;
        });

        const topCategory = Object.keys(categoryStats).reduce((a, b) => 
            categoryStats[a].value > categoryStats[b].value ? a : b, 'None');

        const insights = {
            keyInsights: [
                {
                    type: 'info',
                    title: 'Inventory Health',
                    description: `${products.length} products tracked with total value of ${this.formatCurrency(totalValue)}. ${lowStockItems.length} items need attention.`
                },
                {
                    type: lowStockItems.length > 0 ? 'warning' : 'success',
                    title: 'Stock Status',
                    description: lowStockItems.length > 0 ? 
                        `${lowStockItems.length} products are below threshold and need restocking.` :
                        'All products are adequately stocked above threshold levels.'
                },
                {
                    type: 'info',
                    title: 'Recent Activity',
                    description: `${recentTransactions.length} transactions recorded in the last 7 days.`
                }
            ],
            metrics: [
                { label: 'Stock Turnover Rate', value: `${((recentTransactions.length / products.length) * 100).toFixed(1)}%`, color: 'primary' },
                { label: 'Average Stock Value', value: this.formatCurrency(totalValue / products.length), color: 'success' },
                { label: 'Low Stock Ratio', value: `${((lowStockItems.length / products.length) * 100).toFixed(1)}%`, color: lowStockItems.length > 0 ? 'warning' : 'success' },
                { label: 'Top Category', value: topCategory, color: 'info' },
                { label: 'High Value Items', value: highValueItems.length, color: 'primary' }
            ],
            recommendations: []
        };

        // Generate recommendations
        if (lowStockItems.length > 0) {
            insights.recommendations.push({
                title: 'Restock Alert',
                description: `${lowStockItems.length} items need immediate restocking`,
                icon: 'fa-exclamation-triangle',
                color: 'warning',
                buttonText: 'View Items',
                action: 'dashboard.loadPage("inventory")'
            });
        }

        if (highValueItems.length > 0) {
            insights.recommendations.push({
                title: 'High Value Items',
                description: `Monitor ${highValueItems.length} high-value products closely`,
                icon: 'fa-gem',
                color: 'primary',
                buttonText: 'Analyze',
                action: 'dashboard.filterHighValueItems()'
            });
        }

        insights.recommendations.push({
            title: 'Optimize Inventory',
            description: 'Review thresholds and adjust based on demand patterns',
            icon: 'fa-cogs',
            color: 'success',
            buttonText: 'Optimize',
            action: 'dashboard.showOptimizationTips()'
        });

        return insights;
    }

    filterHighValueItems() {
        this.loadPage('analytics');
        setTimeout(() => {
            document.getElementById('analyticsFilter').value = 'high';
            this.filterAnalyticsTable();
        }, 500);
    }

    showOptimizationTips() {
        this.showAlert('Optimization recommendations: Review products with low turnover, adjust thresholds based on demand patterns, and consider bulk purchasing for frequently used items.', 'info');
    }
}

// Page HTML Templates
InventoryDashboard.prototype.getProductsPageHTML = function() {
    return `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Products Management</h3>
                <div class="d-flex gap-2">
                    <button class="btn btn-primary" onclick="dashboard.showAddProductModal()">
                        <i class="fas fa-plus"></i> Add Product
                    </button>
                    <button class="btn btn-outline" onclick="dashboard.exportProducts()">
                        <i class="fas fa-download"></i> Export
                    </button>
                </div>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Stock</th>
                                <th>Threshold</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="productsTableBody">
                            <tr>
                                <td colspan="8" class="text-center">
                                    <i class="fas fa-spinner fa-spin"></i> Loading products...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getSuppliersPageHTML = function() {
    return `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Suppliers Management</h3>
                <div class="d-flex gap-2">
                    <button class="btn btn-primary" onclick="dashboard.showAddSupplierModal()">
                        <i class="fas fa-plus"></i> Add Supplier
                    </button>
                </div>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Name</th>
                                <th>Contact Info</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="suppliersTableBody">
                            <tr>
                                <td colspan="4" class="text-center">
                                    <i class="fas fa-spinner fa-spin"></i> Loading suppliers...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getTransactionsPageHTML = function() {
    return `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Transaction History</h3>
                <div class="d-flex gap-2">
                    <button class="btn btn-success" onclick="dashboard.showStockInModal()">
                        <i class="fas fa-arrow-down"></i> Stock In
                    </button>
                    <button class="btn btn-warning" onclick="dashboard.showStockOutModal()">
                        <i class="fas fa-arrow-up"></i> Stock Out
                    </button>
                </div>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Product</th>
                                <th>Type</th>
                                <th>Quantity</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody id="transactionsTableBody">
                            <tr>
                                <td colspan="5" class="text-center">
                                    <i class="fas fa-spinner fa-spin"></i> Loading transactions...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getInventoryPageHTML = function() {
    return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Inventory Summary</h3>
                </div>
                <div class="card-body" id="inventorySummary">
                    <i class="fas fa-spinner fa-spin"></i> Loading summary...
                </div>
            </div>
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Low Stock Alerts</h3>
                </div>
                <div class="card-body" id="inventoryAlerts">
                    <i class="fas fa-spinner fa-spin"></i> Loading alerts...
                </div>
            </div>
        </div>
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">All Products Stock Status</h3>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Current Stock</th>
                                <th>Threshold</th>
                                <th>Status</th>
                                <th>Value</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="inventoryTableBody">
                            <tr>
                                <td colspan="7" class="text-center">
                                    <i class="fas fa-spinner fa-spin"></i> Loading inventory...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getAnalyticsPageHTML = function() {
    return `
        <!-- Analytics Header Stats -->
        <div class="stats-grid" style="margin-bottom: 2rem;">
            <div class="stat-card">
                <div class="stat-header">
                    <span class="stat-title">Total Stock Value</span>
                    <div class="stat-icon bg-success">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                </div>
                <div class="stat-value" id="analyticsStockValue">$0</div>
                <div class="stat-change" id="analyticsValueChange">
                    <i class="fas fa-sync fa-spin"></i>
                    <span>Calculating...</span>
                </div>
            </div>
            <div class="stat-card warning">
                <div class="stat-header">
                    <span class="stat-title">Restock Alerts</span>
                    <div class="stat-icon bg-warning">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                </div>
                <div class="stat-value" id="analyticsRestockAlerts">0</div>
                <div class="stat-change" id="analyticsRestockChange">
                    <i class="fas fa-sync fa-spin"></i>
                    <span>Loading...</span>
                </div>
            </div>
            <div class="stat-card info">
                <div class="stat-header">
                    <span class="stat-title">Top Category</span>
                    <div class="stat-icon bg-info">
                        <i class="fas fa-tags"></i>
                    </div>
                </div>
                <div class="stat-value" id="analyticsTopCategory">-</div>
                <div class="stat-change" id="analyticsCategoryChange">
                    <i class="fas fa-sync fa-spin"></i>
                    <span>Analyzing...</span>
                </div>
            </div>
            <div class="stat-card danger">
                <div class="stat-header">
                    <span class="stat-title">Stock Turnover</span>
                    <div class="stat-icon bg-danger">
                        <i class="fas fa-exchange-alt"></i>
                    </div>
                </div>
                <div class="stat-value" id="analyticsStockTurnover">0</div>
                <div class="stat-change" id="analyticsTurnoverChange">
                    <i class="fas fa-sync fa-spin"></i>
                    <span>Computing...</span>
                </div>
            </div>
        </div>

        <!-- Charts and Analysis Section -->
        <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 2rem; margin-bottom: 2rem;">
            <!-- Stock Level Trends Chart -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Real-Time Stock Levels</h3>
                    <div class="d-flex gap-2">
                        <button class="btn btn-outline btn-sm" onclick="dashboard.refreshStockChart()">
                            <i class="fas fa-sync-alt"></i> Refresh
                        </button>
                        <button class="btn btn-outline btn-sm" onclick="dashboard.exportStockChart()">
                            <i class="fas fa-download"></i> Export
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    <canvas id="stockLevelsChart" style="max-height: 400px;"></canvas>
                </div>
            </div>

            <!-- Restock Alerts Panel -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Restock Alerts</h3>
                    <span class="badge badge-warning" id="restockAlertsCount">0</span>
                </div>
                <div class="card-body" id="restockAlertsPanel">
                    <div class="text-center text-muted">
                        <i class="fas fa-spinner fa-spin"></i>
                        Loading alerts...
                    </div>
                </div>
            </div>
        </div>

        <!-- Category Distribution and Stock Value Charts -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
            <!-- Category Distribution Pie Chart -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Category Distribution</h3>
                    <div class="d-flex gap-2">
                        <select class="form-control form-select" id="categoryMetric" onchange="dashboard.updateCategoryChart()" style="width: auto;">
                            <option value="count">By Product Count</option>
                            <option value="value">By Stock Value</option>
                            <option value="quantity">By Quantity</option>
                        </select>
                    </div>
                </div>
                <div class="card-body">
                    <canvas id="categoryChart" style="max-height: 300px;"></canvas>
                </div>
            </div>

            <!-- Stock Value Trends -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Stock Value by Product</h3>
                    <button class="btn btn-outline btn-sm" onclick="dashboard.refreshValueChart()">
                        <i class="fas fa-sync-alt"></i>
                    </button>
                </div>
                <div class="card-body">
                    <canvas id="stockValueChart" style="max-height: 300px;"></canvas>
                </div>
            </div>
        </div>

        <!-- Detailed Analytics Table -->
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Detailed Stock Analysis</h3>
                <div class="d-flex gap-2">
                    <input type="text" class="form-control" placeholder="Search products..." id="analyticsSearch" style="width: 200px;" onkeyup="dashboard.filterAnalyticsTable()">
                    <select class="form-control form-select" id="analyticsFilter" onchange="dashboard.filterAnalyticsTable()" style="width: 150px;">
                        <option value="all">All Products</option>
                        <option value="low">Low Stock</option>
                        <option value="normal">Normal Stock</option>
                        <option value="high">High Value</option>
                    </select>
                </div>
            </div>
            <div class="card-body">
                <div class="table-container">
                    <table class="table" id="analyticsTable">
                        <thead>
                            <tr>
                                <th onclick="dashboard.sortAnalyticsTable('name')" style="cursor: pointer;">
                                    Product <i class="fas fa-sort"></i>
                                </th>
                                <th onclick="dashboard.sortAnalyticsTable('category')" style="cursor: pointer;">
                                    Category <i class="fas fa-sort"></i>
                                </th>
                                <th onclick="dashboard.sortAnalyticsTable('stock')" style="cursor: pointer;">
                                    Current Stock <i class="fas fa-sort"></i>
                                </th>
                                <th onclick="dashboard.sortAnalyticsTable('threshold')" style="cursor: pointer;">
                                    Threshold <i class="fas fa-sort"></i>
                                </th>
                                <th onclick="dashboard.sortAnalyticsTable('value')" style="cursor: pointer;">
                                    Stock Value <i class="fas fa-sort"></i>
                                </th>
                                <th onclick="dashboard.sortAnalyticsTable('ratio')" style="cursor: pointer;">
                                    Stock Ratio <i class="fas fa-sort"></i>
                                </th>
                                <th>Status</th>
                                <th>Trend</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="analyticsTableBody">
                            <tr>
                                <td colspan="9" class="text-center">
                                    <i class="fas fa-spinner fa-spin"></i> Loading analytics data...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- Performance Insights -->
        <div class="card" style="margin-top: 2rem;">
            <div class="card-header">
                <h3 class="card-title">Performance Insights</h3>
                <button class="btn btn-primary btn-sm" onclick="dashboard.generateInsights()">
                    <i class="fas fa-lightbulb"></i> Generate Insights
                </button>
            </div>
            <div class="card-body" id="performanceInsights">
                <div class="text-center text-muted">
                    <i class="fas fa-chart-line" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
                    Click "Generate Insights" to analyze your inventory performance
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getReportsPageHTML = function() {
    return `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Generate Reports</h3>
            </div>
            <div class="card-body">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 2rem;">
                    <div class="card">
                        <div class="card-body text-center">
                            <i class="fas fa-file-pdf" style="font-size: 3rem; color: var(--danger-color); margin-bottom: 1rem;"></i>
                            <h5>Inventory Report</h5>
                            <p class="text-muted">Complete inventory status and stock levels</p>
                            <button class="btn btn-danger">Generate PDF</button>
                        </div>
                    </div>
                    <div class="card">
                        <div class="card-body text-center">
                            <i class="fas fa-file-excel" style="font-size: 3rem; color: var(--success-color); margin-bottom: 1rem;"></i>
                            <h5>Transaction Report</h5>
                            <p class="text-muted">All stock in/out transactions</p>
                            <button class="btn btn-success">Generate Excel</button>
                        </div>
                    </div>
                    <div class="card">
                        <div class="card-body text-center">
                            <i class="fas fa-file-csv" style="font-size: 3rem; color: var(--info-color); margin-bottom: 1rem;"></i>
                            <h5>Low Stock Report</h5>
                            <p class="text-muted">Items below threshold levels</p>
                            <button class="btn btn-info">Generate CSV</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
};

InventoryDashboard.prototype.getSettingsPageHTML = function() {
    return `
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">System Settings</h3>
            </div>
            <div class="card-body">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem;">
                    <div>
                        <h5>General Settings</h5>
                        <div class="form-group">
                            <label class="form-label">Default Low Stock Threshold</label>
                            <input type="number" class="form-control" value="10">
                        </div>
                        <div class="form-group">
                            <label class="form-label">Currency</label>
                            <select class="form-control form-select">
                                <option>USD ($)</option>
                                <option>EUR (€)</option>
                                <option>GBP (£)</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <h5>Notifications</h5>
                        <div class="form-group">
                            <label class="form-label">
                                <input type="checkbox" checked> Low stock alerts
                            </label>
                        </div>
                        <div class="form-group">
                            <label class="form-label">
                                <input type="checkbox" checked> Email notifications
                            </label>
                        </div>
                    </div>
                </div>
                <div style="margin-top: 2rem;">
                    <button class="btn btn-primary">Save Settings</button>
                    <button class="btn btn-outline">Reset to Defaults</button>
                </div>
            </div>
        </div>
    `;
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new InventoryDashboard();
});

// Global functions for onclick handlers
function showAddProductModal() { window.dashboard.showAddProductModal(); }
function showStockInModal() { window.dashboard.showStockInModal(); }
function showStockOutModal() { window.dashboard.showStockOutModal(); }
function showAddSupplierModal() { window.dashboard.showAddSupplierModal(); }
function closeModal(modalId) { window.dashboard.closeModal(modalId); }
function addProduct() { window.dashboard.addProduct(); }
function addSupplier() { window.dashboard.addSupplier(); }
function processStockIn() { window.dashboard.processStockIn(); }
function processStockOut() { window.dashboard.processStockOut(); }
function loadPage(page) { window.dashboard.loadPage(page); }
function generateReport() { window.dashboard.generateReport(); }
function exportData() { window.dashboard.exportData(); }
function refreshChart() { window.dashboard.refreshChart(); }
function exportChart() { window.dashboard.exportChart(); }
