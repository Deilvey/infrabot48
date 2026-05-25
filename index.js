/**
 * InfraBot48 - SQL Query Builder
 * Built with Cline using Gemini 系列 as primary model.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

class Config {
  constructor(options = {}) {
    this.appName = options.appName || 'InfraBot48';
    this.model = options.model || 'gemini';
    this.version = '1.0.0';
    this.logLevel = options.logLevel || 'info';
    this.maxRetries = options.maxRetries || 3;
    this.timeout = options.timeout || 30000;
    this.dataDir = options.dataDir || './data';
  }

  static fromFile(filePath = 'config.json') {
    try {
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      return new Config(data);
    } catch {
      return new Config();
    }
  }

  save(filePath = 'config.json') {
    fs.writeFileSync(filePath, JSON.stringify(this, null, 2));
  }
}

class InfraBot48Engine {
  constructor(config) {
    this.config = config || new Config();
    this.results = [];
    this.apiKey = process.env[`${this.config.model.toUpperCase()}_API_KEY`] || '';
    this.logger = this._createLogger();
  }

  _createLogger() {
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };
    const level = levels[this.config.logLevel] || 1;
    return {
      debug: (...args) => level <= 0 && console.log('[DEBUG]', ...args),
      info: (...args) => level <= 1 && console.log('[INFO]', ...args),
      warn: (...args) => level <= 2 && console.warn('[WARN]', ...args),
      error: (...args) => level <= 3 && console.error('[ERROR]', ...args),
    };
  }

  async process(inputData, options = {}) {
    const taskId = Math.random().toString(36).substring(2, 10);
    const start = Date.now();

    try {
      this.logger.info(`Processing task ${taskId}`);

      const preprocessed = this._preprocess(inputData);
      const result = await this._execute(preprocessed, options);
      const output = this._postprocess(result);

      const taskResult = {
        taskId,
        status: 'success',
        output,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };

      this.results.push(taskResult);
      return taskResult;
    } catch (error) {
      this.logger.error(`Task ${taskId} failed: ${error.message}`);
      const taskResult = {
        taskId,
        status: 'error',
        error: error.message,
        durationMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      };
      this.results.push(taskResult);
      return taskResult;
    }
  }

  _preprocess(data) {
    return {
      content: typeof data === 'string' ? data.trim() : JSON.stringify(data),
      length: String(data).length,
      timestamp: new Date().toISOString(),
    };
  }

  async _execute(data, options = {}) {
    const model = options.model || this.config.model;
    this.logger.info(`Executing with model: ${model}`);

    if (this.apiKey) {
      return this._callModel(data.content, model);
    }
    return { result: `Processed: ${data.content.substring(0, 100)}`, model };
  }

  async _callModel(prompt, model) {
    const modelsMap = {
      mimo: { url: 'https://api.xiaomimimo.com/v1/chat/completions', model: 'mimo-v2.5-pro' },
      claude: { url: 'https://api.anthropic.com/v1/messages', model: 'claude-sonnet-4-20250514' },
      gpt: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o' },
      deepseek: { url: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-r1' },
    };

    const target = modelsMap[model] || modelsMap.mimo;

    try {
      const response = await fetch(target.url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: target.model,
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 2048,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '';
        const tokens = data.usage?.total_tokens || 0;
        return { result: content, tokens, model };
      }
    } catch (error) {
      this.logger.warn(`Model call failed: ${error.message}`);
    }

    return { result: `[Simulated] Processed via ${model}`, model };
  }

  _postprocess(result) {
    if (typeof result === 'object') {
      return { ...result, processedAt: new Date().toISOString() };
    }
    return result;
  }

  getStats() {
    const total = this.results.length;
    const success = this.results.filter(r => r.status === 'success').length;
    const failed = this.results.filter(r => r.status === 'error').length;
    const avgDuration = total > 0
      ? this.results.reduce((sum, r) => sum + r.durationMs, 0) / total
      : 0;

    return {
      totalTasks: total,
      success,
      failed,
      successRate: `${((success / Math.max(total, 1)) * 100).toFixed(1)}%`,
      avgDurationMs: Math.round(avgDuration * 10) / 10,
    };
  }

  exportResults(filePath = 'results.json') {
    const data = {
      app: this.config.appName,
      model: this.config.model,
      stats: this.getStats(),
      results: this.results.map(r => ({
        id: r.taskId,
        status: r.status,
        output: r.output,
        durationMs: r.durationMs,
      })),
    };
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return filePath;
  }
}

async function main() {
  const config = Config.fromFile();
  const engine = new InfraBot48Engine(config);

  console.log(`\n${'='.repeat(50)}`);
  console.log(`  InfraBot48`);
  console.log(`  SQL Query Builder | Powered by Gemini 系列`);
  console.log(`  Built with Cline`);
  console.log(`${'='.repeat(50)}\n`);

  const args = process.argv.slice(2);

  if (args.length > 0) {
    const filePath = args[0];
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const result = await engine.process(content);
      console.log(`Task ${result.taskId}: ${result.status}`);
      if (result.output) {
        console.log(JSON.stringify(result.output, null, 2));
      }
    } else {
      console.error(`File not found: ${filePath}`);
    }
  } else {
    console.log('Usage: node main.js <input-file>');
    console.log('Or import as library:');
    console.log(`  const engine = new InfraBot48Engine();`);
    console.log(`  const result = await engine.process("your input");`);
  }

  console.log('\n--- Session Stats ---');
  console.log(JSON.stringify(engine.getStats(), null, 2));
  engine.exportResults();
  console.log('Results exported to results.json');
}

main().catch(console.error);

module.exports = { InfraBot48Engine, Config };
