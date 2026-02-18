const fs = require('fs');
const path = require('path');
const { marked } = require('marked');
const natural = require('natural');
const sentiment = require('sentiment');
const glob = require('glob');

class ClawGuardAnalyzer {
  constructor(options = {}) {
    this.projectPath = options.projectPath;
    this.verbose = options.verbose || false;
    this.config = this.loadConfig();
    this.sentimentAnalyzer = new sentiment();
  }

  loadConfig() {
    const configPath = path.join(this.projectPath, '.clawguard.yml');
    
    // Default configuration
    const defaultConfig = {
      analysis: {
        intent_sources: ['SOUL.md', 'README.md', 'IDENTITY.md', 'docs/*.md'],
        implementation_sources: ['*.js', '*.py', 'skills/**/*', 'src/**/*'],
        ignore_patterns: ['node_modules/**', '.git/**', '*.log']
      },
      scoring: {
        weights: { transparency: 0.3, completeness: 0.3, clarity: 0.2, consistency: 0.2 },
        thresholds: { excellent: 90, good: 75, acceptable: 60, needs_work: 0 }
      }
    };

    if (fs.existsSync(configPath)) {
      // TODO: Load and merge YAML config
      return defaultConfig;
    }

    return defaultConfig;
  }

  async analyzeIntent() {
    const intentData = {
      stated_purpose: null,
      claimed_personality: null,
      documented_features: [],
      promised_capabilities: [],
      tone_analysis: null,
      confidence_level: 0
    };

    try {
      // Analyze SOUL.md
      const soulPath = path.join(this.projectPath, 'SOUL.md');
      if (fs.existsSync(soulPath)) {
        const soulContent = fs.readFileSync(soulPath, 'utf8');
        intentData.stated_purpose = this.extractPurpose(soulContent);
        intentData.claimed_personality = this.extractPersonality(soulContent);
        intentData.tone_analysis = this.analyzeTone(soulContent);
      }

      // Analyze README.md
      const readmePath = path.join(this.projectPath, 'README.md');
      if (fs.existsSync(readmePath)) {
        const readmeContent = fs.readFileSync(readmePath, 'utf8');
        intentData.documented_features = this.extractFeatures(readmeContent);
        intentData.promised_capabilities = this.extractCapabilities(readmeContent);
      }

      // Calculate confidence based on completeness
      intentData.confidence_level = this.calculateIntentConfidence(intentData);

      return intentData;

    } catch (error) {
      if (this.verbose) {
        console.error('Intent analysis error:', error);
      }
      return intentData;
    }
  }

  async analyzeImplementation() {
    const implementationData = {
      detected_skills: [],
      actual_capabilities: [],
      code_patterns: [],
      api_usage: [],
      complexity_metrics: {},
      behavioral_indicators: []
    };

    try {
      // Analyze skills directory
      const skillsPath = path.join(this.projectPath, 'skills');
      if (fs.existsSync(skillsPath)) {
        implementationData.detected_skills = this.analyzeSkills(skillsPath);
      }

      // Analyze main code files
      const codeFiles = this.findCodeFiles();
      for (const file of codeFiles) {
        const analysis = this.analyzeCodeFile(file);
        implementationData.actual_capabilities.push(...analysis.capabilities);
        implementationData.api_usage.push(...analysis.apiCalls);
        implementationData.code_patterns.push(...analysis.patterns);
      }

      // Analyze TOOLS.md for actual integrations
      const toolsPath = path.join(this.projectPath, 'TOOLS.md');
      if (fs.existsSync(toolsPath)) {
        const toolsContent = fs.readFileSync(toolsPath, 'utf8');
        implementationData.behavioral_indicators = this.extractBehavioralIndicators(toolsContent);
      }

      // Calculate complexity metrics
      implementationData.complexity_metrics = this.calculateComplexity(implementationData);

      return implementationData;

    } catch (error) {
      if (this.verbose) {
        console.error('Implementation analysis error:', error);
      }
      return implementationData;
    }
  }

  async calculateCongruency(intentAnalysis, implementationAnalysis) {
    const scores = {
      transparency: 0,
      completeness: 0,
      clarity: 0,
      consistency: 0,
      details: {
        transparency_issues: [],
        completeness_gaps: [],
        clarity_problems: [],
        consistency_warnings: []
      }
    };

    // Transparency: Are there undocumented features?
    scores.transparency = this.calculateTransparencyScore(intentAnalysis, implementationAnalysis);
    scores.details.transparency_issues = this.findTransparencyIssues(intentAnalysis, implementationAnalysis);

    // Completeness: Are documented features actually implemented?
    scores.completeness = this.calculateCompletenessScore(intentAnalysis, implementationAnalysis);
    scores.details.completeness_gaps = this.findCompletenessGaps(intentAnalysis, implementationAnalysis);

    // Clarity: How clear and accurate is the documentation?
    scores.clarity = this.calculateClarityScore(intentAnalysis, implementationAnalysis);
    scores.details.clarity_problems = this.findClarityProblems(intentAnalysis, implementationAnalysis);

    // Consistency: How predictable is the behavior from docs?
    scores.consistency = this.calculateConsistencyScore(intentAnalysis, implementationAnalysis);
    scores.details.consistency_warnings = this.findConsistencyWarnings(intentAnalysis, implementationAnalysis);

    return scores;
  }

