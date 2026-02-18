const chalk = require('chalk');

class ReportGenerator {
  generate(results, format = 'summary') {
    switch (format) {
      case 'json':
        return JSON.stringify(results, null, 2);
      case 'detailed':
        return this.generateDetailedReport(results);
      case 'text':
        return this.generateTextReport(results);
      case 'summary':
      default:
        return this.generateSummaryReport(results);
    }
  }

  generateSummaryReport(results) {
    const { project, scores, overall, intent, implementation } = results;
    
    let report = '';
    
    // Header
    report += chalk.cyan.bold(`🔍 ClawGuard Analysis: ${project}\n`);
    report += chalk.gray(`Analysis completed: ${new Date(results.timestamp).toLocaleString()}\n\n`);
    
    // Intent Summary
    report += chalk.cyan('📋 Intent Analysis:\n');
    if (intent.stated_purpose) {
      report += `   ✓ Claims to be: "${intent.stated_purpose}"\n`;
    }
    if (intent.documented_features.length > 0) {
      report += `   ✓ Documented features: ${intent.documented_features.slice(0, 3).join(', ')}${intent.documented_features.length > 3 ? '...' : ''}\n`;
    }
    if (intent.claimed_personality) {
      report += `   ✓ Stated personality: "${intent.claimed_personality}"\n`;
    }
    report += '\n';
    
    // Implementation Summary
    report += chalk.cyan('⚙️  Implementation Analysis:\n');
    if (implementation.detected_skills.length > 0) {
      const skillNames = implementation.detected_skills.map(s => s.name).slice(0, 3);
      report += `   ✓ Detected skills: ${skillNames.join(', ')}${implementation.detected_skills.length > 3 ? '...' : ''}\n`;
    }
    
    // Find gaps and extras
    const gaps = scores.details.completeness_gaps.slice(0, 2);
    const extras = scores.details.transparency_issues.slice(0, 2);
    
    if (extras.length > 0) {
      report += chalk.yellow(`   ⚠️  Undocumented: ${extras.join(', ')}\n`);
    }
    if (gaps.length > 0) {
      report += chalk.red(`   ❌ Missing: ${gaps.join(', ')}\n`);
    }
    
    report += '\n';
    
    // Scores
    report += chalk.cyan('📈 Congruency Scores:\n');
    report += `   Transparency:  ${this.formatScore(scores.transparency)}\n`;
    report += `   Completeness:  ${this.formatScore(scores.completeness)}\n`;
    report += `   Clarity:       ${this.formatScore(scores.clarity)}\n`;
    report += `   Consistency:   ${this.formatScore(scores.consistency)}\n\n`;
    
    // Overall Rating
    const overallStatus = this.getOverallStatus(overall);
    report += chalk.cyan('🎯 Overall Rating: ') + overallStatus + '\n\n';
    
    // Recommendations
    const recommendations = this.generateRecommendations(results);
    if (recommendations.length > 0) {
      report += chalk.cyan('💡 Recommendations:\n');
      recommendations.forEach((rec, i) => {
        report += `   ${i + 1}. ${rec}\n`;
      });
    }
    
    return report;
  }

  generateDetailedReport(results) {
    let report = this.generateSummaryReport(results);
    
    // Add detailed breakdowns
    report += '\n' + chalk.cyan.bold('🔬 Detailed Analysis\n');
    
    // Intent details
    report += chalk.cyan('📋 Complete Intent Analysis:\n');
    report += `   Purpose: ${results.intent.stated_purpose || 'Not specified'}\n`;
    report += `   Personality: ${results.intent.claimed_personality || 'Not specified'}\n`;
    report += `   Features (${results.intent.documented_features.length}): ${results.intent.documented_features.join(', ') || 'None documented'}\n`;
    report += `   Capabilities (${results.intent.promised_capabilities.length}): ${results.intent.promised_capabilities.join(', ') || 'None specified'}\n`;
    if (results.intent.tone_analysis) {
      report += `   Tone: ${results.intent.tone_analysis.tone_classification} (score: ${results.intent.tone_analysis.sentiment_score})\n`;
    }
    report += `   Confidence: ${results.intent.confidence_level}/100\n\n`;
    
    // Implementation details
    report += chalk.cyan('⚙️  Complete Implementation Analysis:\n');
    report += `   Skills (${results.implementation.detected_skills.length}): ${results.implementation.detected_skills.map(s => s.name).join(', ') || 'None detected'}\n`;
    report += `   Capabilities (${results.implementation.actual_capabilities.length}): ${results.implementation.actual_capabilities.slice(0, 10).join(', ')}${results.implementation.actual_capabilities.length > 10 ? '...' : ''}\n`;
    report += `   API Usage: ${results.implementation.api_usage.length} external calls detected\n`;
    report += `   Complexity: ${results.implementation.complexity_metrics.overall_complexity}\n\n`;
    
    // All issues
    if (results.scores.details.transparency_issues.length > 0) {
      report += chalk.yellow('⚠️  Transparency Issues:\n');
      results.scores.details.transparency_issues.forEach(issue => {
        report += `   • ${issue}\n`;
      });
      report += '\n';
    }
    
    if (results.scores.details.completeness_gaps.length > 0) {
      report += chalk.red('❌ Completeness Gaps:\n');
      results.scores.details.completeness_gaps.forEach(gap => {
        report += `   • ${gap}\n`;
      });
      report += '\n';
    }
    
    if (results.scores.details.clarity_problems.length > 0) {
      report += chalk.blue('📖 Clarity Problems:\n');
      results.scores.details.clarity_problems.forEach(problem => {
        report += `   • ${problem}\n`;
      });
      report += '\n';
    }
    
    if (results.scores.details.consistency_warnings.length > 0) {
      report += chalk.magenta('🔄 Consistency Warnings:\n');
      results.scores.details.consistency_warnings.forEach(warning => {
        report += `   • ${warning}\n`;
      });
      report += '\n';
    }
    
    return report;
  }

