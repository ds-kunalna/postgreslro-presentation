func main() {
	worker := newWorker()
	taskConfig := worker.ProcessWorkItemTaskConfig{
		Name: "tooth-recognition-worker",

		Run: func(ctx context.Context, claimResult *lro.ClaimWorkItemResult) (*anypb.Any, error) {
			// 1. Unmarshal input
			request := &toothrecognition.RecognizeTeethRequest{}
			claimResult.InputData.UnmarshalTo(request)

			// 2. Run AI computation
			result, err := runModel(ctx, request.ScanId)
			if err != nil {
				return nil, fmt.Errorf("inference failed: %w", err)
			}

			// 3. Return result
			return anypb.New(&toothrecognition.Response{
				Teeth:    result.Teeth,
				ResultID: result.ResultID,
			})
		},

		GetProductVersion: func(ctx context.Context) (*versioning.SemanticVersion, error) {
			productVersion, err := worker.computeClient.GetProductVersion(ctx)
			if err != nil {
				return nil, fmt.Errorf("failed to get product version: %w", err)
			}
			return &versioning.SemanticVersion{
				Major: productVersion.GetProductVersion().GetMajor(),
				Minor: productVersion.GetProductVersion().GetMinor(),
				Patch: productVersion.GetProductVersion().GetPatch(),
			}, nil
		},
	}

	worker.SetupAndRunWorker(taskConfig)
}
