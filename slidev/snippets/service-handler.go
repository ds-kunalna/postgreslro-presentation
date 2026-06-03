type customHandler struct {
	handler *lro.Handler
}

func (h *customHandler) RecognizeTeeth(
	ctx context.Context,
	req *toothrecognition.RecognizeTeethRequest,
) (*longrunningpb.Operation, error) {
	// Convert to Any proto
	anyReq, err := anypb.New(req)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "cannot marshal request: %v", err)
	}

	// Configure LRO options
	options := lro.ComputeOptions{
		Metadata: req.GetComputeMetadata(), // Required: contains account_id
		CacheKey: computeCacheKey(req.GetCbctId()),
	}

	return h.handler.Compute(ctx, anyReq, options)
}