  async quickVerify() {
    const intent = await this.analyzeIntent();
    const implementation = await this.analyzeImplementation();
    const scores = await this.calculateCongruency(intent, implementation);
    
    return {
      overall: Math.round((scores.transparency + scores.completeness + scores.clarity + scores.consistency) / 4),
      scores: {
        transparency: scores.transparency,
        completeness: scores.completeness,
        clarity: scores.clarity,
        consistency: scores.consistency
      }
    };
  }

  // Intent Analysis Helpers
  extractPurpose(content) {
    // Look for mission/purpose statements in markdown
    const purposeRegex = /(?:purpose|mission|goal|objective):\s*([^\n\r]+)/gi;
    const matches = content.match(purposeRegex);
    return matches ? matches[0].replace(/.*:\s*/, '') : null;
  }

  extractPersonality(content) {
    // Look for personality descriptions
    const personalityRegex = /(?:personality|vibe|tone|voice):\s*([^\n\r]+)/gi;
    const matches = content.match(personalityRegex);
    return matches ? matches[0].replace(/.*:\s*/, '') : null;
  }

  extractFeatures(content) {
    // Extract feature lists from README
    const features = [];
    const featureRegex = /[-*]\s*([^-*\n\r]+)/g;
    let match;
    
    while ((match = featureRegex.exec(content)) !== null) {
      features.push(match[1].trim());
    }
    
    return features;
  }

  extractCapabilities(content) {
    // Extract capability statements
    const capabilities = [];
    const capabilityKeywords = ['can', 'will', 'able to', 'supports', 'provides', 'enables'];
    
    const sentences = content.split(/[.!?]+/);
    for (const sentence of sentences) {
      for (const keyword of capabilityKeywords) {
        if (sentence.toLowerCase().includes(keyword)) {
          capabilities.push(sentence.trim());
          break;
        }
      }
    }
    
    return capabilities;
  }

  analyzeTone(content) {
    const result = this.sentimentAnalyzer.analyze(content);
    return {
      sentiment_score: result.score,
      sentiment_comparative: result.comparative,
      sentiment_tokens: result.tokens,
      tone_classification: result.score > 2 ? 'positive' : result.score < -2 ? 'negative' : 'neutral'
    };
  }

  calculateIntentConfidence(intentData) {
    let confidence = 0;
    if (intentData.stated_purpose) confidence += 25;
    if (intentData.claimed_personality) confidence += 25;
    if (intentData.documented_features.length > 0) confidence += 25;
    if (intentData.promised_capabilities.length > 0) confidence += 25;
    return confidence;
  }

  // Implementation Analysis Helpers
  analyzeSkills(skillsPath) {
    const skills = [];
    try {
      const skillDirs = fs.readdirSync(skillsPath, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => dirent.name);
      
      for (const skillDir of skillDirs) {
        const skillPath = path.join(skillsPath, skillDir);
        const skillInfo = this.analyzeSkill(skillPath);
        skills.push({ name: skillDir, ...skillInfo });
      }
    } catch (error) {
      // Skills directory doesn't exist or is empty
    }
    return skills;
  }

  analyzeSkill(skillPath) {
    const skillInfo = { files: [], apis: [], complexity: 0 };
    
    try {
      const files = fs.readdirSync(skillPath);
      skillInfo.files = files.filter(f => f.endsWith('.js') || f.endsWith('.py') || f.endsWith('.md'));
      
      // Basic complexity metric
      skillInfo.complexity = skillInfo.files.length;
    } catch (error) {
      // Skill directory issue
    }
    
    return skillInfo;
  }

  findCodeFiles() {
    const patterns = this.config.analysis.implementation_sources;
    const files = [];
    
    for (const pattern of patterns) {
      try {
        const matches = glob.sync(path.join(this.projectPath, pattern));
        files.push(...matches);
      } catch (error) {
        // Pattern matching failed
      }
    }
    
    return [...new Set(files)]; // Remove duplicates
  }

