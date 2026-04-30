// 1. DATABASE CONFIGURATION
// Replace these with your actual credentials from your Supabase Dashboard
const supabaseUrl = 'https://wqlbmtjbjloxpvsbeqyb.supabase.co';
const supabaseKey = 'sb_publishable_gcyK2z_8lvbOgHNcJfdX1g_8QCWJ_Xi';
const supabase = supabasejs.createClient(supabaseUrl, supabaseKey);

// 2. APP STATE
const STATE = {
    patients: [],
    currentTab: 'all',
    searchQuery: ''
};

// 3. CLINICAL LOGIC (The "Engine")
const DOSE_TO_WEEKS = {
    '25': 4,
    '50': 4,
    '75': 4,
    '100': 4,
    '150': 4,
    '200': 2, // Example logic: higher doses might have different intervals
    'default': 4
};

function addWeeks(date, weeks) {
    const result = new Date(date);
    result.setDate(result.getDate() + (weeks * 7));
    return result.toISOString().split('T')[0];
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// 4. DATA FETCHING
async function fetchPatients() {
    showLoading(true);
    const { data, error } = await supabase
        .from('patients') // Ensure your table is named 'patients'
        .select('*')
        .order('Due Date', { ascending: true });

    if (error) {
        showToast("Error fetching data", "danger");
    } else {
        STATE.patients = data;
        renderUI();
        updateBadges();
    }
    showLoading(false);
}

// 5. FILTERING LOGIC
const getFilteredPatients = () => {
    return STATE.patients.filter(p => {
        const matchesSearch = p['Patient Name'].toLowerCase().includes(STATE.searchQuery.toLowerCase()) || 
                             p['File Number'].toString().includes(STATE.searchQuery);
        
        const isOverdue = new Date(p['Due Date']) < new Date();
        
        if (!matchesSearch) return false;
        if (STATE.currentTab === 'overdue') return isOverdue;
        if (STATE.currentTab === 'scheduled') return p['Status'] === 'Scheduled';
        return true;
    });
};

// 6. UI RENDERING
const renderUI = () => {
    const container = document.getElementById('mainContent');
    const filtered = getFilteredPatients();
    
    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state">No patients found.</div>`;
        return;
    }

    container.innerHTML = filtered.map(patient => {
        const isOverdue = new Date(patient['Due Date']) < new Date();
        const statusClass = isOverdue ? 'overdue' : 'scheduled';
        
        return `
        <div class="patient-card" id="card-${patient.id}" onclick="toggleExpand(${patient.id})">
            <div class="card-header">
                <div>
                    <div class="patient-name">${patient['Patient Name']}</div>
                    <div class="text-sm text-muted">File: #${patient['File Number']}</div>
                </div>
                <span class="status-badge ${statusClass}">
                    ${isOverdue ? '⚠️ Overdue' : '📅 Active'}
                </span>
            </div>

            <div class="meta-info">
                <span><strong>Dose:</strong> ${patient['Dose Prescribed']}mg</span>
                <span><strong>Due:</strong> ${formatDate(patient['Due Date'])}</span>
            </div>

            <div class="expanded-content" onclick="event.stopPropagation()">
                <div class="special-instructions-box">
                    <strong>Instructions:</strong>
                    <p>${patient['Special Instructions'] || 'None recorded.'}</p>
                </div>
                <div class="action-row">
                    <button class="btn-call" onclick="handleCall('${patient['Phone 1']}')">📞 Call</button>
                    <button class="btn-primary" onclick="openInjectionModal(${patient.id})">💉 Log Injection</button>
                </div>
            </div>
        </div>`;
    }).join('');
};

// 7. INTERACTIONS & EVENT HANDLERS
window.toggleExpand = (id) => {
    const el = document.getElementById(`card-${id}`);
    el.classList.toggle('is-expanded');
};

window.handleCall = (phone) => {
    window.location.href = `tel:${phone}`;
};

// Search handling
document.getElementById('searchInput').addEventListener('input', (e) => {
    STATE.searchQuery = e.target.value;
    renderUI();
});

// Tab handling
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelector('.tab-btn.active').classList.remove('active');
        btn.classList.add('active');
        STATE.currentTab = btn.dataset.tab;
        renderUI();
    });
});

// Helper for loading states
function showLoading(isLoading) {
    document.getElementById('loadingOverlay').style.display = isLoading ? 'flex' : 'none';
}

function updateBadges() {
    document.getElementById('cnt-all').innerText = STATE.patients.length;
    document.getElementById('cnt-overdue').innerText = STATE.patients.filter(p => new Date(p['Due Date']) < new Date()).length;
}

// 8. INITIALIZE
fetchPatients();