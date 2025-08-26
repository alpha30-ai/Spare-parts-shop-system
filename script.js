// نظام إدارة محل قطع غيار السيارات
class CarPartsSystem {
    constructor() {
        this.currentUser = null;
        this.products = this.loadData('products') || [];
        this.sales = this.loadData('sales') || [];
        this.users = this.loadData('users') || [
            { username: 'admin', password: 'admin123', name: 'المدير العام' },
            { username: 'manager', password: 'manager123', name: 'مدير المحل' }
        ];

        // استعادة البيانات التلقائية
        this.autoRestoreData();

        // استعادة جلسة المستخدم
        this.restoreUserSession();

        // تهيئة النظام
        this.init();

        // حفظ تلقائي كل 5 دقائق
        setInterval(() => {
            this.saveAllData();
        }, 300000);

        // حفظ البيانات عند إغلاق الصفحة
        window.addEventListener('beforeunload', () => {
            this.saveAllData();
        });

        // حفظ البيانات عند فقدان التركيز على النافذة
        window.addEventListener('blur', () => {
            this.saveAllData();
        });

        // حفظ البيانات عند تغيير الصفحة أو إغلاق التبويب
        window.addEventListener('pagehide', () => {
            this.saveAllData();
        });

        // حفظ البيانات عند تغيير حالة الرؤية
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                this.saveAllData();
            }
        });
    }

    // تهيئة النظام
    init() {
        this.setupEventListeners();
        this.updateDashboard();
        this.renderProducts();
        this.renderSales();
    }

    // إعداد مستمعي الأحداث
    setupEventListeners() {
        // تسجيل الدخول
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // تسجيل الخروج
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });

        // التنقل في القائمة الجانبية
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', () => {
                this.navigateToPage(item.dataset.page);
            });
        });

        // نموذج إضافة منتج
        document.getElementById('productForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct();
        });

        // نموذج تعديل منتج
        document.getElementById('editProductForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateProduct();
        });

        // نموذج تسجيل بيع
        document.getElementById('saleForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addSale();
        });

        // تحديث بيانات البيع عند تغيير المنتج أو الكمية
        document.getElementById('saleProduct').addEventListener('change', () => {
            this.updateSaleInfo();
        });

        document.getElementById('saleQuantity').addEventListener('input', () => {
            this.updateSaleInfo();
        });

        // البحث والتصفية للمنتجات
        document.getElementById('searchProducts').addEventListener('input', () => {
            this.filterProducts();
        });

        document.getElementById('filterCategory').addEventListener('change', () => {
            this.filterProducts();
        });

        // البحث والتصفية للمبيعات
        document.getElementById('searchSales').addEventListener('input', () => {
            this.filterSales();
        });

        document.getElementById('filterDateFrom').addEventListener('change', () => {
            this.filterSales();
        });

        document.getElementById('filterDateTo').addEventListener('change', () => {
            this.filterSales();
        });

        // إغلاق النافذة المنبثقة
        document.querySelector('.close').addEventListener('click', () => {
            this.closeEditModal();
        });

        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('editModal')) {
                this.closeEditModal();
            }
        });
    }

    // حفظ البيانات في التخزين المحلي
    saveData(key, data) {
        try {
            localStorage.setItem(`carPartsSystem_${key}`, JSON.stringify(data));
            // نسخة احتياطية إضافية
            localStorage.setItem(`carPartsSystem_${key}_backup`, JSON.stringify({
                data: data,
                timestamp: new Date().toISOString(),
                version: '1.0'
            }));
        } catch (error) {
            console.error('خطأ في حفظ البيانات:', error);
            this.showAlert('خطأ في حفظ البيانات', 'error');
        }
    }

    // تحميل البيانات من التخزين المحلي
    loadData(key) {
        try {
            const data = localStorage.getItem(`carPartsSystem_${key}`);
            if (data) {
                return JSON.parse(data);
            }
            
            // محاولة استرداد النسخة الاحتياطية
            const backup = localStorage.getItem(`carPartsSystem_${key}_backup`);
            if (backup) {
                const backupData = JSON.parse(backup);
                return backupData.data;
            }
            
            return null;
        } catch (error) {
            console.error('خطأ في تحميل البيانات:', error);
            return null;
        }
    }

    // تسجيل الدخول
    handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        const user = this.users.find(u => u.username === username && u.password === password);

        if (user) {
            this.currentUser = user;

            // حفظ المستخدم في localStorage للحفاظ على الجلسة
            localStorage.setItem('currentUser', JSON.stringify(user));

            // تحديث معلومات المستخدم في الواجهة
            this.updateUserInfo();

            document.getElementById('loginScreen').classList.add('hidden');
            document.getElementById('mainSystem').classList.remove('hidden');
            this.updateDashboard();
            this.showAlert('تم تسجيل الدخول بنجاح', 'success');
        } else {
            this.showAlert('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
        }
    }

    // تحديث معلومات المستخدم في الواجهة
    updateUserInfo() {
        if (this.currentUser) {
            document.getElementById('currentUser').textContent = `مرحباً، ${this.currentUser.name}`;
        }
    }

    // تسجيل الخروج
    handleLogout() {
        if (confirm('هل أنت متأكد من تسجيل الخروج؟ سيتم حفظ جميع البيانات تلقائياً.')) {
            // حفظ البيانات قبل الخروج
            this.saveAllData();

            // إزالة معلومات المستخدم الحالي
            localStorage.removeItem('currentUser');
            this.currentUser = null;

            // العودة لشاشة تسجيل الدخول
            document.getElementById('loginScreen').classList.remove('hidden');
            document.getElementById('mainSystem').classList.add('hidden');
            document.getElementById('loginForm').reset();

            this.showAlert('تم تسجيل الخروج وحفظ البيانات بنجاح', 'success');
        }
    }

    // حفظ جميع البيانات مع نسخ احتياطية متعددة
    saveAllData() {
        try {
            // حفظ البيانات الأساسية
            this.saveData('products', this.products);
            this.saveData('sales', this.sales);

            // إنشاء نسخة احتياطية شاملة
            const backupData = {
                products: this.products,
                sales: this.sales,
                activities: this.loadData('activities') || [],
                users: this.users,
                exportDate: new Date().toISOString(),
                version: '2.0',
                systemInfo: {
                    userAgent: navigator.userAgent,
                    timestamp: Date.now(),
                    location: window.location.href,
                    lastUser: this.currentUser ? this.currentUser.username : 'unknown'
                }
            };

            // حفظ النسخة الاحتياطية الرئيسية
            localStorage.setItem('carPartsSystemBackup', JSON.stringify(backupData));

            // حفظ نسخة احتياطية يومية
            const dateKey = `carPartsSystemBackup_${new Date().toISOString().split('T')[0]}`;
            localStorage.setItem(dateKey, JSON.stringify(backupData));

            // حفظ نسخة احتياطية بالوقت (للطوارئ)
            const timeKey = `carPartsSystemBackup_${Date.now()}`;
            localStorage.setItem(timeKey, JSON.stringify(backupData));

            // تنظيف النسخ الاحتياطية القديمة (الاحتفاظ بآخر 7 أيام فقط)
            this.cleanOldBackups();

            console.log('تم حفظ جميع البيانات مع النسخ الاحتياطية بنجاح');
            return true;
        } catch (error) {
            console.error('خطأ في حفظ البيانات:', error);
            this.showAlert('حدث خطأ في حفظ البيانات', 'error');
            return false;
        }
    }

    // تنظيف النسخ الاحتياطية القديمة
    cleanOldBackups() {
        try {
            const keys = Object.keys(localStorage);
            const backupKeys = keys.filter(key => key.startsWith('carPartsSystemBackup_'));

            // ترتيب المفاتيح حسب التاريخ
            backupKeys.sort((a, b) => {
                const timeA = a.includes('_') ? new Date(a.split('_')[1]).getTime() : 0;
                const timeB = b.includes('_') ? new Date(b.split('_')[1]).getTime() : 0;
                return timeB - timeA; // الأحدث أولاً
            });

            // الاحتفاظ بآخر 15 نسخة احتياطية لضمان عدم فقدان البيانات
            if (backupKeys.length > 15) {
                const keysToDelete = backupKeys.slice(15);
                keysToDelete.forEach(key => {
                    localStorage.removeItem(key);
                });
                console.log(`تم حذف ${keysToDelete.length} نسخة احتياطية قديمة`);
            }
        } catch (error) {
            console.error('خطأ في تنظيف النسخ الاحتياطية:', error);
        }
    }

    // استعادة البيانات التلقائية عند بدء التشغيل
    autoRestoreData() {
        try {
            // محاولة استعادة النسخة الاحتياطية الرئيسية
            const backupData = localStorage.getItem('carPartsSystemBackup');
            if (backupData) {
                const data = JSON.parse(backupData);

                // التحقق من وجود البيانات الأساسية واستعادتها إذا لزم الأمر
                if (!this.products.length && data.products && data.products.length > 0) {
                    this.products = data.products;
                    this.saveData('products', this.products);
                    console.log('تم استعادة المنتجات من النسخة الاحتياطية');
                }

                if (!this.sales.length && data.sales && data.sales.length > 0) {
                    this.sales = data.sales;
                    this.saveData('sales', this.sales);
                    console.log('تم استعادة المبيعات من النسخة الاحتياطية');
                }

                if (data.activities && data.activities.length > 0) {
                    const currentActivities = this.loadData('activities') || [];
                    if (currentActivities.length === 0) {
                        this.saveData('activities', data.activities);
                        console.log('تم استعادة الأنشطة من النسخة الاحتياطية');
                    }
                }

                return true;
            }
        } catch (error) {
            console.error('خطأ في استعادة البيانات:', error);
        }
        return false;
    }

    // استعادة جلسة المستخدم المحفوظة
    restoreUserSession() {
        try {
            const savedUser = localStorage.getItem('currentUser');
            if (savedUser) {
                this.currentUser = JSON.parse(savedUser);
                console.log('تم استعادة جلسة المستخدم:', this.currentUser.name);

                // إخفاء شاشة تسجيل الدخول وإظهار النظام
                document.getElementById('loginScreen').classList.add('hidden');
                document.getElementById('mainSystem').classList.remove('hidden');

                // تحديث معلومات المستخدم في الواجهة
                this.updateUserInfo();

                // تحديث لوحة التحكم
                this.updateDashboard();

                return true;
            }
        } catch (error) {
            console.error('خطأ في استعادة جلسة المستخدم:', error);
            // في حالة وجود خطأ، احذف البيانات المعطوبة
            localStorage.removeItem('currentUser');
        }
        return false;
    }

    // التنقل بين الصفحات
    navigateToPage(pageId) {
        // إخفاء جميع الصفحات
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        // إزالة الحالة النشطة من جميع عناصر القائمة
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });

        // إظهار الصفحة المحددة
        document.getElementById(pageId).classList.add('active');
        
        // تفعيل عنصر القائمة المحدد
        document.querySelector(`[data-page="${pageId}"]`).classList.add('active');

        // تحديث البيانات حسب الصفحة
        switch(pageId) {
            case 'dashboard':
                this.updateDashboard();
                break;
            case 'products':
                this.renderProducts();
                break;
            case 'add-sale':
                this.loadProductsForSale();
                this.setTodayDate();
                break;
            case 'sales':
                this.renderSales();
                break;
            case 'reports':
                this.initializeReports();
                break;
        }
    }

    // إضافة منتج جديد
    addProduct() {
        const productData = {
            id: Date.now().toString(),
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            code: document.getElementById('productCode').value,
            quantity: parseInt(document.getElementById('productQuantity').value),
            price: parseFloat(document.getElementById('productPrice').value),
            description: document.getElementById('productDescription').value,
            dateAdded: new Date().toISOString()
        };

        // التحقق من عدم تكرار الكود
        if (this.products.find(p => p.code === productData.code)) {
            this.showAlert('رقم الكود موجود مسبقاً', 'error');
            return;
        }

        this.products.push(productData);
        this.saveData('products', this.products);
        
        document.getElementById('productForm').reset();
        this.showAlert('تم إضافة المنتج بنجاح', 'success');
        this.updateDashboard();
        this.renderProducts();
        
        // إضافة نشاط حديث
        this.addActivity(`تم إضافة منتج جديد: ${productData.name}`);
    }

    // تحديث منتج
    updateProduct() {
        const productId = document.getElementById('editProductId').value;
        const productIndex = this.products.findIndex(p => p.id === productId);
        
        if (productIndex !== -1) {
            this.products[productIndex] = {
                ...this.products[productIndex],
                name: document.getElementById('editProductName').value,
                category: document.getElementById('editProductCategory').value,
                code: document.getElementById('editProductCode').value,
                quantity: parseInt(document.getElementById('editProductQuantity').value),
                price: parseFloat(document.getElementById('editProductPrice').value),
                lastModified: new Date().toISOString()
            };

            this.saveData('products', this.products);
            this.closeEditModal();
            this.renderProducts();
            this.updateDashboard();
            this.showAlert('تم تحديث المنتج بنجاح', 'success');
            
            // إضافة نشاط حديث
            this.addActivity(`تم تحديث المنتج: ${this.products[productIndex].name}`);
        }
    }

    // حذف منتج
    deleteProduct(productId) {
        if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
            const productIndex = this.products.findIndex(p => p.id === productId);
            if (productIndex !== -1) {
                const productName = this.products[productIndex].name;
                this.products.splice(productIndex, 1);
                this.saveData('products', this.products);
                this.renderProducts();
                this.updateDashboard();
                this.showAlert('تم حذف المنتج بنجاح', 'success');
                
                // إضافة نشاط حديث
                this.addActivity(`تم حذف المنتج: ${productName}`);
            }
        }
    }

    // عرض نافذة تعديل المنتج
    editProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (product) {
            document.getElementById('editProductId').value = product.id;
            document.getElementById('editProductName').value = product.name;
            document.getElementById('editProductCategory').value = product.category;
            document.getElementById('editProductCode').value = product.code;
            document.getElementById('editProductQuantity').value = product.quantity;
            document.getElementById('editProductPrice').value = product.price;
            
            document.getElementById('editModal').style.display = 'block';
        }
    }

    // إغلاق نافذة التعديل
    closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
    }

    // عرض المنتجات
    renderProducts() {
        const tbody = document.getElementById('productsTableBody');
        
        if (this.products.length === 0) {
            tbody.innerHTML = '<tr class="no-data"><td colspan="7">لا توجد منتجات مسجلة</td></tr>';
            return;
        }

        tbody.innerHTML = this.products.map(product => {
            const stockStatus = this.getStockStatus(product.quantity);
            const categoryName = this.getCategoryName(product.category);
            
            return `
                <tr>
                    <td>${product.code}</td>
                    <td>${product.name}</td>
                    <td>${categoryName}</td>
                    <td>${product.quantity}</td>
                    <td>${product.price.toFixed(2)}</td>
                    <td><span class="stock-status ${stockStatus.class}">${stockStatus.text}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn btn-sm btn-success" onclick="system.editProduct('${product.id}')" title="تعديل المنتج">
                                <i class="fas fa-edit"></i>
                                تعديل
                            </button>
                            <button class="btn btn-sm btn-danger" onclick="system.deleteProduct('${product.id}')" title="حذف المنتج">
                                <i class="fas fa-trash"></i>
                                حذف
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // تصفية المنتجات
    filterProducts() {
        const searchTerm = document.getElementById('searchProducts').value.toLowerCase();
        const categoryFilter = document.getElementById('filterCategory').value;
        
        let filteredProducts = this.products;
        
        if (searchTerm) {
            filteredProducts = filteredProducts.filter(product => 
                product.name.toLowerCase().includes(searchTerm) ||
                product.code.toLowerCase().includes(searchTerm)
            );
        }
        
        if (categoryFilter) {
            filteredProducts = filteredProducts.filter(product => 
                product.category === categoryFilter
            );
        }
        
        const tbody = document.getElementById('productsTableBody');
        
        if (filteredProducts.length === 0) {
            tbody.innerHTML = '<tr class="no-data"><td colspan="7">لا توجد منتجات تطابق البحث</td></tr>';
            return;
        }

        tbody.innerHTML = filteredProducts.map(product => {
            const stockStatus = this.getStockStatus(product.quantity);
            const categoryName = this.getCategoryName(product.category);
            
            return `
                <tr>
                    <td>${product.code}</td>
                    <td>${product.name}</td>
                    <td>${categoryName}</td>
                    <td>${product.quantity}</td>
                    <td>${product.price.toFixed(2)}</td>
                    <td><span class="stock-status ${stockStatus.class}">${stockStatus.text}</span></td>
                    <td>
                        <button class="btn btn-success" onclick="system.editProduct('${product.id}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-danger" onclick="system.deleteProduct('${product.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    // تحديث لوحة التحكم
    updateDashboard() {
        // إحصائيات المنتجات
        document.getElementById('totalProducts').textContent = this.products.length;
        document.getElementById('totalSales').textContent = this.sales.length;
        
        // حساب إجمالي الإيرادات
        const totalRevenue = this.sales.reduce((sum, sale) => sum + (sale.quantity * sale.price), 0);
        document.getElementById('totalRevenue').textContent = totalRevenue.toFixed(2);
        
        // المنتجات قليلة المخزون (أقل من 10)
        const lowStockProducts = this.products.filter(p => p.quantity < 10).length;
        document.getElementById('lowStock').textContent = lowStockProducts;
        
        // عرض الأنشطة الحديثة
        this.renderRecentActivities();
    }

    // عرض الأنشطة الحديثة
    renderRecentActivities() {
        const activities = this.loadData('activities') || [];
        const container = document.getElementById('recentActivities');
        
        if (activities.length === 0) {
            container.innerHTML = '<p class="no-data">لا توجد عمليات حديثة</p>';
            return;
        }
        
        container.innerHTML = activities.slice(-5).reverse().map(activity => `
            <div class="activity-item">
                <div class="activity-time">${new Date(activity.timestamp).toLocaleString('ar-EG')}</div>
                <div class="activity-text">${activity.text}</div>
            </div>
        `).join('');
    }

    // إضافة نشاط جديد
    addActivity(text) {
        const activities = this.loadData('activities') || [];
        activities.push({
            id: Date.now().toString(),
            text: text,
            timestamp: new Date().toISOString(),
            user: this.currentUser?.name || 'مستخدم'
        });
        
        // الاحتفاظ بآخر 100 نشاط فقط
        if (activities.length > 100) {
            activities.splice(0, activities.length - 100);
        }
        
        this.saveData('activities', activities);
    }

    // الحصول على حالة المخزون
    getStockStatus(quantity) {
        if (quantity === 0) {
            return { class: 'stock-out', text: 'نفد المخزون' };
        } else if (quantity < 5) {
            return { class: 'stock-low', text: 'مخزون قليل' };
        } else if (quantity < 20) {
            return { class: 'stock-medium', text: 'مخزون متوسط' };
        } else {
            return { class: 'stock-high', text: 'مخزون جيد' };
        }
    }

    // الحصول على اسم الفئة
    getCategoryName(category) {
        const categories = {
            'mechanical': 'ميكانيكية',
            'electrical': 'كهربائية',
            'body': 'جسم السيارة',
            'other': 'أخرى'
        };
        return categories[category] || category;
    }

    // عرض رسائل التنبيه
    showAlert(message, type = 'success') {
        // إزالة التنبيهات السابقة
        const existingAlerts = document.querySelectorAll('.alert');
        existingAlerts.forEach(alert => alert.remove());
        
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            ${message}
        `;
        
        // إضافة التنبيه في أعلى المحتوى الرئيسي
        const mainContent = document.querySelector('.main-content');
        mainContent.insertBefore(alertDiv, mainContent.firstChild);
        
        // إزالة التنبيه بعد 5 ثوان
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }

    // تحميل المنتجات لقائمة البيع
    loadProductsForSale() {
        const select = document.getElementById('saleProduct');
        select.innerHTML = '<option value="">اختر المنتج</option>';

        this.products.forEach(product => {
            if (product.quantity > 0) {
                const option = document.createElement('option');
                option.value = product.id;
                option.textContent = `${product.name} - متوفر: ${product.quantity}`;
                option.dataset.price = product.price;
                option.dataset.quantity = product.quantity;
                select.appendChild(option);
            }
        });
    }

    // تعيين تاريخ اليوم
    setTodayDate() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('saleDate').value = today;
    }

    // تحديث معلومات البيع
    updateSaleInfo() {
        const productSelect = document.getElementById('saleProduct');
        const quantityInput = document.getElementById('saleQuantity');
        const priceInput = document.getElementById('salePrice');

        const selectedOption = productSelect.options[productSelect.selectedIndex];

        if (selectedOption && selectedOption.value) {
            const price = parseFloat(selectedOption.dataset.price);
            const availableQuantity = parseInt(selectedOption.dataset.quantity);
            const requestedQuantity = parseInt(quantityInput.value) || 0;

            priceInput.value = price.toFixed(2);

            // تحديث الملخص
            document.getElementById('summaryProduct').textContent = selectedOption.textContent.split(' - ')[0];
            document.getElementById('summaryQuantity').textContent = requestedQuantity;
            document.getElementById('summaryUnitPrice').textContent = `${price.toFixed(2)} ج.م`;
            document.getElementById('summaryTotal').textContent = `${(price * requestedQuantity).toFixed(2)} ج.م`;

            // التحقق من توفر الكمية
            if (requestedQuantity > availableQuantity) {
                quantityInput.setCustomValidity(`الكمية المتوفرة: ${availableQuantity}`);
                quantityInput.style.borderColor = '#e74c3c';
            } else {
                quantityInput.setCustomValidity('');
                quantityInput.style.borderColor = '#ecf0f1';
            }
        } else {
            priceInput.value = '';
            document.getElementById('summaryProduct').textContent = '-';
            document.getElementById('summaryQuantity').textContent = '-';
            document.getElementById('summaryUnitPrice').textContent = '-';
            document.getElementById('summaryTotal').textContent = '0.00 ج.م';
        }
    }

    // إضافة عملية بيع
    addSale() {
        const productId = document.getElementById('saleProduct').value;
        const quantity = parseInt(document.getElementById('saleQuantity').value);
        const price = parseFloat(document.getElementById('salePrice').value);
        const date = document.getElementById('saleDate').value;
        const customerName = document.getElementById('customerName').value;
        const notes = document.getElementById('saleNotes').value;

        // العثور على المنتج
        const product = this.products.find(p => p.id === productId);
        if (!product) {
            this.showAlert('المنتج غير موجود', 'error');
            return;
        }

        // التحقق من توفر الكمية
        if (quantity > product.quantity) {
            this.showAlert(`الكمية المتوفرة: ${product.quantity}`, 'error');
            return;
        }

        // إنشاء عملية البيع
        const sale = {
            id: Date.now().toString(),
            productId: productId,
            productName: product.name,
            productCode: product.code,
            quantity: quantity,
            price: price,
            total: quantity * price,
            date: date,
            customerName: customerName || 'عميل غير محدد',
            notes: notes,
            timestamp: new Date().toISOString(),
            user: this.currentUser?.name || 'مستخدم'
        };

        // إضافة البيع وتحديث المخزون
        this.sales.push(sale);
        product.quantity -= quantity;

        // حفظ البيانات
        this.saveData('sales', this.sales);
        this.saveData('products', this.products);

        // إعادة تعيين النموذج
        document.getElementById('saleForm').reset();
        this.setTodayDate();
        this.loadProductsForSale();

        // تحديث الواجهات
        this.updateDashboard();
        this.renderProducts();
        this.renderSales();

        this.showAlert('تم تسجيل البيع بنجاح', 'success');

        // إضافة نشاط حديث
        this.addActivity(`تم بيع ${quantity} من ${product.name} بقيمة ${sale.total.toFixed(2)} ج.م`);
    }

    // عرض المبيعات
    renderSales() {
        const tbody = document.getElementById('salesTableBody');

        if (this.sales.length === 0) {
            tbody.innerHTML = '<tr class="no-data"><td colspan="7">لا توجد مبيعات مسجلة</td></tr>';
            this.updateSalesStats([]);
            return;
        }

        const sortedSales = [...this.sales].sort((a, b) => new Date(b.date) - new Date(a.date));

        tbody.innerHTML = sortedSales.map(sale => `
            <tr>
                <td>${new Date(sale.date).toLocaleDateString('ar-EG')}</td>
                <td>${sale.productName}</td>
                <td>${sale.customerName}</td>
                <td>${sale.quantity}</td>
                <td>${sale.price.toFixed(2)}</td>
                <td>${sale.total.toFixed(2)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-sm btn-danger" onclick="system.deleteSale('${sale.id}')" title="حذف العملية">
                            <i class="fas fa-trash"></i>
                            حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        this.updateSalesStats(sortedSales);
    }

    // تحديث إحصائيات المبيعات
    updateSalesStats(sales) {
        document.getElementById('filteredSalesCount').textContent = sales.length;
        const total = sales.reduce((sum, sale) => sum + sale.total, 0);
        document.getElementById('filteredSalesTotal').textContent = total.toFixed(2);
    }

    // تصفية المبيعات
    filterSales() {
        const searchTerm = document.getElementById('searchSales').value.toLowerCase();
        const dateFrom = document.getElementById('filterDateFrom').value;
        const dateTo = document.getElementById('filterDateTo').value;

        let filteredSales = [...this.sales];

        if (searchTerm) {
            filteredSales = filteredSales.filter(sale =>
                sale.productName.toLowerCase().includes(searchTerm) ||
                sale.customerName.toLowerCase().includes(searchTerm) ||
                sale.productCode.toLowerCase().includes(searchTerm)
            );
        }

        if (dateFrom) {
            filteredSales = filteredSales.filter(sale => sale.date >= dateFrom);
        }

        if (dateTo) {
            filteredSales = filteredSales.filter(sale => sale.date <= dateTo);
        }

        const tbody = document.getElementById('salesTableBody');

        if (filteredSales.length === 0) {
            tbody.innerHTML = '<tr class="no-data"><td colspan="7">لا توجد مبيعات تطابق البحث</td></tr>';
            this.updateSalesStats([]);
            return;
        }

        const sortedSales = filteredSales.sort((a, b) => new Date(b.date) - new Date(a.date));

        tbody.innerHTML = sortedSales.map(sale => `
            <tr>
                <td>${new Date(sale.date).toLocaleDateString('ar-EG')}</td>
                <td>${sale.productName}</td>
                <td>${sale.customerName}</td>
                <td>${sale.quantity}</td>
                <td>${sale.price.toFixed(2)}</td>
                <td>${sale.total.toFixed(2)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-danger" onclick="system.deleteSale('${sale.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        this.updateSalesStats(sortedSales);
    }

    // مسح تصفية المبيعات
    clearSalesFilter() {
        document.getElementById('searchSales').value = '';
        document.getElementById('filterDateFrom').value = '';
        document.getElementById('filterDateTo').value = '';
        this.renderSales();
    }

    // حذف عملية بيع
    deleteSale(saleId) {
        if (confirm('هل أنت متأكد من حذف هذه العملية؟ سيتم إرجاع الكمية للمخزون.')) {
            const saleIndex = this.sales.findIndex(s => s.id === saleId);
            if (saleIndex !== -1) {
                const sale = this.sales[saleIndex];

                // إرجاع الكمية للمخزون
                const product = this.products.find(p => p.id === sale.productId);
                if (product) {
                    product.quantity += sale.quantity;
                }

                // حذف البيع
                this.sales.splice(saleIndex, 1);

                // حفظ البيانات
                this.saveData('sales', this.sales);
                this.saveData('products', this.products);

                // تحديث الواجهات
                this.renderSales();
                this.renderProducts();
                this.updateDashboard();

                this.showAlert('تم حذف العملية وإرجاع الكمية للمخزون', 'success');

                // إضافة نشاط حديث
                this.addActivity(`تم حذف عملية بيع: ${sale.productName}`);
            }
        }
    }

    // تصدير البيانات كـ JSON
    exportData() {
        const data = {
            products: this.products,
            sales: this.sales,
            activities: this.loadData('activities') || [],
            exportDate: new Date().toISOString(),
            version: '2.0',
            systemInfo: {
                totalProducts: this.products.length,
                totalSales: this.sales.length,
                totalRevenue: this.sales.reduce((sum, sale) => sum + sale.total, 0),
                exportedBy: this.currentUser ? this.currentUser.name : 'مجهول'
            }
        };

        const dataStr = JSON.stringify(data, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});

        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `car-parts-system-backup-${new Date().toISOString().split('T')[0]}.json`;
        link.click();

        this.showAlert('تم تصدير البيانات بنجاح', 'success');
    }

    // تصدير التقارير كـ PDF (طباعة)
    exportToPDF(reportType, reportData) {
        // إنشاء نافذة جديدة للطباعة
        const printWindow = window.open('', '_blank');

        // إنشاء محتوى HTML للطباعة
        const htmlContent = this.generatePrintableReport(reportType, reportData);

        printWindow.document.write(htmlContent);
        printWindow.document.close();

        // انتظار تحميل المحتوى ثم طباعة
        printWindow.onload = function() {
            printWindow.print();
            // إغلاق النافذة بعد الطباعة (اختياري)
            setTimeout(() => {
                printWindow.close();
            }, 1000);
        };
    }

    // إنشاء تقرير قابل للطباعة
    generatePrintableReport(reportType, reportData) {
        const currentDate = new Date().toLocaleDateString('ar-EG');
        const currentTime = new Date().toLocaleTimeString('ar-EG');
        const userName = this.currentUser ? this.currentUser.name : 'مجهول';

        let reportTitle = '';
        let reportContent = '';

        switch(reportType) {
            case 'monthly':
                reportTitle = 'تقرير المبيعات الشهرية';
                reportContent = this.generateMonthlyReportHTML(reportData);
                break;
            case 'stock':
                reportTitle = 'تقرير المخزون';
                reportContent = this.generateStockReportHTML();
                break;
            case 'lowStock':
                reportTitle = 'تقرير المنتجات قليلة المخزون';
                reportContent = this.generateLowStockReportHTML();
                break;
            case 'topProducts':
                reportTitle = 'تقرير أفضل المنتجات مبيعاً';
                reportContent = this.generateTopProductsReportHTML();
                break;
            default:
                reportTitle = 'تقرير عام';
                reportContent = '<p>لا توجد بيانات للعرض</p>';
        }

        return `
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${reportTitle}</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700&display=swap');

                    * {
                        margin: 0;
                        padding: 0;
                        box-sizing: border-box;
                    }

                    body {
                        font-family: 'Cairo', sans-serif;
                        direction: rtl;
                        background: white;
                        color: #333;
                        line-height: 1.6;
                        padding: 20px;
                    }

                    .report-header {
                        text-align: center;
                        border-bottom: 3px solid #667eea;
                        padding-bottom: 20px;
                        margin-bottom: 30px;
                    }

                    .report-header h1 {
                        color: #667eea;
                        font-size: 2.5rem;
                        margin-bottom: 10px;
                        font-weight: 700;
                    }

                    .report-header .company-info {
                        color: #666;
                        font-size: 1.1rem;
                        margin-bottom: 15px;
                    }

                    .report-meta {
                        display: flex;
                        justify-content: space-between;
                        background: #f8f9fa;
                        padding: 15px;
                        border-radius: 8px;
                        margin-bottom: 30px;
                        border: 1px solid #dee2e6;
                    }

                    .report-meta div {
                        text-align: center;
                    }

                    .report-meta strong {
                        display: block;
                        color: #667eea;
                        margin-bottom: 5px;
                    }

                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin: 20px 0;
                        background: white;
                        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                    }

                    th, td {
                        padding: 12px;
                        text-align: right;
                        border-bottom: 1px solid #dee2e6;
                    }

                    th {
                        background: linear-gradient(135deg, #667eea, #764ba2);
                        color: white;
                        font-weight: 600;
                    }

                    tr:nth-child(even) {
                        background-color: #f8f9fa;
                    }

                    .summary-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                        gap: 20px;
                        margin: 30px 0;
                    }

                    .summary-item {
                        background: linear-gradient(135deg, #667eea, #764ba2);
                        color: white;
                        padding: 20px;
                        border-radius: 10px;
                        text-align: center;
                    }

                    .summary-item h3 {
                        font-size: 2rem;
                        margin-bottom: 10px;
                    }

                    .summary-item p {
                        opacity: 0.9;
                    }

                    .report-footer {
                        margin-top: 50px;
                        text-align: center;
                        color: #666;
                        border-top: 1px solid #dee2e6;
                        padding-top: 20px;
                    }

                    @media print {
                        body { padding: 0; }
                        .report-header h1 { font-size: 2rem; }
                        .summary-grid { grid-template-columns: repeat(2, 1fr); }
                    }
                </style>
            </head>
            <body>
                <div class="report-header">
                    <h1>${reportTitle}</h1>
                    <div class="company-info">
                        <strong>نظام إدارة محل قطع غيار السيارات</strong>
                    </div>
                </div>

                <div class="report-meta">
                    <div>
                        <strong>تاريخ التقرير</strong>
                        ${currentDate}
                    </div>
                    <div>
                        <strong>وقت الإنشاء</strong>
                        ${currentTime}
                    </div>
                    <div>
                        <strong>أنشئ بواسطة</strong>
                        ${userName}
                    </div>
                </div>

                ${reportContent}

                <div class="report-footer">
                    <p>تم إنشاء هذا التقرير تلقائياً بواسطة نظام إدارة محل قطع غيار السيارات</p>
                    <p>تاريخ الطباعة: ${currentDate} - ${currentTime}</p>
                </div>
            </body>
            </html>
        `;
    }

    // إنشاء تقرير المبيعات الشهرية بصيغة HTML
    generateMonthlyReportHTML(reportData) {
        if (!reportData) return '<p>لا توجد بيانات للعرض</p>';

        const { month, year, sales, totalSales, totalRevenue, totalQuantity, avgSaleValue } = reportData;
        const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                           'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

        let salesTable = '';
        if (sales && sales.length > 0) {
            salesTable = `
                <table>
                    <thead>
                        <tr>
                            <th>التاريخ</th>
                            <th>المنتج</th>
                            <th>الكمية</th>
                            <th>السعر</th>
                            <th>الإجمالي</th>
                            <th>العميل</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${sales.map(sale => `
                            <tr>
                                <td>${new Date(sale.date).toLocaleDateString('ar-EG')}</td>
                                <td>${sale.productName}</td>
                                <td>${sale.quantity}</td>
                                <td>${sale.price.toFixed(2)} ج.م</td>
                                <td>${sale.total.toFixed(2)} ج.م</td>
                                <td>${sale.customerName || 'غير محدد'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        } else {
            salesTable = '<p>لا توجد مبيعات في هذا الشهر</p>';
        }

        return `
            <div class="summary-grid">
                <div class="summary-item">
                    <h3>${totalSales}</h3>
                    <p>عدد المبيعات</p>
                </div>
                <div class="summary-item">
                    <h3>${totalRevenue.toFixed(2)} ج.م</h3>
                    <p>إجمالي الإيرادات</p>
                </div>
                <div class="summary-item">
                    <h3>${totalQuantity}</h3>
                    <p>إجمالي القطع المباعة</p>
                </div>
                <div class="summary-item">
                    <h3>${avgSaleValue.toFixed(2)} ج.م</h3>
                    <p>متوسط قيمة البيع</p>
                </div>
            </div>

            <h3>تفاصيل المبيعات - ${monthNames[month]} ${year}</h3>
            ${salesTable}
        `;
    }

    // إنشاء تقرير المخزون بصيغة HTML
    generateStockReportHTML() {
        if (this.products.length === 0) {
            return '<p>لا توجد منتجات في المخزون</p>';
        }

        const totalValue = this.products.reduce((sum, product) => sum + (product.quantity * product.price), 0);
        const totalProducts = this.products.length;
        const totalQuantity = this.products.reduce((sum, product) => sum + product.quantity, 0);
        const avgPrice = totalValue / totalQuantity || 0;

        const productsTable = `
            <table>
                <thead>
                    <tr>
                        <th>اسم المنتج</th>
                        <th>الكود</th>
                        <th>النوع</th>
                        <th>الكمية</th>
                        <th>السعر</th>
                        <th>القيمة الإجمالية</th>
                        <th>حالة المخزون</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.products.map(product => {
                        const status = product.quantity === 0 ? 'نفد المخزون' :
                                     product.quantity < 10 ? 'مخزون منخفض' :
                                     product.quantity < 20 ? 'مخزون متوسط' : 'مخزون جيد';
                        const statusColor = product.quantity === 0 ? '#dc3545' :
                                          product.quantity < 10 ? '#fd7e14' :
                                          product.quantity < 20 ? '#ffc107' : '#28a745';

                        return `
                            <tr>
                                <td>${product.name}</td>
                                <td>${product.code}</td>
                                <td>${product.category}</td>
                                <td>${product.quantity}</td>
                                <td>${product.price.toFixed(2)} ج.م</td>
                                <td>${(product.quantity * product.price).toFixed(2)} ج.م</td>
                                <td style="color: ${statusColor}; font-weight: bold;">${status}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        return `
            <div class="summary-grid">
                <div class="summary-item">
                    <h3>${totalProducts}</h3>
                    <p>إجمالي المنتجات</p>
                </div>
                <div class="summary-item">
                    <h3>${totalQuantity}</h3>
                    <p>إجمالي الكمية</p>
                </div>
                <div class="summary-item">
                    <h3>${totalValue.toFixed(2)} ج.م</h3>
                    <p>قيمة المخزون</p>
                </div>
                <div class="summary-item">
                    <h3>${avgPrice.toFixed(2)} ج.م</h3>
                    <p>متوسط سعر القطعة</p>
                </div>
            </div>

            <h3>تفاصيل المخزون</h3>
            ${productsTable}
        `;
    }

    // إنشاء تقرير المنتجات قليلة المخزون بصيغة HTML
    generateLowStockReportHTML() {
        const lowStockProducts = this.products.filter(product => product.quantity < 10);

        if (lowStockProducts.length === 0) {
            return `
                <div class="summary-grid">
                    <div class="summary-item">
                        <h3>0</h3>
                        <p>منتجات قليلة المخزون</p>
                    </div>
                </div>
                <p style="text-align: center; color: #28a745; font-size: 1.2rem; margin: 30px 0;">
                    ممتاز! جميع المنتجات لديها مخزون كافي
                </p>
            `;
        }

        const criticalStock = lowStockProducts.filter(p => p.quantity === 0).length;
        const lowStock = lowStockProducts.filter(p => p.quantity > 0 && p.quantity < 10).length;
        const totalValue = lowStockProducts.reduce((sum, product) => sum + (product.quantity * product.price), 0);

        const productsTable = `
            <table>
                <thead>
                    <tr>
                        <th>اسم المنتج</th>
                        <th>الكود</th>
                        <th>النوع</th>
                        <th>الكمية المتبقية</th>
                        <th>السعر</th>
                        <th>الأولوية</th>
                        <th>الإجراء المطلوب</th>
                    </tr>
                </thead>
                <tbody>
                    ${lowStockProducts.map(product => {
                        const priority = product.quantity === 0 ? 'عاجل جداً' :
                                       product.quantity < 5 ? 'عاجل' : 'متوسط';
                        const priorityColor = product.quantity === 0 ? '#dc3545' :
                                            product.quantity < 5 ? '#fd7e14' : '#ffc107';
                        const action = product.quantity === 0 ? 'طلب فوري' : 'إعادة تموين';

                        return `
                            <tr>
                                <td>${product.name}</td>
                                <td>${product.code}</td>
                                <td>${product.category}</td>
                                <td style="color: ${priorityColor}; font-weight: bold;">${product.quantity}</td>
                                <td>${product.price.toFixed(2)} ج.م</td>
                                <td style="color: ${priorityColor}; font-weight: bold;">${priority}</td>
                                <td>${action}</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        return `
            <div class="summary-grid">
                <div class="summary-item">
                    <h3>${lowStockProducts.length}</h3>
                    <p>منتجات قليلة المخزون</p>
                </div>
                <div class="summary-item">
                    <h3>${criticalStock}</h3>
                    <p>منتجات نفد مخزونها</p>
                </div>
                <div class="summary-item">
                    <h3>${lowStock}</h3>
                    <p>منتجات تحتاج تموين</p>
                </div>
                <div class="summary-item">
                    <h3>${totalValue.toFixed(2)} ج.م</h3>
                    <p>قيمة المخزون المنخفض</p>
                </div>
            </div>

            <h3>المنتجات التي تحتاج إعادة تموين</h3>
            ${productsTable}
        `;
    }

    // إنشاء تقرير أفضل المنتجات بصيغة HTML
    generateTopProductsReportHTML() {
        if (this.sales.length === 0) {
            return '<p>لا توجد مبيعات لعرض التقرير</p>';
        }

        // حساب إحصائيات المبيعات لكل منتج
        const productStats = {};
        this.sales.forEach(sale => {
            if (!productStats[sale.productId]) {
                productStats[sale.productId] = {
                    productName: sale.productName,
                    totalQuantity: 0,
                    totalRevenue: 0,
                    salesCount: 0
                };
            }
            productStats[sale.productId].totalQuantity += sale.quantity;
            productStats[sale.productId].totalRevenue += sale.total;
            productStats[sale.productId].salesCount += 1;
        });

        // تحويل إلى مصفوفة وترتيب حسب الإيرادات
        const sortedProducts = Object.values(productStats)
            .sort((a, b) => b.totalRevenue - a.totalRevenue)
            .slice(0, 10); // أفضل 10 منتجات

        if (sortedProducts.length === 0) {
            return '<p>لا توجد بيانات كافية لعرض التقرير</p>';
        }

        const totalRevenue = sortedProducts.reduce((sum, product) => sum + product.totalRevenue, 0);
        const totalQuantity = sortedProducts.reduce((sum, product) => sum + product.totalQuantity, 0);
        const totalSales = sortedProducts.reduce((sum, product) => sum + product.salesCount, 0);
        const avgRevenue = totalRevenue / sortedProducts.length;

        const productsTable = `
            <table>
                <thead>
                    <tr>
                        <th>الترتيب</th>
                        <th>اسم المنتج</th>
                        <th>عدد المبيعات</th>
                        <th>الكمية المباعة</th>
                        <th>إجمالي الإيرادات</th>
                        <th>متوسط سعر البيع</th>
                        <th>نسبة المساهمة</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedProducts.map((product, index) => {
                        const avgPrice = product.totalRevenue / product.totalQuantity;
                        const contribution = ((product.totalRevenue / totalRevenue) * 100).toFixed(1);

                        return `
                            <tr>
                                <td style="font-weight: bold; color: #667eea;">${index + 1}</td>
                                <td>${product.productName}</td>
                                <td>${product.salesCount}</td>
                                <td>${product.totalQuantity}</td>
                                <td>${product.totalRevenue.toFixed(2)} ج.م</td>
                                <td>${avgPrice.toFixed(2)} ج.م</td>
                                <td>${contribution}%</td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;

        return `
            <div class="summary-grid">
                <div class="summary-item">
                    <h3>${sortedProducts.length}</h3>
                    <p>أفضل المنتجات</p>
                </div>
                <div class="summary-item">
                    <h3>${totalSales}</h3>
                    <p>إجمالي المبيعات</p>
                </div>
                <div class="summary-item">
                    <h3>${totalRevenue.toFixed(2)} ج.م</h3>
                    <p>إجمالي الإيرادات</p>
                </div>
                <div class="summary-item">
                    <h3>${avgRevenue.toFixed(2)} ج.م</h3>
                    <p>متوسط إيرادات المنتج</p>
                </div>
            </div>

            <h3>أفضل 10 منتجات مبيعاً</h3>
            ${productsTable}
        `;
    }

    // طباعة تقرير المبيعات الشهرية
    printMonthlyReport() {
        const month = document.getElementById('reportMonth').value;
        const year = document.getElementById('reportYear').value;

        if (!month || !year) {
            this.showAlert('يرجى اختيار الشهر والسنة أولاً', 'error');
            return;
        }

        const reportData = this.getMonthlyReportData(month, year);
        this.exportToPDF('monthly', reportData);
    }

    // طباعة تقرير المخزون
    printStockReport() {
        this.exportToPDF('stock', null);
    }

    // طباعة تقرير المخزون المنخفض
    printLowStockReport() {
        this.exportToPDF('lowStock', null);
    }

    // طباعة تقرير أفضل المنتجات
    printTopProductsReport() {
        this.exportToPDF('topProducts', null);
    }

    // الحصول على بيانات التقرير الشهري
    getMonthlyReportData(month, year) {
        const filteredSales = this.sales.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.getMonth() === parseInt(month) - 1 && saleDate.getFullYear() === parseInt(year);
        });

        const totalSales = filteredSales.length;
        const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
        const totalQuantity = filteredSales.reduce((sum, sale) => sum + sale.quantity, 0);
        const avgSaleValue = totalSales > 0 ? totalRevenue / totalSales : 0;

        return {
            month: parseInt(month) - 1,
            year: parseInt(year),
            sales: filteredSales,
            totalSales,
            totalRevenue,
            totalQuantity,
            avgSaleValue
        };
    }

    // استيراد البيانات
    importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);

                if (data.products) {
                    this.products = data.products;
                    this.saveData('products', this.products);
                }

                if (data.sales) {
                    this.sales = data.sales;
                    this.saveData('sales', this.sales);
                }

                if (data.activities) {
                    this.saveData('activities', data.activities);
                }

                this.updateDashboard();
                this.renderProducts();
                this.renderSales();
                this.showAlert('تم استيراد البيانات بنجاح', 'success');

            } catch (error) {
                this.showAlert('خطأ في استيراد البيانات', 'error');
            }
        };
        reader.readAsText(file);
    }

    // تهيئة التقارير
    initializeReports() {
        // ملء قائمة السنوات - من السنة الحالية إلى 20 سنة في الماضي و 5 سنوات في المستقبل
        const yearSelect = document.getElementById('reportYear');
        const currentYear = new Date().getFullYear();
        yearSelect.innerHTML = '<option value="">اختر السنة</option>';

        // إضافة السنوات من المستقبل إلى الماضي
        for (let year = currentYear + 5; year >= currentYear - 20; year--) {
            const option = document.createElement('option');
            option.value = year;
            option.textContent = year;
            if (year === currentYear) {
                option.selected = true; // تحديد السنة الحالية كافتراضية
            }
            yearSelect.appendChild(option);
        }
    }

    // إنشاء تقرير المبيعات الشهرية
    generateMonthlyReport() {
        const month = document.getElementById('reportMonth').value;
        const year = document.getElementById('reportYear').value;
        const resultDiv = document.getElementById('monthlyReportResult');

        if (!month || !year) {
            resultDiv.innerHTML = '<p class="no-data">يرجى اختيار الشهر والسنة</p>';
            return;
        }

        // تصفية المبيعات حسب الشهر والسنة
        const filteredSales = this.sales.filter(sale => {
            const saleDate = new Date(sale.date);
            return saleDate.getMonth() + 1 == month && saleDate.getFullYear() == year;
        });

        if (filteredSales.length === 0) {
            resultDiv.innerHTML = '<p class="no-data">لا توجد مبيعات في هذا الشهر</p>';
            return;
        }

        // حساب الإحصائيات
        const totalSales = filteredSales.length;
        const totalRevenue = filteredSales.reduce((sum, sale) => sum + sale.total, 0);
        const totalQuantity = filteredSales.reduce((sum, sale) => sum + sale.quantity, 0);
        const avgSaleValue = totalRevenue / totalSales;

        // إحصائيات المنتجات
        const productStats = {};
        filteredSales.forEach(sale => {
            if (!productStats[sale.productName]) {
                productStats[sale.productName] = { quantity: 0, revenue: 0, count: 0 };
            }
            productStats[sale.productName].quantity += sale.quantity;
            productStats[sale.productName].revenue += sale.total;
            productStats[sale.productName].count += 1;
        });

        const monthNames = ['', 'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
                           'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

        resultDiv.innerHTML = `
            <h4>تقرير مبيعات ${monthNames[month]} ${year}</h4>
            <div class="report-summary">
                <div class="report-summary-item">
                    <h4>${totalSales}</h4>
                    <p>عدد المبيعات</p>
                </div>
                <div class="report-summary-item">
                    <h4>${totalRevenue.toFixed(2)}</h4>
                    <p>إجمالي الإيرادات (ج.م)</p>
                </div>
                <div class="report-summary-item">
                    <h4>${totalQuantity}</h4>
                    <p>إجمالي القطع المباعة</p>
                </div>
                <div class="report-summary-item">
                    <h4>${avgSaleValue.toFixed(2)}</h4>
                    <p>متوسط قيمة البيع (ج.م)</p>
                </div>
            </div>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>عدد المبيعات</th>
                        <th>الكمية المباعة</th>
                        <th>الإيرادات (ج.م)</th>
                    </tr>
                </thead>
                <tbody>
                    ${Object.entries(productStats)
                        .sort((a, b) => b[1].revenue - a[1].revenue)
                        .map(([product, stats]) => `
                            <tr>
                                <td>${product}</td>
                                <td>${stats.count}</td>
                                <td>${stats.quantity}</td>
                                <td>${stats.revenue.toFixed(2)}</td>
                            </tr>
                        `).join('')}
                </tbody>
            </table>
        `;

        // إظهار زر الطباعة
        document.getElementById('printMonthlyBtn').style.display = 'inline-block';
    }

    // إنشاء تقرير المخزون
    generateStockReport() {
        const resultDiv = document.getElementById('stockReportResult');

        if (this.products.length === 0) {
            resultDiv.innerHTML = '<p class="no-data">لا توجد منتجات في المخزون</p>';
            return;
        }

        // حساب إحصائيات المخزون
        const totalProducts = this.products.length;
        const totalValue = this.products.reduce((sum, product) => sum + (product.quantity * product.price), 0);
        const totalQuantity = this.products.reduce((sum, product) => sum + product.quantity, 0);
        const outOfStock = this.products.filter(p => p.quantity === 0).length;
        const lowStock = this.products.filter(p => p.quantity > 0 && p.quantity < 10).length;

        resultDiv.innerHTML = `
            <h4>تقرير المخزون الحالي</h4>
            <div class="report-summary">
                <div class="report-summary-item">
                    <h4>${totalProducts}</h4>
                    <p>إجمالي المنتجات</p>
                </div>
                <div class="report-summary-item">
                    <h4>${totalQuantity}</h4>
                    <p>إجمالي القطع</p>
                </div>
                <div class="report-summary-item">
                    <h4>${totalValue.toFixed(2)}</h4>
                    <p>قيمة المخزون (ج.م)</p>
                </div>
                <div class="report-summary-item">
                    <h4>${outOfStock + lowStock}</h4>
                    <p>منتجات تحتاج تجديد</p>
                </div>
            </div>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>الكود</th>
                        <th>الفئة</th>
                        <th>الكمية</th>
                        <th>السعر</th>
                        <th>القيمة الإجمالية</th>
                        <th>الحالة</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.products
                        .sort((a, b) => a.quantity - b.quantity)
                        .map(product => {
                            const status = this.getStockStatus(product.quantity);
                            const totalValue = product.quantity * product.price;
                            return `
                                <tr>
                                    <td>${product.name}</td>
                                    <td>${product.code}</td>
                                    <td>${this.getCategoryName(product.category)}</td>
                                    <td>${product.quantity}</td>
                                    <td>${product.price.toFixed(2)}</td>
                                    <td>${totalValue.toFixed(2)}</td>
                                    <td><span class="stock-status ${status.class}">${status.text}</span></td>
                                </tr>
                            `;
                        }).join('')}
                </tbody>
            </table>
        `;

        // إظهار زر الطباعة
        document.getElementById('printStockBtn').style.display = 'inline-block';
    }

    // إنشاء تقرير المنتجات قليلة المخزون
    generateLowStockReport() {
        const resultDiv = document.getElementById('stockReportResult');
        const lowStockProducts = this.products.filter(p => p.quantity < 10);

        if (lowStockProducts.length === 0) {
            resultDiv.innerHTML = '<p class="no-data">جميع المنتجات لديها مخزون كافي</p>';
            return;
        }

        resultDiv.innerHTML = `
            <h4>المنتجات قليلة المخزون (أقل من 10 قطع)</h4>
            <div class="report-summary">
                <div class="report-summary-item">
                    <h4>${lowStockProducts.length}</h4>
                    <p>منتجات قليلة المخزون</p>
                </div>
                <div class="report-summary-item">
                    <h4>${lowStockProducts.filter(p => p.quantity === 0).length}</h4>
                    <p>منتجات نفد مخزونها</p>
                </div>
            </div>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>المنتج</th>
                        <th>الكود</th>
                        <th>الكمية المتبقية</th>
                        <th>السعر</th>
                        <th>الحالة</th>
                        <th>الأولوية</th>
                    </tr>
                </thead>
                <tbody>
                    ${lowStockProducts
                        .sort((a, b) => a.quantity - b.quantity)
                        .map(product => {
                            const status = this.getStockStatus(product.quantity);
                            const priority = product.quantity === 0 ? 'عاجل جداً' :
                                           product.quantity < 3 ? 'عاجل' : 'متوسط';
                            const priorityClass = product.quantity === 0 ? 'stock-out' :
                                                product.quantity < 3 ? 'stock-low' : 'stock-medium';
                            return `
                                <tr>
                                    <td>${product.name}</td>
                                    <td>${product.code}</td>
                                    <td>${product.quantity}</td>
                                    <td>${product.price.toFixed(2)}</td>
                                    <td><span class="stock-status ${status.class}">${status.text}</span></td>
                                    <td><span class="stock-status ${priorityClass}">${priority}</span></td>
                                </tr>
                            `;
                        }).join('')}
                </tbody>
            </table>
        `;

        // إظهار زر الطباعة
        document.getElementById('printLowStockBtn').style.display = 'inline-block';
    }

    // إنشاء تقرير أفضل المنتجات مبيعاً
    generateTopProductsReport() {
        const resultDiv = document.getElementById('topProductsResult');

        if (this.sales.length === 0) {
            resultDiv.innerHTML = '<p class="no-data">لا توجد مبيعات لإنشاء التقرير</p>';
            return;
        }

        // تجميع المبيعات حسب المنتج
        const productSales = {};
        this.sales.forEach(sale => {
            if (!productSales[sale.productId]) {
                productSales[sale.productId] = {
                    name: sale.productName,
                    code: sale.productCode,
                    totalQuantity: 0,
                    totalRevenue: 0,
                    salesCount: 0
                };
            }
            productSales[sale.productId].totalQuantity += sale.quantity;
            productSales[sale.productId].totalRevenue += sale.total;
            productSales[sale.productId].salesCount += 1;
        });

        // ترتيب المنتجات حسب الإيرادات
        const topProducts = Object.values(productSales)
            .sort((a, b) => b.totalRevenue - a.totalRevenue)
            .slice(0, 10);

        resultDiv.innerHTML = `
            <h4>أفضل 10 منتجات مبيعاً</h4>
            <table class="report-table">
                <thead>
                    <tr>
                        <th>الترتيب</th>
                        <th>المنتج</th>
                        <th>الكود</th>
                        <th>عدد المبيعات</th>
                        <th>إجمالي الكمية</th>
                        <th>إجمالي الإيرادات (ج.م)</th>
                        <th>متوسط البيع</th>
                    </tr>
                </thead>
                <tbody>
                    ${topProducts.map((product, index) => `
                        <tr>
                            <td>${index + 1}</td>
                            <td>${product.name}</td>
                            <td>${product.code}</td>
                            <td>${product.salesCount}</td>
                            <td>${product.totalQuantity}</td>
                            <td>${product.totalRevenue.toFixed(2)}</td>
                            <td>${(product.totalRevenue / product.salesCount).toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="chart-bar">
                ${topProducts.slice(0, 5).map(product => {
                    const maxRevenue = Math.max(...topProducts.map(p => p.totalRevenue));
                    const height = (product.totalRevenue / maxRevenue) * 100;
                    return `
                        <div class="chart-item">
                            <div class="chart-bar-item" style="height: ${height}%"></div>
                            <div class="chart-label">${product.name}</div>
                            <div class="chart-value">${product.totalRevenue.toFixed(0)} ج.م</div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;

        // إظهار زر الطباعة
        document.getElementById('printTopProductsBtn').style.display = 'inline-block';
    }

    // تحميل البيانات التجريبية
    async loadSampleData() {
        if (confirm('هل تريد تحميل البيانات التجريبية؟ سيتم استبدال البيانات الحالية.')) {
            try {
                const response = await fetch('sample-data.json');
                const data = await response.json();

                if (data.products) {
                    this.products = data.products;
                    this.saveData('products', this.products);
                }

                if (data.sales) {
                    this.sales = data.sales;
                    this.saveData('sales', this.sales);
                }

                if (data.activities) {
                    this.saveData('activities', data.activities);
                }

                this.updateDashboard();
                this.renderProducts();
                this.renderSales();
                this.showAlert('تم تحميل البيانات التجريبية بنجاح', 'success');

            } catch (error) {
                this.showAlert('خطأ في تحميل البيانات التجريبية', 'error');
                console.error('Error loading sample data:', error);
            }
        }
    }
}

// تهيئة النظام
const system = new CarPartsSystem();

// وظائف مساعدة عامة
window.closeEditModal = () => system.closeEditModal();
