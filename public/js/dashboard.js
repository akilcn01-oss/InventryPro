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
        // Placeholder for analytics data loading
        this.showAlert('Analytics data loading...', 'info');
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
        <div class="stats-grid" style="margin-bottom: 2rem;">
            <div class="stat-card">
                <div class="stat-header">
                    <span class="stat-title">Total Revenue</span>
                    <div class="stat-icon bg-success">
                        <i class="fas fa-chart-line"></i>
                    </div>
                </div>
                <div class="stat-value">$0</div>
                <div class="stat-change positive">
                    <i class="fas fa-arrow-up"></i>
                    <span>Coming soon</span>
                </div>
            </div>
            <div class="stat-card">
                <div class="stat-header">
                    <span class="stat-title">Top Category</span>
                    <div class="stat-icon bg-info">
                        <i class="fas fa-tags"></i>
                    </div>
                </div>
                <div class="stat-value">Electronics</div>
                <div class="stat-change positive">
                    <i class="fas fa-arrow-up"></i>
                    <span>Most products</span>
                </div>
            </div>
        </div>
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Analytics Dashboard</h3>
            </div>
            <div class="card-body text-center" style="padding: 4rem;">
                <i class="fas fa-chart-bar" style="font-size: 4rem; color: var(--text-secondary); margin-bottom: 2rem;"></i>
                <h4>Advanced Analytics Coming Soon</h4>
                <p class="text-muted">Detailed charts, trends, and insights will be available in the next update.</p>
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
