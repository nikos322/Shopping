class Product {
    constructor(id, name, category, price, availability) {
        this.id = id || 'A_' + Math.random().toString(36).substring(2,9);
        this.name = name;
        this.category = category;
        this.price = parseFloat(price);
        this.availability= String(availability) === 'true';
    }
}

class ProductStore {
    constructor() {
        this.storageKey ='products';
        this.products = [];
        this.customerStorageKey = 'customers';
        this.customers = [];
        this.load();
        this.loadCustomers();
        
        this.sortField = null;
        this.sortDirection = 'asc';
        this.searchTerm = '';
        this.selectedCategory = '';
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.lastDeleted = null;
        this.deleteTimeout = null;
    }

    load() {
        const data = localStorage.getItem(this.storageKey);
        if (data) {
            try {
                const parsed = JSON.parse(data);
                this.products = parsed.map(p => new Product(p.id, p.name, p.category, p.price, p.availability));
            } catch (err) {
                this.products = [];
            }
        } else {
            this.products = [
                new Product(1, 'Large Cat Tree', 'Houses', 88.99 , true),
                new Product(2, 'Mouse on a stick',"Toys", 9.49, false),
                new Product(3, 'Meowsss 1kg', 'Food', 4.39, true)
            ];
            this.save();
        }
    }

    save() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.products));
        this.render();
        this.updateCategoryFilterOptions();
    }

    saveCustomers() {
        localStorage.setItem(this.customerStorageKey, JSON.stringify(this.customers));
    }

    loadCustomers() {
        const data = localStorage.getItem(this.customerStorageKey);
        this.customers = data ? JSON.parse(data) : [];
    }

    add(product) {
        this.products.push(product);
        this.save();
    }

    update(id, updateData) {
        const index = this.products.findIndex(p => p.id === id);
        if (index !== -1) {
            this.products[index] = new Product(id, updateData.name, updateData.category, updateData.price, updateData.availability);
            this.save();
        }
    }

    delete(id, showUndo = true) {
        const index  = this.products.findIndex(p => p.id === id);
        if (index !== -1) {
            const deletedItem = this.products.splice(index , 1)[0];
            this.save();

            if (showUndo) {
                this.lastDeleted = {item: deletedItem, index: index};
                showUndoToast('The product was deleted successfully', () => {
                    this.undoDelete();
                })
            }
        }
    }

    undoDelete() {
        if (this.lastDeleted) {
            this.products.splice(this.lastDeleted.index, 0, this.lastDeleted.item)
            this.lastDeleted = null;
            this.save();
            showToast("Deletion Reverted");
        }
    }

    sortProducts(field) {
        if (this.sortField === field){
            this.sortDirection = this.sortDirection === 'asc' ? 'desc': 'asc';
        } else {
            this.sortField = field;
            this.sortDirection = 'asc';
        }

        this.products.sort((a,b) => {
            let valA = a[field];
            let valB = b[field];
            if (typeof valA === 'string') {
                valA = valA.toLowerCase();
                valB = valB.toLowerCase();
            }
            if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
            if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });
        this.render();
    }
    getFilteredProducts() {
        return this.products.filter(p => {
            const matchesSearch = p.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                                  p.category.toLowerCase().includes(this.searchTerm.toLowerCase());
            const matchesCategory = this.selectedCategory === '' || p.category === this.selectedCategory;
            return matchesCategory && matchesSearch;
        });
    }

    updateCategoryFilterOptions() {
        const categories = [...new Set(this.products.map(p => p.category))];
        const select = document.getElementById('categoryFilter');
        const currentVal = select.value;
        select.innerHTML = '<option value="">All</option>';
        categories.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            if (cat === currentVal) {
                opt.selected = true;
            }
            select.appendChild(opt);
        });
    }

    render() {
        const tbody = document.getElementById('productTableBody');
        const noMsg = document.getElementById('noProductsMsg');
        const filtered = this.getFilteredProducts();

        const totalPages = Math.ceil(filtered.length /this.itemsPerPage) || 1;
        if (this.currentPage > totalPages) {
            this.currentPage = totalPages;
        }
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const paginated = filtered.slice(start, start + this.itemsPerPage);

        tbody.innerHTML = '';
        if (paginated.length === 0) {
            noMsg.style.display = 'block';
        } else {
            noMsg.style.display = 'none';
            paginated.forEach(p => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${escapeHTML(p.name)}</td>
                    <td>${escapeHTML(p.category)}</td>
                    <td>${p.price.toFixed(2)} $</td>
                    <td>${p.availability ? '<span style="color:var(--success)">Available</span>' 
                        : '<span style="color:var(--danger)">Unavailable</span>'}</td>
                    <td class="action-cell">
                        <button type="button" onclick="editProduct('${p.id}')" class="btn-secondary">Edit</button>
                        <button type="button" onclick="confirmDeleteProduct('${p.id}')" class="btn-secondary">Delete</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
        this.renderPagination(totalPages);
    }

    renderPagination(totalPages) {
        const container = document.getElementById('paginationContainer');
        container.innerHTML = '';
        if (totalPages <= 1) {
            return
        }

        for (let i = 1; i <= totalPages; i++) {
            const btn = document.createElement('button');
            btn.textContent = i;
            if (i === this.currentPage) btn.className = 'active';
            btn.onclick = () => {
                this.currentPage = i;
            this.render();
            };
            container.appendChild(btn);
        }
    }

    exportJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.products, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", "products.json");
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
    }

    exportCSV() {
        let csvContent = "data:text/csv;charset=utf-8,ID,NAME,CATEGORY,PRICE,AVAILABILITY\r\n";
        this.products.forEach(p => {
            csvContent += `"${p.id}","${p.name}","${p.category}",${p.price},${p.availability}\r\n`;
        });
        const encodeUri = encodeURI(csvContent);
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", encodeUri);
        dlAnchor.setAttribute("download", "products.csv");
        dlAnchor.click();
        dlAnchor.remove();
    }

    importJSON() {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const imported = JSON.parse(e.target.result);
                if (!Array.isArray(imported)) throw new Error('Not Valid Format');
                let count = 0;
                imported.forEach(item => {
                    if (item.name && item.category && typeof item.price === 'number') {
                        this.products.push(new Product(null, item.name, item.category, item.price, item.availability));
                        count++;
                    }
                });
                this.save();
                showToast(`${count} items added successfully`);
            } catch (err) {
                alert('Error:' + err.message);
            }
            event.target.value= '';
        };
        reader.readAsText(file);
    }
}

