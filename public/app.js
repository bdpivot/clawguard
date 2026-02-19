// ClawGuard Dashboard Application

let selectedClient = null;
let opportunities = [];
let editionInfo = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadEdition();
  await loadClients();
  setupForms();
});

// Load edition info
async function loadEdition() {
  try {
    const res = await fetch('/api/edition');
    editionInfo = await res.json();
    
    const badge = document.getElementById('edition-badge');
    const editionLabels = {
      'opensource': { text: 'Open Source', class: 'bg-gray-100 text-gray-600' },
      'pro': { text: 'Pro Edition', class: 'bg-indigo-100 text-indigo-700' },
      'msp': { text: 'MSP Edition', class: 'bg-purple-100 text-purple-700' }
    };
    
    const label = editionLabels[editionInfo.edition] || editionLabels['opensource'];
    badge.textContent = label.text;
    badge.className = `px-3 py-1 rounded-full text-xs font-medium ${label.class}`;
  } catch (err) {
    console.error('Failed to load edition:', err);
  }
}

// Load clients list
async function loadClients() {
  try {
    const res = await fetch('/api/clients');
    const clients = await res.json();
    renderClients(clients);
  } catch (err) {
    console.error('Failed to load clients:', err);
  }
}

// Render clients grid
function renderClients(clients) {
  const container = document.getElementById('clients-list');
  
  if (clients.length === 0) {
    container.innerHTML = `
      <div class="col-span-full text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
        <div class="text-4xl mb-3">🏢</div>
        <p class="text-gray-500 mb-4">No clients yet</p>
        <button onclick="showNewClientModal()" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm">
          Add Your First Client
        </button>
      </div>
    `;
    return;
  }
  
  container.innerHTML = clients.map(client => `
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-4 card-hover cursor-pointer" onclick="selectClient('${client.id}')">
      <div class="flex items-start justify-between">
        <div>
          <h3 class="font-semibold text-gray-900">${escapeHtml(client.name)}</h3>
          <p class="text-sm text-gray-500">${formatIndustry(client.industry)} • ${client.teamSize}</p>
        </div>
        <span class="text-2xl">${getIndustryEmoji(client.industry)}</span>
      </div>
      ${client.contact ? `<p class="text-xs text-gray-400 mt-2">📞 ${escapeHtml(client.contact)}</p>` : ''}
    </div>
  `).join('');
}

// Select a client
async function selectClient(clientId) {
  try {
    const res = await fetch(`/api/clients/${clientId}`);
    selectedClient = await res.json();
    
    document.getElementById('selected-client-name').textContent = selectedClient.name;
    document.getElementById('selected-client-info').textContent = 
      `${formatIndustry(selectedClient.industry)} • ${selectedClient.teamSize}`;
    
    document.getElementById('client-section').classList.add('hidden');
    document.getElementById('assessment-section').classList.remove('hidden');
    
    // Load existing assessments
    await loadAssessments();
  } catch (err) {
    console.error('Failed to select client:', err);
  }
}

// Deselect client
function deselectClient() {
  selectedClient = null;
  opportunities = [];
  document.getElementById('client-section').classList.remove('hidden');
  document.getElementById('assessment-section').classList.add('hidden');
  document.getElementById('opportunities-list').innerHTML = '';
  document.getElementById('report-section').classList.add('hidden');
}

// Load assessments for selected client
async function loadAssessments() {
  try {
    const res = await fetch(`/api/clients/${selectedClient.id}/assessments`);
    opportunities = await res.json();
    renderOpportunities();
  } catch (err) {
    console.error('Failed to load assessments:', err);
  }
}

// Render opportunities list
function renderOpportunities() {
  const container = document.getElementById('opportunities-list');
  
  if (opportunities.length === 0) {
    container.innerHTML = `
      <div class="text-center py-8 bg-white rounded-xl border border-dashed border-gray-300">
        <p class="text-gray-500">Use the form above to assess business processes and identify AI opportunities.</p>
      </div>
    `;
    document.getElementById('report-section').classList.add('hidden');
    return;
  }
  
  // Sort by score
  const sorted = [...opportunities].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
  
  container.innerHTML = sorted.map(opp => `
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-4 card-hover">
      <div class="flex items-start justify-between mb-3">
        <div>
          <h4 class="font-semibold text-gray-900">${escapeHtml(opp.processName)}</h4>
          <p class="text-sm text-gray-500">${opp.recommendation || 'Pending analysis'}</p>
        </div>
        <div class="score-${opp.priority || 'low'} px-3 py-1 rounded-full text-white text-sm font-medium">
          ${opp.totalScore || 0}/25
        </div>
      </div>
      
      ${opp.scores ? `
      <div class="grid grid-cols-5 gap-2 mb-3">
        ${renderScoreBar('Repetitive', opp.scores.repetitiveness)}
        ${renderScoreBar('Time Impact', opp.scores.timeImpact)}
        ${renderScoreBar('Error Rate', opp.scores.errorRate)}
        ${renderScoreBar('Digital', opp.scores.dataAvailability)}
        ${renderScoreBar('Clear Rules', opp.scores.clearRules)}
      </div>
      ` : ''}
      
      <div class="flex flex-wrap gap-2 mt-3">
        ${opp.suggestedAgentType ? `
          <span class="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">
            🤖 ${formatAgentType(opp.suggestedAgentType)}
          </span>
        ` : ''}
        ${(opp.suggestedIntegrations || []).map(i => `
          <span class="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
            ${i.name}
          </span>
        `).join('')}
      </div>
      
      ${opp.estimatedSetupHours ? `
      <div class="flex justify-between text-xs text-gray-400 mt-3 pt-3 border-t border-gray-100">
        <span>⏱️ Setup: ${opp.estimatedSetupHours} hours</span>
        <span>📈 ROI: ${opp.estimatedROIWeeks} weeks</span>
      </div>
      ` : ''}
    </div>
  `).join('');
  
  document.getElementById('report-section').classList.remove('hidden');
}

