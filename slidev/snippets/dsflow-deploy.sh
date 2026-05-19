# Build and push containers
make build
make push

# Deploy to dev environment
kubectl apply -k infrastructure/kubernetes/overlays/dev

# Provision infrastructure
cd infrastructure/terraform
terraform apply

# Run smoke tests
make test-smoke