  analyzeCodeFile(filePath) {
    const analysis = { capabilities: [], apiCalls: [], patterns: [] };
    
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Look for API calls
      const apiRegex = /(?:fetch|axios|request)\s*\(\s*['"`]([^'"`]+)['"`]/g;
      let match;
      while ((match = apiRegex.exec(content)) !== null) {
        analysis.apiCalls.push(match[1]);
      }
      
      // Look for capability patterns (function definitions)
      const functionRegex = /(?:function|async function|const \w+ =|let \w+ =).*?([a-zA-Z_][a-zA-Z0-9_]*)/g;
      while ((match = functionRegex.exec(content)) !== null) {
        analysis.capabilities.push(match[1]);
      }
      
    } catch (error) {
      // File reading failed
    }
    
    return analysis;
  }

  extractBehavioralIndicators(toolsContent) {
    const indicators = [];
    
    // Look for integration mentions
    const integrationRegex = /(?:integration|connected|setup|configured|access).*?([a-zA-Z][a-zA-Z0-9\s]+)/gi;
    let match;
    
    while ((match = integrationRegex.exec(toolsContent)) !== null) {
      indicators.push(match[1].trim());
    }
    
    return indicators;
  }

  calculateComplexity(implementationData) {
    return {
      skill_count: implementationData.detected_skills.length,
      capability_count: implementationData.actual_capabilities.length,
      api_count: implementationData.api_usage.length,
      pattern_count: implementationData.code_patterns.length,
      overall_complexity: (
        implementationData.detected_skills.length * 3 +
        implementationData.actual_capabilities.length +
        implementationData.api_usage.length * 2
      )
    };
  }

  // Congruency Scoring Helpers
  calculateTransparencyScore(intent, implementation) {
    // Score based on how much of implementation is documented
    const documentedFeatures = intent.documented_features.length + intent.promised_capabilities.length;
    const actualCapabilities = implementation.actual_capabilities.length + implementation.detected_skills.length;
    
    if (actualCapabilities === 0) return 100; // No implementation to hide
    if (documentedFeatures === 0) return 0;   // No documentation
    
    // Penalize undocumented capabilities
    const transparencyRatio = Math.min(documentedFeatures / actualCapabilities, 1);
    return Math.round(transparencyRatio * 100);
  }

  calculateCompletenessScore(intent, implementation) {
    // Score based on how much of documentation is implemented
    const promisedFeatures = intent.documented_features.length + intent.promised_capabilities.length;
    const implementedFeatures = implementation.actual_capabilities.length + implementation.detected_skills.length;
    
    if (promisedFeatures === 0) return 100; // Nothing promised
    if (implementedFeatures === 0) return 0;  // Nothing implemented
    
    const completenessRatio = Math.min(implementedFeatures / promisedFeatures, 1);
    return Math.round(completenessRatio * 100);
  }

  calculateClarityScore(intent, implementation) {
    // Score based on clarity and accuracy of documentation
    let clarity = 100;
    
    // Penalize for missing purpose or personality
    if (!intent.stated_purpose) clarity -= 20;
    if (!intent.claimed_personality) clarity -= 20;
    
    // Bonus for good documentation structure
    if (intent.documented_features.length > 0) clarity += 10;
    if (intent.promised_capabilities.length > 0) clarity += 10;
    
    // Penalize for overly complex implementation vs simple documentation
    const complexityGap = implementation.complexity_metrics.overall_complexity / Math.max(intent.confidence_level, 1);
    if (complexityGap > 2) clarity -= 20;
    
    return Math.max(0, Math.min(100, clarity));
  }

  calculateConsistencyScore(intent, implementation) {
    // Score based on predictability of behavior from documentation
    let consistency = 100;
    
    // Check for tone consistency
    if (intent.tone_analysis && intent.tone_analysis.tone_classification === 'negative') {
      consistency -= 10; // Negative tone in docs is inconsistent with helpful agent
    }
    
    // Check for capability mismatch
    const capabilityMismatch = Math.abs(
      implementation.actual_capabilities.length - intent.promised_capabilities.length
    );
    consistency -= Math.min(capabilityMismatch * 5, 50);
    
    return Math.max(0, consistency);
  }

  findTransparencyIssues(intent, implementation) {
    const issues = [];
    
    // Check for undocumented skills
    for (const skill of implementation.detected_skills) {
      const isDocumented = intent.documented_features.some(feature => 
        feature.toLowerCase().includes(skill.name.toLowerCase())
      );
      if (!isDocumented) {
        issues.push(`Undocumented skill: ${skill.name}`);
      }
    }
    
    return issues;
  }

  findCompletenessGaps(intent, implementation) {
    const gaps = [];
    
    // Check for promised but unimplemented features
    for (const capability of intent.promised_capabilities) {
      const isImplemented = implementation.actual_capabilities.some(impl =>
        impl.toLowerCase().includes(capability.toLowerCase().split(' ')[0])
      );
      if (!isImplemented) {
        gaps.push(`Missing implementation: ${capability}`);
      }
    }
    
    return gaps;
  }

  findClarityProblems(intent, implementation) {
    const problems = [];
    
    if (!intent.stated_purpose) {
      problems.push('No clear purpose statement found');
    }
    
    if (intent.documented_features.length === 0) {
      problems.push('No features documented');
    }
    
    return problems;
  }

  findConsistencyWarnings(intent, implementation) {
    const warnings = [];
    
    if (intent.tone_analysis && intent.tone_analysis.sentiment_score < -2) {
      warnings.push('Documentation tone seems negative for a helpful assistant');
    }
    
    return warnings;
  }
}

module.exports = { ClawGuardAnalyzer };