function renderScoreBar(label, score) {
  const percentage = (score / 5) * 100;
  return `
    <div class="text-center">
      <div class="h-1 bg-gray-200 rounded-full overflow-hidden">
        <div class="h-full bg-indigo-500 rounded-full" style="width: ${percentage}%"></div>
      </div>
      <p class="text-xs text-gray-400 mt-1">${label}</p>
    </div>
  `;
}

// Setup form handlers
function setupForms() {
  // New client form
  document.getElementById('new-client-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const client = {
      name: document.getElementById('client-name').value,
      industry: document.getElementById('client-industry').value,
      teamSize: document.getElementById('client-team-size').value,
      contact: document.getElementById('client-contact').value,
      email: document.getElementById('client-email').value
    };
    
    try {
      await fetch('/api/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(client)
      });
      
      hideNewClientModal();
      await loadClients();
      e.target.reset();
    } catch (err) {
      console.error('Failed to create client:', err);
      alert('Failed to create client. Please try again.');
    }
  });
  
  // Process assessment form
  document.getElementById('process-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const process = {
      processName: document.getElementById('process-name').value,
      frequency: document.getElementById('process-frequency').value,
      timePerOccurrence: parseInt(document.getElementById('process-time').value),
      errorFrequency: document.getElementById('process-errors').value,
      isDigital: document.getElementById('process-digital').checked,
      hasDefinedSteps: document.getElementById('process-defined').checked,
      usesEmail: document.getElementById('uses-email').checked,
      usesCalendar: document.getElementById('uses-calendar').checked,
      usesCRM: document.getElementById('uses-crm').checked,
      usesDocuments: document.getElementById('uses-documents').checked,
      usesSMS: document.getElementById('uses-sms').checked,
      involvesClients: document.getElementById('involves-clients').checked,
      involvesScheduling: document.getElementById('involves-scheduling').checked,
      involvesDataEntry: document.getElementById('involves-data-entry').checked
    };
    
    try {
      // Score the opportunity
      const scoreRes = await fetch('/api/score-opportunity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ process })
      });
      const scores = await scoreRes.json();
      
      // Save the assessment
      const assessment = { ...process, ...scores };
      await fetch(`/api/clients/${selectedClient.id}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assessment)
      });
      
      await loadAssessments();
      e.target.reset();
      
      // Reset checkboxes to defaults
      document.getElementById('process-digital').checked = true;
      document.getElementById('process-defined').checked = true;
      
    } catch (err) {
      console.error('Failed to score process:', err);
      alert('Failed to analyze process. Please try again.');
    }
  });
}

// Generate report
async function generateReport() {
  if (!selectedClient) return;
  
  try {
    const res = await fetch('/api/generate-report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId: selectedClient.id })
    });
    const report = await res.json();
    
    renderReport(report);
    showReportModal();
  } catch (err) {
    console.error('Failed to generate report:', err);
    alert('Failed to generate report. Please try again.');
  }
}

function renderReport(report) {
  const container = document.getElementById('report-content');
  
  const highPriority = opportunities.filter(o => o.priority === 'high');
  const mediumPriority = opportunities.filter(o => o.priority === 'medium');
  const lowPriority = opportunities.filter(o => o.priority === 'low');
  
  container.innerHTML = `
    <div class="space-y-6">
      <div class="bg-gray-50 rounded-lg p-4">
        <h4 class="font-semibold text-gray-900 mb-2">${escapeHtml(report.client.name)}</h4>
        <p class="text-sm text-gray-600">${formatIndustry(report.client.industry)} • ${report.client.teamSize}</p>
        <p class="text-xs text-gray-400 mt-1">Generated: ${new Date(report.generatedAt).toLocaleString()}</p>
      </div>
      
      <div>
        <h4 class="font-semibold text-gray-900 mb-3">📊 Summary</h4>
        <div class="grid grid-cols-4 gap-3">
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <p class="text-2xl font-bold text-gray-900">${report.summary.totalProcesses}</p>
            <p class="text-xs text-gray-500">Processes</p>
          </div>
          <div class="text-center p-3 bg-green-50 rounded-lg">
            <p class="text-2xl font-bold text-green-600">${report.summary.highPriority}</p>
            <p class="text-xs text-gray-500">High Priority</p>
          </div>
          <div class="text-center p-3 bg-yellow-50 rounded-lg">
            <p class="text-2xl font-bold text-yellow-600">${report.summary.mediumPriority}</p>
            <p class="text-xs text-gray-500">Medium</p>
          </div>
          <div class="text-center p-3 bg-gray-50 rounded-lg">
            <p class="text-2xl font-bold text-gray-600">${report.summary.lowPriority}</p>
            <p class="text-xs text-gray-500">Low/Later</p>
          </div>
        </div>
      </div>
      
      ${report.recommendations.length > 0 ? `
      <div>
        <h4 class="font-semibold text-gray-900 mb-3">🎯 Implementation Roadmap</h4>
        <div class="space-y-3">
          ${report.recommendations.map(rec => `
            <div class="border-l-4 border-indigo-500 pl-4 py-2">
              <p class="font-medium text-gray-900">${rec.phase}</p>
              <ul class="text-sm text-gray-600 mt-1">
                ${rec.items.map(item => `<li>• ${escapeHtml(item)}</li>`).join('')}
              </ul>
              <p class="text-xs text-gray-400 mt-1">${rec.estimatedImpact}</p>
            </div>
          `).join('')}
        </div>
      </div>
      ` : ''}
      
      ${highPriority.length > 0 ? `
      <div>
        <h4 class="font-semibold text-gray-900 mb-3">🚀 Quick Wins (High Priority)</h4>
        <ul class="space-y-2">
          ${highPriority.map(o => `
            <li class="flex items-center space-x-2">
              <span class="w-2 h-2 bg-green-500 rounded-full"></span>
              <span class="text-gray-700">${escapeHtml(o.processName)}</span>
              <span class="text-xs text-gray-400">(${o.totalScore}/25)</span>
            </li>
          `).join('')}
        </ul>
      </div>
      ` : ''}
      
      <div class="bg-indigo-50 rounded-lg p-4">
        <h4 class="font-semibold text-indigo-900 mb-2">💡 Next Steps</h4>
        <ol class="text-sm text-indigo-800 space-y-1">
          <li>1. Review and prioritize identified opportunities</li>
          <li>2. Schedule discovery session for high-priority processes</li>
          <li>3. Begin Phase 1 implementation (${highPriority.length} quick wins)</li>
          <li>4. Measure results and expand to Phase 2</li>
        </ol>
      </div>
    </div>
  `;
}

// Export functions
function exportReport(format) {
  if (format === 'json') {
    const data = {
      client: selectedClient,
      opportunities: opportunities,
      generatedAt: new Date().toISOString()
    };
    downloadFile(
      JSON.stringify(data, null, 2),
      `clawguard-${selectedClient.name.toLowerCase().replace(/\s+/g, '-')}-report.json`,
      'application/json'
    );
  } else if (format === 'pdf') {
    alert('PDF export coming soon! For now, use your browser\'s Print to PDF feature.');
    window.print();
  }
}

function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Modal functions
function showNewClientModal() {
  document.getElementById('new-client-modal').classList.remove('hidden');
}

function hideNewClientModal() {
  document.getElementById('new-client-modal').classList.add('hidden');
}

function showReportModal() {
  document.getElementById('report-modal').classList.remove('hidden');
}

function hideReportModal() {
  document.getElementById('report-modal').classList.add('hidden');
}

// Utility functions
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatIndustry(industry) {
  const labels = {
    'professional-services': 'Professional Services',
    'healthcare': 'Healthcare',
    'nonprofit': 'Nonprofit',
    'creative': 'Creative/Agency',
    'trade': 'Trade/Service',
    'other': 'Other'
  };
  return labels[industry] || industry;
}

function getIndustryEmoji(industry) {
  const emojis = {
    'professional-services': '⚖️',
    'healthcare': '🏥',
    'nonprofit': '💝',
    'creative': '🎨',
    'trade': '🔧',
    'other': '🏢'
  };
  return emojis[industry] || '🏢';
}

function formatAgentType(type) {
  const labels = {
    'assistant': 'Assistant Agent',
    'client-facing': 'Client-Facing Agent',
    'coordinator': 'Coordinator Agent',
    'operations': 'Operations Agent'
  };
  return labels[type] || type;
}