const productStore = new ProductStore();

const productForm = document.getElementById('productForm');
productForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('productId').value;
    const name = document.getElementById('productName').value.trim();
    const category = document.getElementById('productCategory').value.trim();
    const price = document.getElementById('productPrice').value;
    const availability = document.getElementById('productAvailability').value;

    if (!name || !category || isNaN(price)) return;

    if (id) {
        productStore.update(id, {name, category, price, availability });
        showToast('Product Updated');
    } else {
        const newProd = new Product(null, name, category, price, availability);
        productStore.add(newProd);
        showToast('Product Added');
    }

    productForm.reset();
    document.getElementById('productId').value = '';
    document.getElementById('saveProductBtn').textContent = 'Add Product';
    document.getElementById('cancelEditBtn').style.display = 'none';
});

function editProduct(id) {
    const p = productStore.products.find(item => item.id === id);
    if (!p) return;
    document.getElementById('productId').value = p.id;
    document.getElementById('productName').value = p.name;
    document.getElementById('productCategory').value = p.category;
    document.getElementById('productPrice').value = p.price;
    document.getElementById('productAvailability').value = String(p.availability);
    document.getElementById('saveProductBtn').textContent = 'Save Changes';
    document.getElementById('cancelEditBtn').style.display = 'inline-block';
    window.scrollTo({ top: productForm.offsetTop - 50, behavior: 'smooth' });
}

document.getElementById('cancelEditBtn').addEventListener('click', () => {
    productForm.reset();
    document.getElementById('productId').value = '';
    document.getElementById('saveProductBtn').textContent = 'Add Product';
    document.getElementById('cancelEditBtn').style.display = 'none';
});

function confirmDeleteProduct(id) {
    if (confirm("Are you sure you want to delete this product?")) {
        productStore.delete(id, true);
    }
}

document.getElementById('searchInput').addEventListener('input', (e) => {
    productStore.searchTerm = e.target.value;
    productStore.currentPage = 1;
    productStore.render();
});

document.getElementById('categoryFilter').addEventListener('change', (e) => {
    productStore.selectedCategory = e.target.value;
    productStore.currentPage = 1;
    productStore.render();
});


const customerForm = document.getElementById('customerForm');
const regDateInput = document.getElementById('regDate');
regDateInput.valueAsDate = new Date();

const firstNameInput = document.getElementById('firstName');
const lastNameInput = document.getElementById('lastName');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const confirmPasswordInput = document.getElementById('confirmPassword');

