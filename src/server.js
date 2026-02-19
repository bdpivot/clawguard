const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Edition detection
const EDITION = process.env.CLAWGUARD_EDITION || 'opensource';
// opensource = single user, local only
// pro = single tenant, full features
// msp = multi-tenant

// In-memory storage (replace with DB for pro/msp)
let clients = [];
let assessments = [];

// MSP: Tenant middleware
const tenantMiddleware = (req, res, next) => {
  if (EDITION === 'msp') {
    req.tenantId = req.headers['x-tenant-id'] || 'default';
  } else {
    req.tenantId = 'local';
  }
  next();
};

app.use(tenantMiddleware);

// API Routes

// Get edition info
app.get('/api/edition', (req, res) => {
  res.json({
    edition: EDITION,
    features: {
      multiTenant: EDITION === 'msp',
      cloudSync: EDITION !== 'opensource',
      teamAccess: EDITION !== 'opensource',
      exportReports: true,
      customBranding: EDITION === 'msp'
    }
  });
});

// Clients
app.get('/api/clients', (req, res) => {
  const tenantClients = clients.filter(c => c.tenantId === req.tenantId);
  res.json(tenantClients);
});

app.post('/api/clients', (req, res) => {
  const client = {
    id: Date.now().toString(),
    tenantId: req.tenantId,
    createdAt: new Date().toISOString(),
    ...req.body
  };
  clients.push(client);
  res.json(client);
});

app.get('/api/clients/:id', (req, res) => {
  const client = clients.find(c => c.id === req.params.id && c.tenantId === req.tenantId);
  if (!client) return res.status(404).json({ error: 'Client not found' });
  res.json(client);
});

app.put('/api/clients/:id', (req, res) => {
  const index = clients.findIndex(c => c.id === req.params.id && c.tenantId === req.tenantId);
  if (index === -1) return res.status(404).json({ error: 'Client not found' });
  clients[index] = { ...clients[index], ...req.body, updatedAt: new Date().toISOString() };
  res.json(clients[index]);
});

// Assessments
app.get('/api/clients/:clientId/assessments', (req, res) => {
  const clientAssessments = assessments.filter(
    a => a.clientId === req.params.clientId && a.tenantId === req.tenantId
  );
  res.json(clientAssessments);
});

app.post('/api/clients/:clientId/assessments', (req, res) => {
  const assessment = {
    id: Date.now().toString(),
    clientId: req.params.clientId,
    tenantId: req.tenantId,
    createdAt: new Date().toISOString(),
    status: 'draft',
    ...req.body
  };
  assessments.push(assessment);
  res.json(assessment);
});

app.put('/api/assessments/:id', (req, res) => {
  const index = assessments.findIndex(a => a.id === req.params.id && a.tenantId === req.tenantId);
  if (index === -1) return res.status(404).json({ error: 'Assessment not found' });
  assessments[index] = { ...assessments[index], ...req.body, updatedAt: new Date().toISOString() };
  res.json(assessments[index]);
});

