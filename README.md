# InfraBot48

> SQL Query Builder powered by Gemini 系列, built with Cline

## Overview

InfraBot48 is an AI-driven sql query builder leveraging Gemini 系列 for intelligent processing. Built using Cline, it provides a robust, production-ready implementation with comprehensive error handling and metrics.

## Features

- Multi-model support with automatic fallback
- Built-in retry logic and error handling
- Task tracking and statistics
- Export results to JSON
- Interactive and file-based processing modes
- Configurable pipeline architecture

## Quick Start

```bash
npm install
node index.js
```

## Configuration

Set API keys as environment variables:
```bash
export GEMINI_API_KEY=your_key_here
```

## Architecture

1. **Input Layer** — Validates and preprocesses input
2. **Processing Engine** — Core logic with Gemini 系列 integration
3. **Output Layer** — Formatted results with metadata and metrics

## Tech Stack

- Language: Javascript
- AI Model: Gemini 系列
- Dev Tool: Cline

## License

MIT
