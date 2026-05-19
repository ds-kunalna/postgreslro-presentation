# Bootstrap LRO service
dsflow bootstrap --lro \
  --config dsflow.yaml \
  --output ./generated

# Bootstrap Worker service
dsflow bootstrap --worker \
  --config dsflow.yaml \
  --output ./generated

# Optional: AI-assisted code generation
dsflow ai-generate --lro \
  --config dsflow.yaml