  generateTextReport(results) {
    // Plain text version for CI/automation
    let report = `ClawGuard Analysis: ${results.project}\n`;
    report += `Timestamp: ${results.timestamp}\n`;
    report += `Overall Score: ${results.overall}/100\n\n`;
    
    report += `Transparency: ${results.scores.transparency}/100\n`;
    report += `Completeness: ${results.scores.completeness}/100\n`;
    report += `Clarity: ${results.scores.clarity}/100\n`;
    report += `Consistency: ${results.scores.consistency}/100\n\n`;
    
    if (results.scores.details.transparency_issues.length > 0) {
      report += 'Transparency Issues:\n';
      results.scores.details.transparency_issues.forEach(issue => {
        report += `- ${issue}\n`;
      });
      report += '\n';
    }
    
    if (results.scores.details.completeness_gaps.length > 0) {
      report += 'Completeness Gaps:\n';
      results.scores.details.completeness_gaps.forEach(gap => {
        report += `- ${gap}\n`;
      });
      report += '\n';
    }
    
    const recommendations = this.generateRecommendations(results);
    if (recommendations.length > 0) {
      report += 'Recommendations:\n';
      recommendations.forEach((rec, i) => {
        report += `${i + 1}. ${rec}\n`;
      });
    }
    
    return report;
  }

  formatScore(score) {
    const scoreText = `${score}/100`;
    if (score >= 80) {
      return chalk.green(scoreText + ' ✓');
    } else if (score >= 60) {
      return chalk.yellow(scoreText + ' ⚠️');
    } else {
      return chalk.red(scoreText + ' ❌');
    }
  }

  getOverallStatus(overall) {
    if (overall >= 90) {
      return chalk.green.bold(`${overall}/100 - Excellent`);
    } else if (overall >= 75) {
      return chalk.green(`${overall}/100 - Good`);
    } else if (overall >= 60) {
      return chalk.yellow(`${overall}/100 - Acceptable`);
    } else if (overall >= 40) {
      return chalk.red(`${overall}/100 - Needs Alignment`);
    } else {
      return chalk.red.bold(`${overall}/100 - Significant Issues`);
    }
  }

  generateRecommendations(results) {
    const recommendations = [];
    const { scores, intent, implementation } = results;
    
    // Transparency recommendations
    if (scores.transparency < 70) {
      if (scores.details.transparency_issues.length > 0) {
        recommendations.push('Document undiscovered features in SOUL.md or README.md');
      }
      if (implementation.detected_skills.length > intent.documented_features.length) {
        recommendations.push('Add skill descriptions to match actual capabilities');
      }
    }
    
    // Completeness recommendations
    if (scores.completeness < 70) {
      if (scores.details.completeness_gaps.length > 0) {
        recommendations.push('Implement promised features or remove claims from documentation');
      }
      if (intent.promised_capabilities.length > implementation.actual_capabilities.length) {
        recommendations.push('Develop missing capabilities or clarify documentation scope');
      }
    }
    
    // Clarity recommendations
    if (scores.clarity < 70) {
      if (!intent.stated_purpose) {
        recommendations.push('Add clear purpose statement to SOUL.md');
      }
      if (!intent.claimed_personality) {
        recommendations.push('Define agent personality and interaction style');
      }
      if (intent.documented_features.length === 0) {
        recommendations.push('Document core features and capabilities');
      }
    }
    
    // Consistency recommendations
    if (scores.consistency < 70) {
      if (intent.tone_analysis && intent.tone_analysis.sentiment_score < -1) {
        recommendations.push('Review documentation tone for positive, helpful language');
      }
      recommendations.push('Ensure behavioral patterns match documented personality');
    }
    
    // General improvement suggestions
    if (results.overall < 60) {
      recommendations.push('Consider restructuring project documentation for clarity');
      recommendations.push('Run ClawGuard again after making improvements to track progress');
    }
    
    return recommendations;
  }
}

module.exports = { ReportGenerator };