// AI Opportunity Scoring Engine
app.post('/api/score-opportunity', (req, res) => {
  const { process } = req.body;
  
  // Score based on the framework
  const scores = {
    repetitiveness: process.frequency === 'daily' ? 5 : process.frequency === 'weekly' ? 4 : process.frequency === 'monthly' ? 3 : 2,
    timeImpact: process.timePerOccurrence > 120 ? 5 : process.timePerOccurrence > 60 ? 4 : process.timePerOccurrence > 30 ? 3 : 2,
    errorRate: process.errorFrequency === 'often' ? 5 : process.errorFrequency === 'sometimes' ? 3 : 1,
    dataAvailability: process.isDigital ? 5 : 2,
    clearRules: process.hasDefinedSteps ? 5 : 2
  };
  
  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  
  let recommendation = '';
  let priority = '';
  
  if (totalScore >= 20) {
    recommendation = 'High-value automation opportunity. Prioritize for immediate implementation.';
    priority = 'high';
  } else if (totalScore >= 15) {
    recommendation = 'Good candidate with some considerations. Plan for Phase 2.';
    priority = 'medium';
  } else if (totalScore >= 10) {
    recommendation = 'Possible but may need process improvement first.';
    priority = 'low';
  } else {
    recommendation = 'Not ready for automation. Consider process redesign.';
    priority = 'not-ready';
  }
  
  // Suggest agent type
  let agentType = 'assistant';
  if (process.involvesClients) agentType = 'client-facing';
  if (process.involvesScheduling) agentType = 'coordinator';
  if (process.involvesDataEntry) agentType = 'operations';
  
  // Suggest integrations
  const suggestedIntegrations = [];
  if (process.usesEmail) suggestedIntegrations.push({ name: 'Gmail', category: 'communication' });
  if (process.usesCalendar) suggestedIntegrations.push({ name: 'Google Calendar', category: 'scheduling' });
  if (process.usesCRM) suggestedIntegrations.push({ name: 'Airtable', category: 'data' });
  if (process.usesDocuments) suggestedIntegrations.push({ name: 'Google Drive', category: 'storage' });
  if (process.usesSMS) suggestedIntegrations.push({ name: 'Twilio', category: 'communication' });
  
  res.json({
    scores,
    totalScore,
    maxScore: 25,
    priority,
    recommendation,
    suggestedAgentType: agentType,
    suggestedIntegrations,
    estimatedSetupHours: priority === 'high' ? '4-8' : priority === 'medium' ? '8-16' : '16+',
    estimatedROIWeeks: priority === 'high' ? '2-4' : priority === 'medium' ? '4-8' : '8+'
  });
});

// Generate Report
app.post('/api/generate-report', (req, res) => {
  const { clientId } = req.body;
  const client = clients.find(c => c.id === clientId);
  const clientAssessments = assessments.filter(a => a.clientId === clientId);
  
  if (!client) return res.status(404).json({ error: 'Client not found' });
  
  const report = {
    generatedAt: new Date().toISOString(),
    client: {
      name: client.name,
      industry: client.industry,
      teamSize: client.teamSize
    },
    summary: {
      totalProcesses: clientAssessments.length,
      highPriority: clientAssessments.filter(a => a.priority === 'high').length,
      mediumPriority: clientAssessments.filter(a => a.priority === 'medium').length,
      lowPriority: clientAssessments.filter(a => a.priority === 'low').length
    },
    assessments: clientAssessments,
    recommendations: generateRecommendations(client, clientAssessments)
  };
  
  res.json(report);
});

function generateRecommendations(client, assessments) {
  const recommendations = [];
  
  // Quick wins
  const quickWins = assessments.filter(a => a.priority === 'high');
  if (quickWins.length > 0) {
    recommendations.push({
      phase: 'Phase 1: Quick Wins (Weeks 1-2)',
      items: quickWins.map(a => a.processName),
      estimatedImpact: 'High - Immediate time savings'
    });
  }
  
  // Medium term
  const mediumTerm = assessments.filter(a => a.priority === 'medium');
  if (mediumTerm.length > 0) {
    recommendations.push({
      phase: 'Phase 2: Foundation (Weeks 3-4)',
      items: mediumTerm.map(a => a.processName),
      estimatedImpact: 'Medium - Process improvement'
    });
  }
  
  // Integration bundle
  const allIntegrations = new Set();
  assessments.forEach(a => {
    if (a.suggestedIntegrations) {
      a.suggestedIntegrations.forEach(i => allIntegrations.add(i.name));
    }
  });
  
  if (allIntegrations.size > 0) {
    recommendations.push({
      phase: 'Required Integrations',
      items: Array.from(allIntegrations),
      estimatedImpact: 'Foundation for all automation'
    });
  }
  
  return recommendations;
}

// Serve the dashboard
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.listen(PORT, () => {
  console.log(`🛡️  ClawGuard Dashboard running on http://localhost:${PORT}`);
  console.log(`📦 Edition: ${EDITION.toUpperCase()}`);
});

module.exports = app;