function validateNameField(input, msgEl) {
    const val = input.value;
    const regex = /^[Α-ΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ\s-]+$/;
    if (val === '') {
        input.setCustomValidity("Mandatory Field");
        msgEl.textContent = "Mandatory Field";
        msgEl.className = "validation-msg invalid-text";
    } else if (!regex.test(val)) {
        input.setCustomValidity("Only capital greek letters, spaces, and '-' ");
        msgEl.textContent = "Not Valid";
        msgEl.className = "validation-msg invalid-text";
    } else {
        input.setCustomValidity("");
        msgEl.textContent = "Valid";
        msgEl.className = "validation-msg valid-text";
    }
}

firstNameInput.addEventListener('input', () => validateNameField(firstNameInput, document.getElementById('firstName')));
lastNameInput.addEventListener('input', () => validateNameField(lastNameInput, document.getElementById('lastName')));

emailInput.addEventListener('input', () => {
    const val = emailInput.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const emailMsg = document.getElementById('emailMsg');

    const isDuplicate = productStore.customers.some(c => c.email === val);

    if (val === '') {
        emailInput.setCustomValidity("Email is mandatory.");
        emailMsg.textContent = "Email is mandatory.";
        emailMsg.className = "validation-msg invalid-text";
    } else if (!emailRegex.test(val)) {
        emailInput.setCustomValidity("Not Valid");
        emailMsg.textContent = "Not Valid";
        emailMsg.className = "validation-msg invalid-text";
    } else if (isDuplicate) {
        emailInput.setCustomValidity("Already in use");
        emailMsg.textContent = "Already in use";
        emailMsg.className = "validation-msg invalid-text";
    } else {
        emailInput.setCustomValidity("");
        emailMsg.textContent = "Valid";
        emailMsg.className = "validation-msg valid-text";
    }
});

passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    const hasLength = val.length >= 8;
    const hasCharNum = /[a-zA-Z]/.test(val) && /\d/.test(val);
    const hasSymbol = /[!@#$%^&*]/.test(val);

    document.getElementById('rule-length').innerHTML = (hasLength ? '✔' : '❌') + 'At least 8 characters long';
    document.getElementById('rule-length').className = 'rule-item ' + (hasLength ? 'valid-text' : 'invalid-text');

    document.getElementById('rule-char').innerHTML = (hasCharNum ? '✔' : '❌') + 'At least 1 number and letter';
    document.getElementById('rule-char').className = 'rule-item ' + (hasCharNum ? 'valid-text' : 'invalid-text');

    document.getElementById('rule-symbol').innerHTML = (hasSymbol ? '✔' : '❌') + 'At least one symbol (!@#$%^&*)';
    document.getElementById('rule-symbol').className = 'rule-item ' + (hasSymbol ? 'valid-text' : 'invalid-text');

    if (hasLength && hasCharNum && hasSymbol) {
        passwordInput.setCustomValidity('');
    } else {
        passwordInput.setCustomValidity('Requirements not met');
    }
    if (confirmPasswordInput.value) validateConfirmPassword();
});

function validateConfirmPassword() {
    const confirmMsg = document.getElementById('confirmPasswordMsg');
    if (confirmPasswordInput.value !== passwordInput.value) {
        confirmPasswordInput.setCustomValidity("Password do not match");
        confirmMsg.textContent = "Password do not match";
        confirmMsg.className = "validation-msg invalid-text";
    } else {
        confirmPasswordInput.setCustomValidity("");
        confirmMsg.textContent = "Matching";
        confirmMsg.className = "validation-msg valid-text";
    }
}

confirmPasswordInput.addEventListener('input', validateConfirmPassword);

customerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!customerForm.checkValidity()) {
        customerForm.reportValidity();
        return;
    }

    const newCustomer = {
        firstName: firstNameInput.value,
        lastName: lastNameInput.value,
        email: emailInput.value.trim(),
        regDate: regDateInput.value,
        password: passwordInput.value
    };

    productStore.customers.push(newCustomer);
    productStore.saveCustomers();
    showToast("Ο πελάτης εγράφη επιτυχώς!");
    customerForm.reset();
    regDateInput.valueAsDate = new Date();
    document.querySelectorAll('.validation-msg').forEach(el => el.textContent = '');
    document.querySelectorAll('.rule-item').forEach(el => {
        el.className = 'rule-item';
        el.innerHTML = el.innerHTML.replace('✔', '❌');
    });
});

function showToast(message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function showUndoToast(message, undoCallback) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${message}</span> <button id="undoBtn">Undo</button>`;

    toast.querySelector('#undoBtn').onclick = () => {
        undoCallback();
        toast.remove();
    };

    setTimeout(() => {
        if (toast.parentElement) {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }
    }, 5000);
}

function escapeHTML(str) {
    return str.replace(/[&<>'"]/g,
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

function createId() {
    return 'A_'+ Math.random().toString(36).substring(2,9)
}

productStore.render();