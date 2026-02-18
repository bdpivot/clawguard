const { ClawGuardAnalyzer } = require('./analyzer');
const { ReportGenerator } = require('./reporting');

// Main entry point for programmatic usage
class ClawGuard {
  constructor(options = {}) {
    this.options = options;
  }

  async analyze(projectPath, options = {}) {
    const analyzer = new ClawGuardAnalyzer({
      projectPath,
      verbose: options.verbose || this.options.verbose,
      ...options
    });

    const intent = await analyzer.analyzeIntent();
    const implementation = await analyzer.analyzeImplementation();
    const scores = await analyzer.calculateCongruency(intent, implementation);

    return {
      project: require('path').basename(projectPath),
      timestamp: new Date().toISOString(),
      intent,
      implementation,
      scores,
      overall: Math.round((scores.transparency + scores.completeness + scores.clarity + scores.consistency) / 4)
    };
  }

  async verify(projectPath, options = {}) {
    const analyzer = new ClawGuardAnalyzer({
      projectPath,
      verbose: false,
      ...options
    });

    return await analyzer.quickVerify();
  }

  generateReport(results, format = 'summary') {
    const reporter = new ReportGenerator();
    return reporter.generate(results, format);
  }

  static async analyze(projectPath, options = {}) {
    const clawguard = new ClawGuard(options);
    return await clawguard.analyze(projectPath, options);
  }

  static async verify(projectPath, options = {}) {
    const clawguard = new ClawGuard(options);
    return await clawguard.verify(projectPath, options);
  }

  static generateReport(results, format = 'summary') {
    const clawguard = new ClawGuard();
    return clawguard.generateReport(results, format);
  }
}

module.exports = { 
  ClawGuard,
  ClawGuardAnalyzer,
  ReportGenerator
};