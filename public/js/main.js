const API_BASE_URL = '/api';

// DOM Elements
const appContainer = document.getElementById('app');

// Router logic
function initApp() {
    const path = window.location.pathname;
    
    if (path.endsWith('admin.html')) {
        initAdmin();
    } else if (path.endsWith('success.html')) {
        // Nothing to init
    } else if (path.endsWith('adopt.html')) {
        initAdopt();
    } else if (path.endsWith('breeds.html')) {
        initBreeds();
    } else {
        initCategories();
    }
}

// Categories Page
async function initCategories() {
    const categoriesGrid = document.getElementById('categoriesGrid');
    if (!categoriesGrid) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/categories`);
        const result = await response.json();
        
        categoriesGrid.innerHTML = '';
        
        result.data.forEach(category => {
            const card = document.createElement('a');
            card.href = `breeds.html?category_id=${category.id}&name=${encodeURIComponent(category.name)}`;
            card.className = 'glass-card category-card';
            
            card.innerHTML = `
                <div class="card-img-container">
                    <img src="images/categories/${category.image}" alt="${category.name}">
                </div>
                <div class="card-title">${category.name}</div>
                <div class="card-action">View Breeds &rarr;</div>
            `;
            
            categoriesGrid.appendChild(card);
        });
        
    } catch (error) {
        console.error('Error fetching categories:', error);
        categoriesGrid.innerHTML = '<p class="text-center">Failed to load categories.</p>';
    }
}

// Breeds Page
async function initBreeds() {
    const breedsGrid = document.getElementById('breedsGrid');
    const pageTitle = document.getElementById('pageTitle');
    if (!breedsGrid) return;
    
    const urlParams = new URLSearchParams(window.location.search);
    const categoryId = urlParams.get('category_id');
    const categoryName = urlParams.get('name') || 'Pets';
    
    if (pageTitle) {
        pageTitle.textContent = `Choose Your ${categoryName}`;
    }
    
    try {
        const url = categoryId ? `${API_BASE_URL}/breeds?category_id=${categoryId}` : `${API_BASE_URL}/breeds`;
        const response = await fetch(url);
        const result = await response.json();
        
        breedsGrid.innerHTML = '';
        
        if (result.data.length === 0) {
            breedsGrid.innerHTML = '<p class="text-center" style="grid-column: 1 / -1;">No breeds found for this category.</p>';
            return;
        }
        
        result.data.forEach(breed => {
            const card = document.createElement('a');
            card.href = `adopt.html?breed_id=${breed.id}&name=${encodeURIComponent(breed.name)}`;
            card.className = 'glass-card breed-card';
            
            // In the backend, images are stored like 'retriever.jpg'. We use the root categories folder for simplicity here.
            // A more complex app would organize them by category folder, but we flattened them in this setup.
            card.innerHTML = `
                <div class="card-img-container">
                    <img src="images/categories/${breed.image}" alt="${breed.name}">
                </div>
                <div class="card-title">${breed.name}</div>
                <div class="card-action">Adopt Me &rarr;</div>
            `;
            
            breedsGrid.appendChild(card);
        });
        
    } catch (error) {
        console.error('Error fetching breeds:', error);
        breedsGrid.innerHTML = '<p class="text-center">Failed to load breeds.</p>';
    }
}

// Adopt Page
async function initAdopt() {
    const adoptForm = document.getElementById('adoptForm');
    const breedNameEl = document.getElementById('breedName');
    const breedIdInput = document.getElementById('breedId');
    if (!adoptForm) return;
    
    const urlParams = new URLSearchParams(window.location.search);
    const breedId = urlParams.get('breed_id');
    const breedName = urlParams.get('name') || 'Pet';
    
    if (!breedId) {
        window.location.href = 'index.html';
        return;
    }
    
    breedNameEl.textContent = breedName;
    breedIdInput.value = breedId;
    
    adoptForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = new FormData(adoptForm);
        const data = Object.fromEntries(formData.entries());
        
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
        
        try {
            const response = await fetch(`${API_BASE_URL}/adopt`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });
            
            if (response.ok) {
                window.location.href = 'success.html';
            } else {
                const result = await response.json();
                alert(result.error || 'Failed to submit adoption request.');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Complete Adoption';
            }
        } catch (error) {
            console.error('Error submitting form:', error);
            alert('A network error occurred.');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Complete Adoption';
        }
    });
}

// Admin Logic
async function initAdmin() {
    const loginView = document.getElementById('loginView');
    const dashboardView = document.getElementById('dashboardView');
    const loginForm = document.getElementById('loginForm');
    const logoutBtn = document.getElementById('logoutBtn');
    const errorMsg = document.getElementById('errorMsg');
    
    // Check if logged in (simple token check)
    const token = localStorage.getItem('adminToken');
    
    if (token) {
        showDashboard();
    } else {
        loginView.classList.remove('hidden');
    }
    
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            errorMsg.classList.add('hidden');
            
            const formData = new FormData(loginForm);
            const data = Object.fromEntries(formData.entries());
            
            try {
                const response = await fetch(`${API_BASE_URL}/admin/login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                
                const result = await response.json();
                
                if (response.ok) {
                    localStorage.setItem('adminToken', result.token);
                    loginForm.reset();
                    showDashboard();
                } else {
                    errorMsg.textContent = result.error || 'Login failed';
                    errorMsg.classList.remove('hidden');
                }
            } catch (error) {
                errorMsg.textContent = 'Network error';
                errorMsg.classList.remove('hidden');
            }
        });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('adminToken');
            dashboardView.classList.add('hidden');
            loginView.classList.remove('hidden');
        });
    }
}

async function showDashboard() {
    document.getElementById('loginView').classList.add('hidden');
    document.getElementById('dashboardView').classList.remove('hidden');
    
    // Fetch stats
    try {
        const statsRes = await fetch(`${API_BASE_URL}/admin/stats`);
        const statsResult = await statsRes.json();
        
        document.getElementById('totalAdoptions').textContent = statsResult.data.adoptions;
        document.getElementById('totalBreeds').textContent = statsResult.data.breeds;
        document.getElementById('totalCategories').textContent = statsResult.data.categories;
        
        // Fetch adoptions
        const adoptionsRes = await fetch(`${API_BASE_URL}/admin/adoptions`);
        const adoptionsResult = await adoptionsRes.json();
        
        const tbody = document.getElementById('adoptionsTableBody');
        tbody.innerHTML = '';
        
        adoptionsResult.data.forEach(ad => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>#${ad.id}</td>
                <td>${ad.category_name}</td>
                <td>${ad.breed_name}</td>
                <td>${ad.adopter_name}</td>
                <td>${ad.email}</td>
                <td>${ad.phone}</td>
                <td>${new Date(ad.adoption_date).toLocaleDateString()}</td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (error) {
        console.error('Error fetching admin data:', error);
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', initApp);
