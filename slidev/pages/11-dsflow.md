---
layout: center
class: section-divider
---

# 11. DSFlow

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

## Write Config

<<< @/snippets/dsflow-config.yaml yaml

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

## DEMO

### Live DSFlow Walkthrough

---

## Learn More

### 📚 Repository

**<https://bitbucket.dentsplysirona.com/projects/POC/repos/ml-service-enablement-poc/browse/dscore-dsflow>**

<div class="mt-8 p-4 bg-yellow-50 border-l-4 border-yellow-500">

⚠️ **Note:** DSFlow is currently in **alpha**. Interfaces and generated output may change. Recommended for new services, consult team before migrating existing services.

</div>
