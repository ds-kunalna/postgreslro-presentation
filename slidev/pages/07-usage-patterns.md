---
layout: center
class: section-divider
---

# 7. Usage Patterns

### How to Build with Postgres LRO

---

## Service Implementation: Setup

```go
func main() {
    // 1. Create handler with validation
    handler := lro.SetupHandler(
        "tooth-recognition-lro",
        validateRequest,
        unmarshalResult,
    )

    // 2. Register gRPC & start
    lro.StartLROService(registerGrpcServer, handler)
}
```

---

## Service: Compute Request Handler

```go
type customHandler struct {
    handler *lro.Handler
}

func (h *customHandler) RecognizeTeeth(
    ctx context.Context,
    req *toothrecognition.RecognizeTeethRequest,
) (*longrunningpb.Operation, error) {
    // Convert to Any proto
    anyReq, _ := anypb.New(req)

    // Call LRO with version options
    return h.handler.Compute(ctx, anyReq, &lro.ComputeOptions{
        VersionSelection: &lro.VersionSelection{
            Strategy: lro.AT_LEAST,
            Version: "2.0.0", // Require v2+ (new model)
        },
        CacheKey: hashScanID(req.ScanId), // Deduplication
    })
}
```

---

## Worker Implementation

```go
func main() {
    taskConfig := worker.ProcessWorkItemTaskConfig{
        Name: "tooth-recognition-task",

        Run: func(ctx context.Context, item *lro.ClaimWorkItemResult) (*anypb.Any, error) {
            // 1. Unmarshal input
            request := &toothrecognition.RecognizeTeethRequest{}
            item.InputData.UnmarshalTo(request)

            // 2. Run AI computation (minutes to hours)
            result, err := runModel(ctx, request.ScanId)
            if err != nil {
                return nil, fmt.Errorf("inference failed: %w", err)
            }

            // 3. Return result
            return anypb.New(&toothrecognition.Response{
                Teeth: result.Teeth,
                Confidence: result.Confidence,
            })
        },

        GetProductVersion: func(ctx context.Context) (string, error) {
            return os.Getenv("WORKER_VERSION"), nil // e.g., "2.1.5"
        },
    }

    worker.Run(ctx, "lro-service:8080", "worker-pod-abc", taskConfig,
        worker.WithMaxConcurrency(4),
        worker.WithClaimDuration(120*time.Second),
        worker.WithClaimRenewal(60*time.Second),
    )
}
```
