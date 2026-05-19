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
