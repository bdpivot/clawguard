#!/usr/bin/env node

// Example of using ClawGuard programmatically
const { ClawGuard } = require('../src');
const path = require('path');

async function runExample() {
  console.log('🔍 ClawGuard Example Analysis\n');

  // Example 1: Full analysis
  try {
    console.log('Running full analysis...');
    const projectPath = process.argv[2] || '../'; // Use provided path or parent directory
    
    const results = await ClawGuard.analyze(projectPath, {
      verbose: true
    });

    console.log('\n📊 Analysis Results:');
    console.log(`Overall Score: ${results.overall}/100`);
    console.log(`Transparency: ${results.scores.transparency}/100`);
    console.log(`Completeness: ${results.scores.completeness}/100`);
    console.log(`Clarity: ${results.scores.clarity}/100`);
    console.log(`Consistency: ${results.scores.consistency}/100`);

    // Generate report
    const report = ClawGuard.generateReport(results, 'summary');
    console.log('\n' + report);

  } catch (error) {
    console.error('Analysis failed:', error.message);
  }

  // Example 2: Quick verification
  try {
    console.log('\n🚀 Running quick verification...');
    const projectPath = process.argv[2] || '../';
    
    const verification = await ClawGuard.verify(projectPath);
    
    const status = verification.overall >= 80 ? '✅ VERIFIED' :
                   verification.overall >= 60 ? '⚠️  CAUTION' :
                   '❌ NEEDS WORK';
    
    console.log(`${status} - Score: ${verification.overall}/100`);
    
  } catch (error) {
    console.error('Verification failed:', error.message);
  }
}

if (require.main === module) {
  runExample();
}

module.exports = { runExample };