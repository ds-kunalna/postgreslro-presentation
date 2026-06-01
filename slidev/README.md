# Postgres LRO Presentation

This presentation about the Postgres LRO (Long Running Operations) Framework is built with [Slidev](https://sli.dev/), a web-based presentation maker for developers.

## Prerequisites

Before running this presentation, ensure you have the following installed:

- **Node.js** >= 20.12.0 (recommended >= 20.19.0)
  - Verify your installation: `node --version`
  - Download from <https://nodejs.org/> if needed
- **npm** (comes with Node.js) or **yarn**/**pnpm**

## Installation

1. Navigate to the slidev directory:

   ```bash
   cd slidev
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

This will install the required packages:

- `@slidev/cli` - Slidev command-line interface and dev server
- `@slidev/theme-default` - Default presentation theme
- `vue` - Vue.js framework for component rendering

## Running the Presentation

### Using Make Commands (Recommended)

Start the development server:

```bash
make start
```

This starts the server in the background at <http://localhost:3030>

Stop the server:
```bash
make stop
```

Check server status:
```bash
make status
```

Export to PDF:
```bash
make export
```

## Development Features

When running the development server, you'll have access to:

- **Live reload** - Changes to slides appear instantly
- **Presenter mode** - View speaker notes and upcoming slides
- **Slide overview** - Press `o` to see all slides at once
- **Server address** - <http://localhost:3030> (default)

## Troubleshooting

**View server logs:**
```bash
tail -f .slidev.log
```

**Clean up build artifacts and logs:**
```bash
make clean
```
