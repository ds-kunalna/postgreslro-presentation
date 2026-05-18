---
layout: center
class: section-divider
---

# 9. DSFlow

### From Zero to Production in Minutes

---

## DSFlow: Service Scaffolding Tool

<div class="grid grid-cols-2 gap-8 mt-6">

<div>

### What It Is

- CLI plugin for DSCore
- Bootstraps postgres-lro services from templates
- Single YAML config → complete service
- Optional AI-assisted code generation
- **Status:** Alpha (actively developed)

</div>

<div>

### Why It Matters

- ⚡️ **Speed:** Minutes vs. days to bootstrap
- ✅ **Consistency:** Same patterns across all teams
- 📦 **Completeness:** Code + infrastructure + tests
- 🔧 **Customizable:** Generated code is yours to edit

</div>

</div>

---

## The 3-Step Workflow

### Step 1: Write Config

```yaml
infrastructure:
  regions: [d2, s2, r1, r2]
  team: mle
  group: dia

lro_config:
  service_name: cbct-anatomy-segmentation-computation
  enable_persistence_mode: true
  enable_request_caching: true
  whitelist_services: [dicom-service, blob-storage]

worker_config:
  service_name: cbct-anatomy-segmentation-worker
  compute_containers:
    - docker_image: "artifactory.../my-model:v1.2.3"
      min_memory: "4Gi"
      max_memory: "16Gi"
      need_gpu: true
```

---

## The 3-Step Workflow

### Step 2: Generate

```bash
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
```

<div v-click>

📦 **Result:** 21 files generated

</div>

---

## The 3-Step Workflow

### Step 3: Deploy

```bash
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
```

---

## What Gets Generated

<div class="grid grid-cols-2 gap-8">

<div>

### Service Code

- 📄 `proto/api.proto` - gRPC API definition
- 📄 `proto/internal.proto` - Internal API definition
- 📄 `proto/buf.gen.yaml` - Protobuf codegen
- 📄 `service/main.go` - Service entry point
- 📄 `service/handler.go` - Request handling, caching, validation
- 📄 `api.go` - Client API functions
- 📄 `testsuite/api_test.go` - Smoketests
- 📄 `testsuite/utils_test.go` - Test utilities
- 📄 `Dockerfile` - Container build file
- 📄 `README.md` - Service documentation

</div>

<div>

### Infrastructure

- 📁 `k8s/base-overlay/`
  - 📄 `deployment.yaml`
  - 📄 `config-map.yaml`
- 📁 `k8s/overlays/` - Per-region configs
  - 📁 `d2/deployment.yaml`
  - 📁 `s2/deployment.yaml`
  - 📁 `r1/deployment.yaml`
  - 📁 `r2/deployment.yaml`
- 📄 `Buildfile.yaml` - Cloud build config
- 📄 `Makefile` - Build targets
- 📄 `catalog-info.yaml` - Backstage metadata
- 📄 `terraform/service-name.tf` - GCP resources

</div>

</div>

---

## Real Example: CBCT Anatomy Segmentation

### 📋 Challenge

- GPU-intensive computation (4-16 GB memory)
- Multi-region deployment (d2, s2, r1, r2)
- Integration with blob storage + DICOM service
- Request caching for expensive operations
- Need production-ready service quickly

---

## Real Example: CBCT Anatomy Segmentation

<div class="grid grid-cols-2 gap-8">

<div>

### ❌ Without DSFlow

- 2-3 days: Copy templates from existing service
- 4-6 hours: Update all configs, package names
- 2-3 hours: Fix copy-paste errors
- 2-4 hours: Write Kubernetes manifests
- 2-3 hours: Set up Terraform
- 1-2 hours: Write integration tests

**⏱ Total: 2-3 days**

</div>

<div>

### ✅ With DSFlow

```bash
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
```

**⏱ Total: ~2 hours**

</div>

</div>

---

## Real Example: CBCT Anatomy Segmentation

### 📊 Results

<div class="grid grid-cols-4 gap-6 mt-8">

<div class="text-center">
  <div class="text-5xl font-bold text-blue-600">15x</div>
  <div class="text-gray-600 mt-2">Faster Setup</div>
</div>

<div class="text-center">
  <div class="text-5xl font-bold text-blue-600">4</div>
  <div class="text-gray-600 mt-2">Regions Deployed</div>
</div>

<div class="text-center">
  <div class="text-5xl font-bold text-blue-600">Zero</div>
  <div class="text-gray-600 mt-2">Config Errors</div>
</div>

<div class="text-center">
  <div class="text-5xl font-bold text-blue-600">100%</div>
  <div class="text-gray-600 mt-2">Test Coverage</div>
</div>

</div>

---

## Getting Started with DSFlow

<div class="grid grid-cols-2 gap-8">

<div>

### Installation

```bash
# Clone the repository
git clone [dsflow-repo-url]
cd dscore-dsflow

# Build the plugin
make build

# Verify installation
./run-with-local-plugins.sh dsflow --help
```

</div>

<div>

### Quick Start

```bash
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
```

</div>

</div>

---

## Getting Started with DSFlow

### 📚 Resources

- 📖 **DSFlow README:** Full config reference and examples
- 🎯 **postgres-lro Docs:** Framework features and patterns
- 💬 **MLE Team:** Support and questions

<div class="mt-8 p-4 bg-yellow-50 border-l-4 border-yellow-500">

⚠️ **Note:** DSFlow is currently in **alpha**. Interfaces and generated output may change. Recommended for new services, consult team before migrating existing services.

</div>
