.PHONY: start stop dev build export clean status help

PID_FILE := .slidev.pid

help:
	@echo "Available commands:"
	@echo "  make start   - Start the Slidev dev server in the background"
	@echo "  make stop    - Stop the Slidev dev server"
	@echo "  make dev     - Start the Slidev dev server (alias for start)"
	@echo "  make status  - Check if the server is running"
	@echo "  make build   - Build the presentation for production"
	@echo "  make export  - Export the presentation to PDF"
	@echo "  make clean   - Clean up PID file and build artifacts"

start:
	@if [ -f $(PID_FILE) ]; then \
		if ps -p $$(cat $(PID_FILE)) > /dev/null 2>&1; then \
			echo "Server is already running (PID: $$(cat $(PID_FILE)))"; \
			exit 1; \
		else \
			rm -f $(PID_FILE); \
		fi \
	fi
	@echo "Starting Slidev dev server..."
	@npm run dev > .slidev.log 2>&1 & echo $$! > $(PID_FILE)
	@echo "Server started (PID: $$(cat $(PID_FILE)))"
	@echo "Logs: tail -f .slidev.log"

stop:
	@if [ ! -f $(PID_FILE) ]; then \
		echo "No PID file found. Server may not be running."; \
		exit 1; \
	fi
	@PID=$$(cat $(PID_FILE)); \
	if ps -p $$PID > /dev/null 2>&1; then \
		echo "Stopping server (PID: $$PID)..."; \
		kill $$PID; \
		rm -f $(PID_FILE); \
		echo "Server stopped."; \
	else \
		echo "Server is not running (stale PID file)."; \
		rm -f $(PID_FILE); \
	fi

status:
	@if [ -f $(PID_FILE) ]; then \
		PID=$$(cat $(PID_FILE)); \
		if ps -p $$PID > /dev/null 2>&1; then \
			echo "Server is running (PID: $$PID)"; \
		else \
			echo "Server is not running (stale PID file)"; \
		fi \
	else \
		echo "Server is not running"; \
	fi

dev: start

build:
	npm run build

export:
	npm run export

clean:
	rm -f $(PID_FILE) .slidev.log
	rm -rf dist
