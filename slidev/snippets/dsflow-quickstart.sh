# 1. Create config
cp dsflow.yaml.example my-service.yaml
vim my-service.yaml

# 2. Bootstrap service
./run-with-local-plugins.sh dsflow bootstrap \
  --lro \
  --config my-service.yaml \
  --output ./my-service

# 3. Customize and deploy
cd my-service
make build
kubectl apply -k k8s/overlays/dev
