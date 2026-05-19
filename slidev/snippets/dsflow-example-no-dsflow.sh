# Write dsflow.yaml (10 minutes)
vim dsflow.yaml

# Generate everything (30 seconds)
dsflow bootstrap --lro \
  --config dsflow.yaml \
  --output ./cbct-service

dsflow bootstrap --worker \
  --config dsflow.yaml \
  --output ./cbct-service

# Review and customize (30-60 minutes)
# Deploy (5 minutes)
make build && kubectl apply -k k8s/overlays/dev
