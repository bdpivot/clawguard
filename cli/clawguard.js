#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const ora = require('ora');
const path = require('path');
const fs = require('fs');

const { ClawGuardAnalyzer } = require('../src/analyzer');
const { ReportGenerator } = require('../src/reporting');

const program = new Command();

program
  .name('clawguard')
  .description('🔍 Semantic rating system for OpenClaw projects')
  .version('0.1.0');

program
  .command('analyze')
  .description('Analyze an OpenClaw project for intent-code congruency')
  .argument('<project-path>', 'Path to OpenClaw project directory')
  .option('-o, --output <file>', 'Output file for analysis results', 'analysis-results.json')
  .option('-f, --format <type>', 'Output format: json, text, summary', 'summary')
  .option('--threshold <score>', 'Minimum overall score (for CI)', 70)
  .option('--verbose', 'Detailed analysis output')
  .action(async (projectPath, options) => {
    const spinner = ora('🔍 Analyzing OpenClaw project...').start();
    
    try {
      // Validate project path
      if (!fs.existsSync(projectPath)) {
        spinner.fail(`Project path not found: ${projectPath}`);
        process.exit(1);
      }

      // Initialize analyzer
      const analyzer = new ClawGuardAnalyzer({
        verbose: options.verbose,
        projectPath: path.resolve(projectPath)
      });

      // Run analysis
      spinner.text = '📋 Extracting intent from documentation...';
      const intentAnalysis = await analyzer.analyzeIntent();
      
      spinner.text = '⚙️  Analyzing implementation...';
      const implementationAnalysis = await analyzer.analyzeImplementation();
      
      spinner.text = '📊 Calculating congruency scores...';
      const congruencyScores = await analyzer.calculateCongruency(intentAnalysis, implementationAnalysis);
      
      const results = {
        project: path.basename(projectPath),
        timestamp: new Date().toISOString(),
        intent: intentAnalysis,
        implementation: implementationAnalysis,
        scores: congruencyScores,
        overall: Math.round((congruencyScores.transparency + congruencyScores.completeness + 
                            congruencyScores.clarity + congruencyScores.consistency) / 4)
      };

      // Generate output
      const reporter = new ReportGenerator();
      
      if (options.format === 'json') {
        fs.writeFileSync(options.output, JSON.stringify(results, null, 2));
        spinner.succeed(`📄 Analysis saved to ${options.output}`);
      } else {
        const report = reporter.generate(results, options.format);
        console.log('\n' + report);
        
        if (options.output !== 'analysis-results.json') {
          fs.writeFileSync(options.output, JSON.stringify(results, null, 2));
          spinner.succeed(`📄 Raw data saved to ${options.output}`);
        } else {
          spinner.succeed('✅ Analysis complete');
        }
      }

      // CI threshold check
      if (results.overall < options.threshold) {
        console.log(chalk.yellow(`\n⚠️  Overall score ${results.overall} below threshold ${options.threshold}`));
        process.exit(1);
      }

    } catch (error) {
      spinner.fail(`Analysis failed: ${error.message}`);
      if (options.verbose) {
        console.error(error.stack);
      }
      process.exit(1);
    }
  });

program
  .command('report')
  .description('Generate report from analysis results')
  .argument('<results-file>', 'JSON file from previous analysis')
  .option('-f, --format <type>', 'Report format: text, summary, detailed', 'summary')
  .action(async (resultsFile, options) => {
    try {
      if (!fs.existsSync(resultsFile)) {
        console.error(chalk.red(`Results file not found: ${resultsFile}`));
        process.exit(1);
      }

      const results = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
      const reporter = new ReportGenerator();
      const report = reporter.generate(results, options.format);
      
      console.log(report);
    } catch (error) {
      console.error(chalk.red(`Failed to generate report: ${error.message}`));
      process.exit(1);
    }
  });

program
  .command('verify')
  .description('Quick verification for showcase/community use')
  .argument('<project-path>', 'Path to OpenClaw project')
  .action(async (projectPath) => {
    const spinner = ora('🔍 Quick verification...').start();
    
    try {
      const analyzer = new ClawGuardAnalyzer({ projectPath: path.resolve(projectPath) });
      const results = await analyzer.quickVerify();
      
      const status = results.overall >= 80 ? '✅ VERIFIED' : 
                    results.overall >= 60 ? '⚠️  CAUTION' : 
                    '❌ NEEDS WORK';
      
      spinner.succeed(`${status} - Score: ${results.overall}/100`);
      
      console.log(chalk.cyan('\n🎯 Quick Summary:'));
      console.log(`   Transparency: ${results.scores.transparency}/100`);
      console.log(`   Completeness: ${results.scores.completeness}/100`);
      console.log(`   Clarity: ${results.scores.clarity}/100`);
      console.log(`   Consistency: ${results.scores.consistency}/100`);
      
    } catch (error) {
      spinner.fail(`Verification failed: ${error.message}`);
      process.exit(1);
    }
  });

program
  .command('init')
  .description('Initialize ClawGuard analysis template for a project')
  .argument('<project-path>', 'Path to OpenClaw project')
  .action(async (projectPath) => {
    const configPath = path.join(projectPath, '.clawguard.yml');
    
    if (fs.existsSync(configPath)) {
      console.log(chalk.yellow('ClawGuard config already exists'));
      return;
    }

    const defaultConfig = `# ClawGuard Analysis Configuration
analysis:
  intent_sources:
    - "SOUL.md"
    - "README.md"
    - "IDENTITY.md"
    - "docs/*.md"
  
  implementation_sources:
    - "*.js"
    - "*.py" 
    - "skills/**/*"
    - "src/**/*"
  
  ignore_patterns:
    - "node_modules/**"
    - ".git/**"
    - "*.log"

scoring:
  weights:
    transparency: 0.3
    completeness: 0.3
    clarity: 0.2
    consistency: 0.2
  
  thresholds:
    excellent: 90
    good: 75
    acceptable: 60
    needs_work: 0

reporting:
  include_recommendations: true
  include_examples: true
  format: "summary"
`;

    fs.writeFileSync(configPath, defaultConfig);
    console.log(chalk.green(`✅ Created .clawguard.yml in ${projectPath}`));
    console.log(chalk.cyan('Edit the config file to customize analysis for your project.'));
  });

// Handle unknown commands
program.on('command:*', () => {
  console.error(chalk.red(`Invalid command: ${program.args.join(' ')}`));
  console.log('See --help for available commands');
  process.exit(1);
});

if (process.argv.length <= 2) {
  program.help();
}

program.parse();